import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Wrench } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { angka, tanggal } from '../lib/format';
import { cleanText, isIntInRange } from '../lib/validate';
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
  TableWrap,
  Tabs,
} from '../components/ui';
import { BatchStatus, KebutuhanStatus } from '../components/StatusBadge';

function KebutuhanModal({ patung, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ kode: '', qty: '', catatan: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.kode) errs.kode = 'Pilih patung.';
    if (!isIntInRange(form.qty, 1, 10_000)) errs.qty = 'Isi jumlah minimal 1.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await toast.promise(api.produksi.createKebutuhan({ ...form, qty: Number(form.qty), catatan: cleanText(form.catatan, 120) }), {
        loading: 'Mengajukan kebutuhan…',
        success: 'Kebutuhan produksi diajukan.',
      });
      onSaved();
    } catch {
      // ditampilkan oleh toast
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Ajukan kebutuhan produksi"
      description="Dipakai bagian pengelola stok saat persediaan perlu ditambah."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="kebutuhan-form" loading={saving}>
            Ajukan
          </Button>
        </>
      }
    >
      <form id="kebutuhan-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label="Patung" htmlFor="k-kode" error={errors.kode} required>
          <Select id="k-kode" value={form.kode} onChange={(e) => setForm({ ...form, kode: e.target.value })} {...invalidProps('k-kode', errors.kode)}>
            <option value="">Pilih patung…</option>
            {patung.map((p) => (
              <option key={p.kode} value={p.kode}>
                {p.kode} · {p.nama} {p.ukuran} (stok {p.stok})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Jumlah" htmlFor="k-qty" error={errors.qty} required>
          <Input id="k-qty" type="number" inputMode="numeric" min={1} value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} {...invalidProps('k-qty', errors.qty)} />
        </Field>
        <Field label="Catatan" htmlFor="k-catatan">
          <Input id="k-catatan" value={form.catatan} maxLength={120} onChange={(e) => setForm({ ...form, catatan: e.target.value })} placeholder="Mis. persiapan pesanan Natal" />
        </Field>
      </form>
    </Modal>
  );
}

