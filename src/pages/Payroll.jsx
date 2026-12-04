import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { angka, rupiah, tanggal } from '../lib/format';
import { isIntInRange } from '../lib/validate';
import { PayrollPeriods } from '../features/payroll/PayrollPeriods';
import { Attendance } from '../features/payroll/Attendance';
import { Employees } from '../features/payroll/Employees';
import {
  AsyncContent,
  Badge,
  Button,
  Card,
  Field,
  Input,
  invalidProps,
  Modal,
  Notice,
  PageHeader,
  Select,
  StatCard,
  TableWrap,
  Tabs,
} from '../components/ui';

const HARI_DEFAULT = '12';

function PaidBadge({ rec }) {
  return rec ? <Badge tone="success">Dibayar {tanggal(rec.tanggalBayar)}</Badge> : <Badge tone="neutral">Belum dibayar</Badge>;
}

function ConfirmPayModal({ title, description, total, children, onClose, onConfirm }) {
  const [saving, setSaving] = useState(false);
  async function confirm() {
    setSaving(true);
    try {
      await onConfirm();
    } catch {
      setSaving(false);
    }
  }
  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      title={title}
      description={description}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button onClick={confirm} loading={saving}>
            Bayar {rupiah(total)}
          </Button>
        </>
      }
    >
      {children}
      <p className="mt-3 text-xs text-slate-500">Pembayaran akan tercatat sebagai pengeluaran kas pada tanggal hari ini dan tidak bisa dibayar dua kali.</p>
    </Modal>
  );
}

