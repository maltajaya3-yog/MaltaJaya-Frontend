import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { labelKategori } from '../services/modules/kas';
import { monthKey, monthLabel, todayISO } from '../lib/date';
import { rupiah, tanggal } from '../lib/format';
import { cleanText, isIntInRange, MAX_RUPIAH } from '../lib/validate';
import {
  AsyncContent,
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  invalidProps,
  Modal,
  PageHeader,
  Select,
  StatCard,
  TableWrap,
} from '../components/ui';

const KATEGORI = {
  keluar: ['paket_cod', 'operasional', 'lainnya'],
  masuk: ['lainnya'],
};

function KasModal({ onClose, onSaved }) {
  const toast = useToast();
  const today = todayISO();
  const [requestId] = useState(() => crypto.randomUUID());
  const [form, setForm] = useState({ tanggal: today, jenis: 'keluar', kategori: KATEGORI.keluar[0], uraian: '', jumlah: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (saving) return;
    const errs = {};
    if (!form.tanggal || form.tanggal > today) errs.tanggal = 'Tanggal tidak boleh di masa depan.';
    if (!cleanText(form.uraian, 120)) errs.uraian = 'Uraian wajib diisi.';
    if (!isIntInRange(form.jumlah, 1, MAX_RUPIAH)) errs.jumlah = 'Isi jumlah lebih dari 0.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await toast.promise(api.kas.create({ ...form, requestId, jumlah: Number(form.jumlah) }), { loading: 'Menyimpan transaksi…', success: 'Transaksi kas dicatat.' });
      onSaved(monthKey(form.tanggal));
    } catch {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      title="Tambah transaksi kas"
      description="Untuk transaksi seperti paket COD, bahan baku, dan biaya operasional."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="kas-form" loading={saving}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="kas-form" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Jenis" htmlFor="k-jenis">
          <Select id="k-jenis" value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value, kategori: KATEGORI[e.target.value][0] })}>
            <option value="keluar">Pengeluaran</option>
            <option value="masuk">Pemasukan</option>
          </Select>
        </Field>
        <Field label="Kategori" htmlFor="k-kategori">
          <Select id="k-kategori" value={form.kategori} onChange={(e) => setForm({ ...form, kategori: e.target.value })}>
            {KATEGORI[form.jenis].map((k) => (
              <option key={k} value={k}>{labelKategori(k, form.jenis)}</option>
            ))}
          </Select>
        </Field>
        <Field label="Tanggal" htmlFor="k-tanggal" error={errors.tanggal} required>
          <Input id="k-tanggal" type="date" max={today} value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} {...invalidProps('k-tanggal', errors.tanggal)} />
        </Field>
        <Field label="Jumlah (Rp)" htmlFor="k-jumlah" error={errors.jumlah} required>
          <Input id="k-jumlah" type="number" inputMode="numeric" min={1} value={form.jumlah} onChange={(e) => setForm({ ...form, jumlah: e.target.value })} {...invalidProps('k-jumlah', errors.jumlah)} />
        </Field>
        <Field label="Uraian" htmlFor="k-uraian" error={errors.uraian} required className="sm:col-span-2">
          <Input id="k-uraian" value={form.uraian} maxLength={120} onChange={(e) => setForm({ ...form, uraian: e.target.value })} placeholder="Mis. ongkir paket COD ke Surabaya" {...invalidProps('k-uraian', errors.uraian)} />
        </Field>
      </form>
    </Modal>
  );
}

function DeleteModal({ entry, onClose, onDeleted }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  async function confirm() {
    setSaving(true);
    try {
      await toast.promise(api.kas.remove(entry.id), { loading: 'Menghapus…', success: 'Transaksi dihapus.' });
      onDeleted();
    } catch {
      setSaving(false);
    }
  }
  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      size="sm"
      title="Hapus transaksi?"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button variant="danger" onClick={confirm} loading={saving}>
            Hapus
          </Button>
        </>
      }
    >
      <p className="text-sm text-slate-700">
        {tanggal(entry.tanggal)} · {entry.uraian} · <strong>{rupiah(entry.jumlah)}</strong>
      </p>
      <p className="mt-2 text-xs text-slate-500">Saldo bulan ini dan bulan-bulan berikutnya akan dihitung ulang.</p>
    </Modal>
  );
}