function BatchModal({ patung, perajin, kebutuhan, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ kode: kebutuhan?.kode ?? '', qty: kebutuhan ? String(kebutuhan.qty) : '', perajinId: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.kode) errs.kode = 'Pilih patung.';
    if (!form.perajinId) errs.perajinId = 'Pilih perajin.';
    if (!isIntInRange(form.qty, 1, 1000)) errs.qty = 'Isi jumlah 1–1000.';
    else if (kebutuhan && Number(form.qty) < kebutuhan.qty) errs.qty = `Minimal ${kebutuhan.qty} pcs sesuai kebutuhan.`;
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await toast.promise(api.produksi.createBatch({ ...form, qty: Number(form.qty), kebutuhanId: kebutuhan?.id ?? null }), {
        loading: 'Mencatat batch produksi…',
        success: (b) => `Batch ${b.id} dicatat dan masuk antrean QC.`,
      });
      onSaved();
    } catch {
      // ditampilkan oleh toast
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={kebutuhan ? `Produksi untuk ${kebutuhan.id}` : 'Catat batch produksi'}
      description="Patung yang selesai dicetak, diamplas, dicat, dan dirias. Batch akan diperiksa QC sebelum masuk stok."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="batch-form" loading={saving}>
            Kirim ke QC
          </Button>
        </>
      }
    >
      <form id="batch-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label="Patung" htmlFor="b-kode" error={errors.kode} required>
          <Select id="b-kode" value={form.kode} disabled={Boolean(kebutuhan)} onChange={(e) => setForm({ ...form, kode: e.target.value })} {...invalidProps('b-kode', errors.kode)}>
            <option value="">Pilih patung…</option>
            {patung.map((p) => (
              <option key={p.kode} value={p.kode}>
                {p.kode} · {p.nama} {p.ukuran}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Perajin" htmlFor="b-perajin" error={errors.perajinId} required hint="Jumlah lolos QC menjadi dasar gaji borongan perajin ini.">
          <Select id="b-perajin" value={form.perajinId} onChange={(e) => setForm({ ...form, perajinId: e.target.value })} {...invalidProps('b-perajin', errors.perajinId)}>
            <option value="">Pilih perajin…</option>
            {perajin.map((w) => (
              <option key={w.id} value={w.id}>
                {w.nama} — {w.jabatan}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Jumlah patung" htmlFor="b-qty" error={errors.qty} required hint={kebutuhan ? `Kebutuhan minimal ${kebutuhan.qty} pcs.` : undefined}>
          <Input id="b-qty" type="number" inputMode="numeric" min={1} value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} {...invalidProps('b-qty', errors.qty)} />
        </Field>
      </form>
    </Modal>
  );
}

function RepairModal({ batch, onClose, onSaved }) {
  const toast = useToast();
  const [qty, setQty] = useState(String(batch.perbaikan));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (!isIntInRange(qty, 1, batch.perbaikan)) {
      setError(`Isi 1–${batch.perbaikan}.`);
      return;
    }
    setError('');
    setSaving(true);
    try {
      await toast.promise(api.produksi.finishRepair(batch.id, Number(qty)), {
        loading: 'Menyimpan…',
        success: `${qty} patung dikembalikan ke antrean QC.`,
      });
      onSaved();
    } catch {
      // ditampilkan oleh toast
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Selesai diperbaiki"
      description={`${batch.no} · ${batch.nama} ${batch.ukuran}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="repair-form" loading={saving}>
            Kembalikan ke QC
          </Button>
        </>
      }
    >
      <form id="repair-form" onSubmit={onSubmit} noValidate>
        <Field label="Jumlah yang sudah diperbaiki" htmlFor="r-qty" error={error} hint={`Dalam perbaikan: ${batch.perbaikan} pcs`}>
          <Input id="r-qty" type="number" inputMode="numeric" min={1} max={batch.perbaikan} value={qty} onChange={(e) => setQty(e.target.value)} {...invalidProps('r-qty', error)} />
        </Field>
      </form>
    </Modal>
  );
}

function KebutuhanTab({ data, canCreate, canProduce, onStart, onCreate }) {
  return (
    <Card
      title="Kebutuhan produksi"
      actions={
        canCreate && (
          <Button size="sm" onClick={onCreate}>
            <Plus className="size-4" aria-hidden="true" /> Ajukan kebutuhan
          </Button>
        )
      }
    >
      {data.length === 0 ? (
        <EmptyState title="Belum ada kebutuhan produksi" description="Kebutuhan muncul otomatis saat nota melebihi stok, atau diajukan manual oleh bagian Inventory." />
      ) : (
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>No.</th>
                <th>Tanggal</th>
                <th>Patung</th>
                <th className="num">Jumlah</th>
                <th>Sumber</th>
                <th>Status</th>
                {canProduce && <th className="w-0" />}
              </tr>
            </thead>
            <tbody>
              {data.map((k) => (
                <tr key={k.id}>
                  <td className="font-mono text-xs">{k.no}</td>
                  <td className="whitespace-nowrap">{tanggal(k.tanggal)}</td>
                  <td>
                    <span className="font-mono text-xs text-slate-500">{k.kode}</span> {k.nama} {k.ukuran}
                  </td>
                  <td className="num font-medium">{angka(k.qty)}</td>
                  <td className="text-slate-600">{k.sumber === 'nota' ? `Kekurangan ${k.ref}` : k.ref || 'Pengajuan manual'}</td>
                  <td>
                    <KebutuhanStatus status={k.status} />
                    {k.batchNo && <span className="ml-1.5 font-mono text-xs text-slate-500">{k.batchNo}</span>}
                  </td>
                  {canProduce && (
                    <td>
                      {k.status === 'menunggu' && (
                        <Button size="sm" variant="secondary" onClick={() => onStart(k)}>
                          Mulai produksi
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
  );
}

function BatchTab({ data, canCreate, canRepair, onCreate, onRepair }) {
  const [filter, setFilter] = useState('aktif');
  const rows = data.filter((b) => (filter === 'semua' ? true : filter === 'aktif' ? b.status !== 'selesai' : b.status === 'selesai'));
  return (
    <Card
      title="Batch produksi"
      actions={
        <div className="flex gap-2">
          <Select aria-label="Filter batch" value={filter} onChange={(e) => setFilter(e.target.value)} className="h-8 w-36 py-1">
            <option value="aktif">Masih berjalan</option>
            <option value="selesai">Selesai</option>
            <option value="semua">Semua</option>
          </Select>
          {canCreate && (
            <Button size="sm" onClick={onCreate}>
              <Plus className="size-4" aria-hidden="true" /> Catat batch
            </Button>
          )}
        </div>
      }
    >
      {rows.length === 0 ? (
        <EmptyState title="Tidak ada batch" />
      ) : (
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>Batch</th>
                <th>Tanggal</th>
                <th>Patung</th>
                <th>Perajin</th>
                <th className="num">Dibuat</th>
                <th className="num">Antre QC</th>
                <th className="num">Perbaikan</th>
                <th className="num">Lolos</th>
                <th>Status</th>
                {canRepair && <th className="w-0" />}
              </tr>
            </thead>
            <tbody>
              {rows.map((b) => (
                <tr key={b.id}>
                  <td className="font-mono text-xs">
                    {b.id}
                    {b.kebutuhanId && (
                      <span className="ml-1.5 font-sans">
                        <Badge tone="info">{b.kebutuhanId}</Badge>
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap">{tanggal(b.tanggal)}</td>
                  <td>
                    {b.nama} <span className="text-slate-500">{b.ukuran}</span>
                  </td>
                  <td className="whitespace-nowrap text-slate-600">{b.perajin}</td>
                  <td className="num">{b.qty}</td>
                  <td className="num">{b.menungguQc || '–'}</td>
                  <td className={`num ${b.perbaikan ? 'font-medium text-red-700' : ''}`}>{b.perbaikan || '–'}</td>
                  <td className="num font-medium text-emerald-700">{b.lolos || '–'}</td>
                  <td>
                    <BatchStatus status={b.status} />
                  </td>
                  {canRepair && (
                    <td>
                      {b.perbaikan > 0 && (
                        <Button size="sm" variant="secondary" onClick={() => onRepair(b)}>
                          <Wrench className="size-3.5" aria-hidden="true" /> Selesai diperbaiki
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
  );
}

export default function Produksi() {
  const { can } = useAuth();
  const [tab, setTab] = useState('kebutuhan');
  const [modal, setModal] = useState(null); // { type, payload }
  const resource = useResource(
    () => Promise.all([api.produksi.kebutuhan(), api.produksi.batches(), api.katalogMock.list(), api.produksi.perajin()]),
    [],
  );

  const close = () => setModal(null);
  const saved = () => {
    setModal(null);
    resource.reload();
  };

  return (
    <>
      <PageHeader
        title="Produksi"
        description={
          <>
            Alur: kebutuhan produksi → batch dicatat → diperiksa di{' '}
            {can('qc.view') ? (
              <Link to="/qc" className="font-medium text-brand-700 hover:underline">
                Quality Control
              </Link>
            ) : (
              'Quality Control'
            )}{' '}
            → patung lolos menambah stok barang jadi.
          </>
        }
      />
      <AsyncContent resource={resource}>
        {([kebutuhan, batches, patung, perajin]) => (
          <>
            <Tabs
              label="Bagian produksi"
              value={tab}
              onChange={setTab}
              tabs={[
                { value: 'kebutuhan', label: 'Kebutuhan', count: kebutuhan.filter((k) => k.status === 'menunggu').length },
                { value: 'batch', label: 'Batch produksi', count: batches.filter((b) => b.status !== 'selesai').length },
              ]}
            />
            {tab === 'kebutuhan' ? (
              <KebutuhanTab
                data={kebutuhan}
                canCreate={can('kebutuhan.create')}
                canProduce={can('batch.create')}
                onCreate={() => setModal({ type: 'kebutuhan' })}
                onStart={(k) => setModal({ type: 'batch', payload: k })}
              />
            ) : (
              <BatchTab
                data={batches}
                canCreate={can('batch.create')}
                canRepair={can('batch.repair')}
                onCreate={() => setModal({ type: 'batch' })}
                onRepair={(b) => setModal({ type: 'repair', payload: b })}
              />
            )}

            {modal?.type === 'kebutuhan' && <KebutuhanModal patung={patung} onClose={close} onSaved={saved} />}
            {modal?.type === 'batch' && <BatchModal patung={patung} perajin={perajin} kebutuhan={modal.payload} onClose={close} onSaved={saved} />}
            {modal?.type === 'repair' && <RepairModal batch={modal.payload} onClose={close} onSaved={saved} />}
          </>
        )}
      </AsyncContent>
    </>
  );
}