function GajiHarianModal({ pekerja, onClose, onSaved }) {
  const toast = useToast();
  const [value, setValue] = useState(String(pekerja.gajiHarian));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (!isIntInRange(value, 0, 10_000_000)) {
      setError('Isi angka 0 – 10.000.000.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await toast.promise(api.payroll.setGajiHarian(pekerja.id, Number(value)), { loading: 'Menyimpan…', success: 'Gaji harian diperbarui.' });
      onSaved();
    } catch {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Ubah gaji harian"
      description={`${pekerja.nama} · ${pekerja.jabatan}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="gaji-form" loading={saving}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="gaji-form" onSubmit={onSubmit} noValidate>
        <Field label="Gaji harian (Rp)" htmlFor="g-harian" error={error} hint="Berlaku untuk pembayaran berikutnya. Gaji yang sudah dibayar tidak berubah.">
          <Input id="g-harian" type="number" inputMode="numeric" min={0} value={value} onChange={(e) => setValue(e.target.value)} {...invalidProps('g-harian', error)} />
        </Field>
      </form>
    </Modal>
  );
}

function BoronganTab({ rows, canPay, payable, periodeKey, onPaid }) {
  const toast = useToast();
  const [confirming, setConfirming] = useState(null);

  return (
    <Card title="Gaji borongan" actions={<span className="text-xs text-slate-500">Jumlah patung lolos QC × tarif per patung</span>}>
      <TableWrap>
        <table className="tbl">
          <thead>
            <tr>
              <th>Perajin</th>
              <th>Rincian</th>
              <th className="num">Lolos QC</th>
              <th className="num">Total</th>
              <th>Status</th>
              {canPay && <th className="w-0" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.pekerja.id} className="align-top">
                <td>
                  <p className="font-medium text-slate-900">{r.pekerja.nama}</p>
                  <p className="text-xs text-slate-500">{r.pekerja.jabatan}</p>
                </td>
                <td className="text-xs text-slate-600">
                  {r.rincian.length === 0
                    ? '–'
                    : r.rincian.map((x) => (
                        <p key={`${x.kode}-${x.tarif}`} className="whitespace-nowrap">
                          <span className="font-mono">{x.kode}</span> {x.qty} × {rupiah(x.tarif)}
                        </p>
                      ))}
                </td>
                <td className="num">{angka(r.totalQty)} pcs</td>
                <td className="num font-semibold">{rupiah(r.total)}</td>
                <td>
                  <PaidBadge rec={r.dibayar} />
                </td>
                {canPay && (
                  <td>
                    {!r.dibayar && r.total > 0 && (
                      <Button size="sm" variant="secondary" disabled={!payable} title={payable ? undefined : 'Periode belum berakhir'} onClick={() => setConfirming(r)}>
                        Bayar
                      </Button>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
      {confirming && (
        <ConfirmPayModal
          title="Bayar gaji borongan"
          description={`${confirming.pekerja.nama} · periode mulai ${tanggal(periodeKey)}`}
          total={confirming.total}
          onClose={() => setConfirming(null)}
          onConfirm={async () => {
            await toast.promise(api.payroll.bayarBorongan({ periodeKey, pekerjaId: confirming.pekerja.id }), {
              loading: 'Memproses pembayaran…',
              success: `Gaji borongan ${confirming.pekerja.nama} dibayar.`,
            });
            setConfirming(null);
            onPaid();
          }}
        >
          <table className="tbl">
            <thead>
              <tr>
                <th>Patung</th>
                <th className="num">Qty</th>
                <th className="num">Tarif</th>
                <th className="num">Subtotal</th>
              </tr>
            </thead>
            <tbody>
              {confirming.rincian.map((x) => (
                <tr key={`${x.kode}-${x.tarif}`}>
                  <td>
                    <span className="font-mono text-xs text-slate-500">{x.kode}</span> {x.nama}
                  </td>
                  <td className="num">{x.qty}</td>
                  <td className="num">{rupiah(x.tarif)}</td>
                  <td className="num">{rupiah(x.subtotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ConfirmPayModal>
      )}
    </Card>
  );
}

function TetapTab({ rows, canPay, payable, periodeKey, onChanged }) {
  const toast = useToast();
  const [hari, setHari] = useState({});
  const [confirming, setConfirming] = useState(null);
  const [editing, setEditing] = useState(null);

  const hariOf = (id) => hari[id] ?? HARI_DEFAULT;

  return (
    <Card title="Gaji tetap karyawan kantor" actions={<span className="text-xs text-slate-500">Hari kerja × gaji harian, dibayar per 2 minggu</span>}>
      <TableWrap>
        <table className="tbl">
          <thead>
            <tr>
              <th>Karyawan</th>
              <th className="num">Gaji harian</th>
              <th className="num">Hari kerja</th>
              <th className="num">Total</th>
              <th>Status</th>
              {canPay && <th className="w-0" />}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ pekerja, dibayar }) => {
              const valid = isIntInRange(hariOf(pekerja.id), 0, 14);
              const total = dibayar ? dibayar.total : valid ? Number(hariOf(pekerja.id)) * pekerja.gajiHarian : null;
              return (
                <tr key={pekerja.id}>
                  <td>
                    <p className="font-medium text-slate-900">{pekerja.nama}</p>
                    <p className="text-xs text-slate-500">{pekerja.jabatan}</p>
                  </td>
                  <td className="num">
                    <span className="inline-flex items-center gap-1">
                      {rupiah(dibayar ? dibayar.rincian[0].gajiHarian : pekerja.gajiHarian)}
                      {canPay && !dibayar && (
                        <button type="button" onClick={() => setEditing(pekerja)} className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={`Ubah gaji harian ${pekerja.nama}`}>
                          <Pencil className="size-3.5" />
                        </button>
                      )}
                    </span>
                  </td>
                  <td className="num">
                    {dibayar ? (
                      `${dibayar.rincian[0].hariKerja} hari`
                    ) : canPay ? (
                      <Input
                        aria-label={`Hari kerja ${pekerja.nama}`}
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={14}
                        value={hariOf(pekerja.id)}
                        onChange={(e) => setHari({ ...hari, [pekerja.id]: e.target.value })}
                        className="ml-auto h-8 w-20 py-1 text-right"
                        aria-invalid={!valid || undefined}
                      />
                    ) : (
                      '–'
                    )}
                  </td>
                  <td className="num font-semibold">{total === null ? <span className="text-xs font-normal text-red-600">0–14 hari</span> : rupiah(total)}</td>
                  <td>
                    <PaidBadge rec={dibayar} />
                  </td>
                  {canPay && (
                    <td>
                      {!dibayar && (
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={!payable || !valid}
                          title={payable ? undefined : 'Periode belum berakhir'}
                          onClick={() => setConfirming({ pekerja, hariKerja: Number(hariOf(pekerja.id)), total })}
                        >
                          Bayar
                        </Button>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </TableWrap>

      {confirming && (
        <ConfirmPayModal
          title="Bayar gaji tetap"
          description={`${confirming.pekerja.nama} · periode mulai ${tanggal(periodeKey)}`}
          total={confirming.total}
          onClose={() => setConfirming(null)}
          onConfirm={async () => {
            await toast.promise(api.payroll.bayarTetap({ periodeKey, pekerjaId: confirming.pekerja.id, hariKerja: confirming.hariKerja }), {
              loading: 'Memproses pembayaran…',
              success: `Gaji tetap ${confirming.pekerja.nama} dibayar.`,
            });
            setConfirming(null);
            onChanged();
          }}
        >
          <p className="text-sm text-slate-700">
            {confirming.hariKerja} hari × {rupiah(confirming.pekerja.gajiHarian)} = <strong>{rupiah(confirming.total)}</strong>
          </p>
        </ConfirmPayModal>
      )}
      {editing && (
        <GajiHarianModal
          pekerja={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            onChanged();
          }}
        />
      )}
    </Card>
  );
}

function PeriodeView({ periode, canPay }) {
  const [tab, setTab] = useState('borongan');
  const resource = useResource(() => Promise.all([api.payroll.borongan(periode.key), api.payroll.tetap(periode.key)]), [periode.key]);
  const payable = !periode.berjalan;

  return (
    <AsyncContent resource={resource}>
      {([borongan, tetap]) => {
        const totalBorongan = borongan.reduce((s, r) => s + r.total, 0);
        const sudahDibayar =
          borongan.reduce((s, r) => s + (r.dibayar?.total ?? 0), 0) + tetap.reduce((s, r) => s + (r.dibayar?.total ?? 0), 0);
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard label="Patung lolos QC" value={`${angka(borongan.reduce((s, r) => s + r.totalQty, 0))} pcs`} />
              <StatCard label="Total gaji borongan" value={rupiah(totalBorongan)} />
              <StatCard label="Karyawan tetap" value={angka(tetap.length)} note={`${tetap.filter((r) => r.dibayar).length} sudah dibayar`} />
              <StatCard label="Sudah dibayar periode ini" value={rupiah(sudahDibayar)} tone="success" />
            </div>
            {periode.berjalan && (
              <Notice tone="info">Periode ini masih berjalan. Angka borongan bisa bertambah dan pembayaran baru bisa dilakukan setelah {tanggal(periode.end)}.</Notice>
            )}
            <Tabs
              label="Jenis gaji"
              value={tab}
              onChange={setTab}
              tabs={[
                { value: 'borongan', label: 'Borongan' },
                { value: 'tetap', label: 'Gaji tetap' },
              ]}
            />
            {tab === 'borongan' ? (
              <BoronganTab rows={borongan} canPay={canPay} payable={payable} periodeKey={periode.key} onPaid={resource.reload} />
            ) : (
              <TetapTab rows={tetap} canPay={canPay} payable={payable} periodeKey={periode.key} onChanged={resource.reload} />
            )}
          </div>
        );
      }}
    </AsyncContent>
  );
}

function PayrollSimulation({ canPay }) {
  const periods = useResource(() => api.payroll.periods(), []);
  const [selected, setSelected] = useState(null);

  return (
    <>
      <div className="mb-4">
        <Notice tone="warning">Pembayaran di simulasi memakai data contoh dan tersimpan di browser. Aturan gaji tetap masih menunggu konfirmasi tertulis Manajer.</Notice>
      </div>
      <AsyncContent resource={periods}>
        {(list) => {
          const periode = list.find((p) => p.key === selected) ?? list[1] ?? list[0];
          return (
            <>
              <div className="mb-4 max-w-sm">
                <Field label="Periode" htmlFor="periode">
                  <Select id="periode" value={periode.key} onChange={(e) => setSelected(e.target.value)}>
                    {list.map((p) => (
                      <option key={p.key} value={p.key}>
                        {tanggal(p.start)} – {tanggal(p.end)}
                        {p.berjalan ? ' (berjalan)' : ''}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <PeriodeView key={periode.key} periode={periode} canPay={canPay} />
            </>
          );
        }}
      </AsyncContent>
    </>
  );
}

export default function Payroll() {
  const { can } = useAuth();
  const canPay = can('keuangan.edit');
  const [tab, setTab] = useState('rekap');

  return (
    <>
      <PageHeader title="Payroll" description="Tinjau slip gaji per periode dan catat pembayaran di Kas Bulanan." />
      <Tabs label="Data payroll" value={tab} onChange={setTab} tabs={[
        { value: 'rekap', label: 'Rekap tersimpan' },
        { value: 'absensi', label: 'Absensi' },
        ...(canPay ? [{ value: 'karyawan', label: 'Karyawan' }] : []),
        { value: 'simulasi', label: 'Simulasi' },
      ]} />
      {tab === 'rekap' && <PayrollPeriods canPay={canPay} />}
      {tab === 'absensi' && <Attendance canEdit={canPay} />}
      {tab === 'karyawan' && canPay && <Employees />}
      {tab === 'simulasi' && <PayrollSimulation canPay={canPay} />}
    </>
  );
}