function BulanView({ bulan, canEdit, adding, onCloseAdd, onAdded }) {
  const resource = useResource(() => api.kas.list(bulan), [bulan]);
  const [deleting, setDeleting] = useState(null);
  const cashReport = resource.loading || resource.error ? { ...resource, data: null } : resource;

  return (
    <>
      <AsyncContent resource={cashReport}>
        {(d) => {
          const perKategori = Object.entries(
            d.rows.filter((r) => r.jenis === 'keluar').reduce((acc, r) => ({ ...acc, [r.kategori]: (acc[r.kategori] ?? 0) + r.jumlah }), {}),
          ).sort((a, b) => b[1] - a[1]);
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard label="Saldo awal" value={rupiah(d.saldoAwal)} />
                <StatCard label="Pemasukan" value={rupiah(d.masuk)} tone="success" />
                <StatCard label="Pengeluaran" value={rupiah(d.keluar)} tone="danger" />
                <StatCard label="Saldo akhir" value={rupiah(d.saldoAkhir)} note={`Selisih ${d.masuk - d.keluar >= 0 ? '+' : ''}${rupiah(d.masuk - d.keluar)}`} />
              </div>

              <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
                <Card title={`Transaksi ${monthLabel(bulan)}`}>
                  {d.rows.length === 0 ? (
                    <EmptyState title="Belum ada transaksi bulan ini" />
                  ) : (
                    <TableWrap>
                      <table className="tbl">
                        <thead>
                          <tr>
                            <th>Tanggal</th>
                            <th>Uraian</th>
                            <th className="num">Masuk</th>
                            <th className="num">Keluar</th>
                            <th className="num">Saldo</th>
                    {canEdit && <th className="w-0" aria-label="Aksi" />}
                          </tr>
                        </thead>
                        <tbody>
                          {d.rows.map((r) => (
                            <tr key={r.id}>
                              <td className="whitespace-nowrap">{tanggal(r.tanggal)}</td>
                              <td>
                                <p className="text-slate-900">{r.uraian}</p>
                                <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                                  {r.kategori}
                                  <Badge tone={r.otomatis ? 'info' : 'neutral'}>{r.otomatis ? 'Otomatis' : 'Manual'}</Badge>
                                </p>
                              </td>
                              <td className="num text-emerald-700">{r.jenis === 'masuk' ? rupiah(r.jumlah) : ''}</td>
                              <td className="num text-red-700">{r.jenis === 'keluar' ? rupiah(r.jumlah) : ''}</td>
                              <td className="num font-medium">{rupiah(r.saldo)}</td>
                              {canEdit && (
                                <td>
                                  {!r.otomatis && (
                                    <Button variant="ghost" size="sm" onClick={() => setDeleting(r)} aria-label={`Hapus transaksi ${r.uraian}`}>
                                      <Trash2 className="size-3.5" aria-hidden="true" />
                                    </Button>
                                  )}
                                </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </TableWrap>
                  )}
                </Card>

                <Card title="Pengeluaran per kategori" bodyClassName="p-4">
                  {perKategori.length === 0 ? (
                    <p className="text-sm text-slate-500">Belum ada pengeluaran.</p>
                  ) : (
                    <ul className="space-y-3">
                      {perKategori.map(([k, v]) => (
                        <li key={k}>
                          <div className="flex justify-between gap-2 text-sm">
                            <span className="text-slate-700">{k}</span>
                            <span className="font-medium tabular-nums">{rupiah(v)}</span>
                          </div>
                          <div className="mt-1 h-1.5 rounded-full bg-slate-100">
                            <div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${Math.max(2, (v / d.keluar) * 100)}%` }} />
                          </div>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>
              </div>
            </div>
          );
        }}
      </AsyncContent>

      {adding && (
        <KasModal
          onClose={onCloseAdd}
          onSaved={(m) => {
            onAdded(m);
            resource.reload();
          }}
        />
      )}
      {deleting && (
        <DeleteModal
          entry={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setDeleting(null);
            resource.reload();
          }}
        />
      )}
    </>
  );
}

export default function Kas() {
  const { can } = useAuth();
  const months = useResource(() => api.kas.months(), []);
  const [bulan, setBulan] = useState(null);
  const [adding, setAdding] = useState(false);

  return (
    <>
      <PageHeader
        title="Kas bulanan"
        description="Penjualan tunai dan pembayaran piutang tercatat otomatis. Pengeluaran seperti paket COD dicatat manual."
        actions={
          can('keuangan.edit') && (
            <Button onClick={() => setAdding(true)}>
              <Plus className="size-4" aria-hidden="true" /> Tambah transaksi
            </Button>
          )
        }
      />
      <AsyncContent resource={months}>
        {(list) => {
          const selected = bulan ?? list[0];
          const options = list.includes(selected) ? list : [...list, selected].sort().reverse();
          return (
            <>
              <div className="mb-4 max-w-xs">
                <Field label="Bulan" htmlFor="bulan">
                  <Select id="bulan" value={selected} onChange={(e) => setBulan(e.target.value)}>
                    {options.map((m) => (
                      <option key={m} value={m}>
                        {monthLabel(m)}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
              <BulanView
                key={selected}
                bulan={selected}
                canEdit={can('keuangan.edit')}
                adding={adding}
                onCloseAdd={() => setAdding(false)}
                onAdded={(m) => {
                  setAdding(false);
                  setBulan(m);
                  if (!list.includes(m)) months.reload();
                }}
              />
            </>
          );
        }}
      </AsyncContent>
    </>
  );
}
