import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Ban, Hammer, Plus, Wrench, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useResource } from '../hooks/useResource';
import { useLocalPage } from '../hooks/usePaged';
import { api } from '../services/api';
import { angka, tanggal } from '../lib/format';
import { todayISO } from '../lib/date';
import { cleanText, isIntInRange } from '../lib/validate';
import { AsyncContent, Button, Card, EmptyState, Field, Input, invalidProps, Modal, PageHeader, Select, TablePager, TableWrap, Tabs } from '../components/ui';
import { BatchStatus, KebutuhanStatus } from '../components/StatusBadge';
import { RiwayatProduksi } from '../features/produksi/RiwayatProduksi';
import { PerbaikanProses } from '../features/produksi/PerbaikanProses';
import { ArsipkanDialog } from '../features/arsip/ArsipkanDialog';

function KebutuhanModal({ patung, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({ productId: '', qty: '', catatan: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.productId) errs.productId = 'Pilih patung.';
    if (!isIntInRange(form.qty, 1, 10_000)) errs.qty = 'Isi jumlah 1–10.000.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const [k] = await toast.promise(api.produksi.createKebutuhan([{ productId: form.productId, qty: Number(form.qty), catatan: form.catatan }]), {
        loading: 'Mengajukan kebutuhan…',
        success: (rows) => `Kebutuhan ${rows[0].no} diajukan ke Produksi.`,
      });
      onSaved(k);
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
          <Button variant="secondary" data-cancel onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="kebutuhan-form" loading={saving}>
            Ajukan
          </Button>
        </>
      }
    >
      <form id="kebutuhan-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label="Patung" htmlFor="k-produk" error={errors.productId} required>
          <Select id="k-produk" value={form.productId} onChange={(e) => setForm({ ...form, productId: e.target.value })} {...invalidProps('k-produk', errors.productId)}>
            <option value="">Pilih patung…</option>
            {patung.map((p) => (
              <option key={p.id} value={p.id}>
                {p.kode} · {p.nama} {p.ukuran} (stok {p.stok})
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Jumlah" htmlFor="k-qty" error={errors.qty} required>
          <Input id="k-qty" type="number" inputMode="numeric" min={1} value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} {...invalidProps('k-qty', errors.qty)} />
        </Field>
        <Field label="Catatan" htmlFor="k-catatan">
          <Input id="k-catatan" value={form.catatan} maxLength={200} onChange={(e) => setForm({ ...form, catatan: e.target.value })} placeholder="Mis. persiapan pesanan Natal" />
        </Field>
      </form>
    </Modal>
  );
}

function BatalKebutuhanModal({ kebutuhan, onClose, onSaved }) {
  const toast = useToast();
  const [alasan, setAlasan] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (cleanText(alasan, 200).length < 3) {
      setError('Isi alasan minimal 3 karakter.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      await toast.promise(api.produksi.cancelKebutuhan(kebutuhan.id, alasan), {
        loading: 'Membatalkan…',
        success: `Kebutuhan ${kebutuhan.no} dibatalkan.`,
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
      title="Batalkan kebutuhan produksi"
      description={`${kebutuhan.no} · ${kebutuhan.nama} ${kebutuhan.ukuran} · ${angka(kebutuhan.qty)} pcs`}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose}>
            Kembali
          </Button>
          <Button type="submit" form="batal-kebutuhan-form" variant="danger" loading={saving}>
            Batalkan kebutuhan
          </Button>
        </>
      }
    >
      <form id="batal-kebutuhan-form" onSubmit={onSubmit} noValidate>
        <Field label="Alasan" htmlFor="bk-alasan" error={error} required>
          <Input id="bk-alasan" value={alasan} maxLength={200} onChange={(e) => setAlasan(e.target.value)} placeholder="Mis. pesanan dibatalkan toko" {...invalidProps('bk-alasan', error)} />
        </Field>
      </form>
    </Modal>
  );
}

function BatchModal({ patung, kebutuhan = null, onClose, onSaved }) {
  const toast = useToast();
  const sisa = kebutuhan ? Math.max(0, kebutuhan.qty - kebutuhan.dibuat) : 0;
  const [form, setForm] = useState({ productId: kebutuhan?.productId ?? '', qty: kebutuhan ? String(sisa || 1) : '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const canSubmit = patung.length > 0;
  const missing = 'Tambahkan produk aktif terlebih dahulu.';

  async function onSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!form.productId) errs.productId = 'Pilih patung.';
    if (!isIntInRange(form.qty, 1, 1000)) errs.qty = 'Isi jumlah 1–1000.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await toast.promise(api.produksi.createBatch({ ...form, perajinId: null, qty: Number(form.qty), kebutuhanId: kebutuhan?.id ?? null }), {
        loading: 'Mencatat batch produksi…',
        success: (b) => `Batch ${b.no} dicatat dan masuk antrean QC.`,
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
      title="Catat batch produksi"
      description={kebutuhan ? `Untuk kebutuhan ${kebutuhan.no}. Batch akan diperiksa QC sebelum barang masuk stok.` : 'Batch akan diperiksa QC sebelum barang masuk stok.'}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="batch-form" loading={saving} disabled={!canSubmit}>
            Kirim ke QC
          </Button>
        </>
      }
    >
      <form id="batch-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {!canSubmit && <p role="status" className="text-sm text-slate-600">{missing}</p>}
        {kebutuhan && (
          <p className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-700">
            Kebutuhan {angka(kebutuhan.qty)} pcs · sudah dibuat {angka(kebutuhan.dibuat)} · lolos QC {angka(kebutuhan.lolos)}
          </p>
        )}
        <Field label="Patung" htmlFor="b-kode" error={errors.productId} required>
          <Select id="b-kode" value={form.productId} disabled={Boolean(kebutuhan)} onChange={(e) => setForm({ ...form, productId: e.target.value })} {...invalidProps('b-kode', errors.productId)}>
            <option value="">Pilih patung…</option>
            {patung.map((p) => (
              <option key={p.id} value={p.id}>
                {p.kode} · {p.nama} {p.ukuran}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Jumlah patung" htmlFor="b-qty" error={errors.qty} required>
          <Input id="b-qty" type="number" inputMode="numeric" min={1} value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} {...invalidProps('b-qty', errors.qty)} />
        </Field>
      </form>
    </Modal>
  );
}

function RepairModal({ batch, onClose, onSaved }) {
  const toast = useToast();
  const [qty, setQty] = useState(String(batch.perbaikan));
  const [action] = useState(() => ({ request_id: crypto.randomUUID(), operation_date: todayISO() }));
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
      await toast.promise(api.produksi.finishRepair(batch.id, Number(qty), action), {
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
          <Button variant="secondary" data-cancel onClick={onClose}>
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

const KEBUTUHAN_FILTER = [
  ['aktif', 'Perlu dikerjakan'],
  ['selesai', 'Selesai'],
  ['dibatalkan', 'Dibatalkan'],
  ['', 'Semua'],
];

function KebutuhanTab({ data, filter, onFilter, canCreate, canWork, onCreate, onWork, onCancel }) {
  const showActions = canCreate || canWork;
  const pager = useLocalPage(data, { limit: 10, resetKey: filter });
  return (
    <Card
      title="Kebutuhan produksi"
      actions={
        <div className="flex gap-2">
          <Select aria-label="Filter kebutuhan" value={filter} onChange={(e) => onFilter(e.target.value)} className="h-8 w-40 py-1">
            {KEBUTUHAN_FILTER.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
          {canCreate && (
            <Button size="sm" onClick={onCreate}>
              <Plus className="size-4" aria-hidden="true" /> Ajukan kebutuhan
            </Button>
          )}
        </div>
      }
    >
      {data.length === 0 ? (
        <EmptyState title={filter === 'aktif' ? 'Tidak ada kebutuhan yang perlu dikerjakan' : 'Tidak ada kebutuhan produksi'} />
      ) : (
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>No.</th>
                <th>Tanggal</th>
                <th>Patung</th>
                <th className="num">Jumlah</th>
                <th className="num">Lolos QC</th>
                <th className="num">Stok</th>
                <th>Keterangan</th>
                <th>Status</th>
                {showActions && <th className="w-0" />}
              </tr>
            </thead>
            <tbody>
              {pager.rows.map((k) => (
                <tr key={k.id}>
                  <td className="font-mono text-xs whitespace-nowrap">{k.no}</td>
                  <td className="whitespace-nowrap">{tanggal(k.tanggal)}</td>
                  <td>
                    <span className="font-mono text-xs text-slate-500">{k.kode}</span> {k.nama} {k.ukuran}
                  </td>
                  <td className="num font-medium">{angka(k.qty)}</td>
                  <td className="num">
                    {angka(k.lolos)}
                    {k.dibuat > k.lolos && <span className="block text-xs text-slate-500">dibuat {angka(k.dibuat)}</span>}
                  </td>
                  <td className="num text-slate-600">{angka(k.stok)}</td>
                  <td className="text-slate-600">
                    {k.sumber === 'nota' ? 'Kekurangan stok nota' : 'Pengajuan manual'}
                    {k.ref && <span className="block text-xs text-slate-500">{k.ref}</span>}
                    {k.status === 'dibatalkan' && k.alasanBatal && <span className="block text-xs text-red-700">Batal: {k.alasanBatal}</span>}
                  </td>
                  <td>
                    <KebutuhanStatus status={k.status} />
                    {k.batchNo.length > 0 && <span className="mt-0.5 block text-xs text-slate-500">{k.batchNo.length} batch</span>}
                  </td>
                  {showActions && (
                    <td>
                      <div className="flex justify-end gap-1.5">
                        {canWork && ['menunggu', 'diproses'].includes(k.status) && (
                          <Button size="sm" variant="secondary" onClick={() => onWork(k)}>
                            <Hammer className="size-3.5" aria-hidden="true" /> Kerjakan
                          </Button>
                        )}
                        {canCreate && k.status === 'menunggu' && (
                          <Button size="sm" variant="dangerGhost" onClick={() => onCancel(k)} aria-label={`Batalkan ${k.no}`}>
                            <X className="size-3.5" aria-hidden="true" /> Batalkan
                          </Button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      <TablePager pager={pager} />
    </Card>
  );
}

/** Batch belum diperiksa QC sama sekali: hanya batch seperti ini yang boleh dibatalkan (diarsipkan). */
const belumDiperiksa = (b) =>
  b.usesStages ? b.proses.every((p) => !p.lolos && !p.perbaikan) : !b.lolos && !b.perbaikan && !b.ditolak;

function BatchTab({ data, canCreate, canRepair, canArchive, onCreate, onRepair, onArchive }) {
  const [filter, setFilter] = useState('aktif');
  const rows = data.filter((b) => (filter === 'semua' ? true : filter === 'aktif' ? b.status !== 'selesai' : b.status === 'selesai'));
  const pager = useLocalPage(rows, { limit: 10, resetKey: filter });
  return (
    <Card
      title="Batch produksi"
      actions={
        <div className="flex gap-2">
          <Select aria-label="Filter batch" value={filter} onChange={(e) => setFilter(e.target.value)} className="h-8 w-44 py-1">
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
                <th className="num">Ditolak</th>
                <th>Status</th>
                {(canRepair || canArchive) && <th className="w-0" />}
              </tr>
            </thead>
            <tbody>
              {pager.rows.map((b) => (
                <tr key={b.id}>
                  <td className="font-mono text-xs break-all">
                    {b.no}
                    {b.kebutuhanNo && <span className="block text-slate-500">untuk {b.kebutuhanNo}</span>}
                  </td>
                  <td className="whitespace-nowrap">{tanggal(b.tanggal)}</td>
                  <td>
                    {b.nama} <span className="text-slate-500">{b.ukuran}</span>
                    {b.usesStages && (
                      <span className="block text-xs text-slate-500">
                        {b.proses.map((p, i) => (
                          <span key={p.kode} className={p.lolos >= b.qty ? 'text-emerald-700' : undefined}>
                            {i > 0 && ' · '}
                            {p.label} {p.lolos}/{b.qty}
                          </span>
                        ))}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap text-slate-600">{b.usesStages ? <span className="text-xs text-slate-500">dicatat QC per proses</span> : b.perajin}</td>
                  <td className="num">{b.qty}</td>
                  <td className="num">{b.usesStages ? '–' : b.menungguQc || '–'}</td>
                  <td className={`num ${b.perbaikan ? 'font-medium text-red-700' : ''}`}>{b.perbaikan || '–'}</td>
                  <td className="num font-medium text-emerald-700">{b.lolos || '–'}</td>
                  <td className="num">{b.ditolak || '–'}</td>
                  <td>
                    <BatchStatus status={b.status} />
                  </td>
                  {(canRepair || canArchive) && (
                    <td>
                      <div className="flex justify-end gap-1.5">
                        {canRepair && b.perbaikan > 0 && !b.usesStages && (
                          <Button size="sm" variant="secondary" onClick={() => onRepair(b)}>
                            <Wrench className="size-3.5" aria-hidden="true" /> Selesai diperbaiki
                          </Button>
                        )}
                        {canArchive && belumDiperiksa(b) && (
                          <Button size="sm" variant="dangerGhost" onClick={() => onArchive(b)} title="Batalkan batch (belum diperiksa QC)">
                            <Ban className="size-3.5" aria-hidden="true" /> Batalkan
                          </Button>
                        )}
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      <TablePager pager={pager} />
    </Card>
  );
}

export default function Produksi() {
  const { can, user } = useAuth();
  const [tab, setTab] = useState('batch');
  const [filter, setFilter] = useState('aktif');
  const [modal, setModal] = useState(null);
  const canCreate = can('batch.create');
  const canRequest = can('kebutuhan.create');
  const canRepair = can('batch.repair');
  // Unit perbaikan per proses dari QC (dimuat selalu agar jumlahnya tampil di tab).
  const perbaikan = useResource(() => (canRepair ? api.produksi.perbaikanProses() : Promise.resolve([])), [user.role]);
  const production = useResource(
    () => Promise.all([api.produksi.batches(), canCreate ? api.patung.list() : []]),
    [user.role],
  );
  const needs = useResource(
    () =>
      tab === 'kebutuhan'
        ? Promise.all([
            api.produksi.kebutuhan(filter),
            canRequest || canCreate ? api.patung.list() : [],
          ])
        : Promise.resolve(null),
    [tab, filter, user.role],
  );

  const close = () => setModal(null);
  const saved = (reload) => {
    close();
    reload();
  };

  return (
    <>
      <PageHeader
        title="Produksi"
        description={
          <>
            Batch produksi dikirim ke{' '}
            {can('qc.view') ? (
              <Link to="/qc" className="font-medium text-brand-700 hover:underline">Quality Control</Link>
            ) : 'Quality Control'}.
            Barang yang lolos masuk stok barang jadi.
          </>
        }
      />
      <Tabs
        label="Bagian produksi"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'batch', label: 'Batch produksi' },
          { value: 'kebutuhan', label: 'Kebutuhan produksi' },
          ...(canRepair ? [{ value: 'perbaikan', label: 'Perbaikan', count: perbaikan.data?.length || undefined }] : []),
          { value: 'riwayat', label: 'Riwayat' },
        ]}
      />
      {tab === 'riwayat' ? (
        <RiwayatProduksi />
      ) : tab === 'perbaikan' ? (
        <AsyncContent resource={perbaikan}>
          {(rows) => (
            <PerbaikanProses
              data={rows}
              onChanged={() => {
                perbaikan.reload();
                production.reload();
              }}
            />
          )}
        </AsyncContent>
      ) : tab === 'batch' ? (
        <AsyncContent resource={production}>
          {([batches, patung]) => (
            <>
              <BatchTab
                data={batches}
                canCreate={canCreate}
                canRepair={canRepair}
                canArchive={can('batch.archive')}
                onCreate={() => setModal({ type: 'batch' })}
                onRepair={(batch) => setModal({ type: 'repair', batch })}
                onArchive={(batch) => setModal({ type: 'arsip-batch', batch })}
              />
              {modal?.type === 'arsip-batch' && (
                <ArsipkanDialog
                  jenis="batch"
                  id={modal.batch.id}
                  judul={`batch ${modal.batch.no}`}
                  keterangan={`${modal.batch.nama} ${modal.batch.ukuran} · ${angka(modal.batch.qty)} pcs`}
                  labelAksi="Batalkan"
                  catatan="Batch dikeluarkan dari daftar dan antrean QC. Stok tidak berubah karena batch ini belum diperiksa."
                  onClose={close}
                  onDone={() => saved(production.reload)}
                />
              )}
              {modal?.type === 'batch' && (
                <BatchModal patung={patung} onClose={close} onSaved={() => saved(production.reload)} />
              )}
              {modal?.type === 'repair' && (
                <RepairModal batch={modal.batch} onClose={close} onSaved={() => saved(production.reload)} />
              )}
            </>
          )}
        </AsyncContent>
      ) : (
        <AsyncContent resource={needs}>
          {([kebutuhan, patung]) => (
            <>
              <KebutuhanTab
                data={kebutuhan}
                filter={filter}
                onFilter={setFilter}
                canCreate={canRequest}
                canWork={canCreate}
                onCreate={() => setModal({ type: 'kebutuhan' })}
                onWork={(k) => setModal({ type: 'kerjakan', kebutuhan: k })}
                onCancel={(k) => setModal({ type: 'batal', kebutuhan: k })}
              />
              {modal?.type === 'kebutuhan' && (
                <KebutuhanModal patung={patung} onClose={close} onSaved={() => saved(needs.reload)} />
              )}
              {modal?.type === 'batal' && (
                <BatalKebutuhanModal kebutuhan={modal.kebutuhan} onClose={close} onSaved={() => saved(needs.reload)} />
              )}
              {modal?.type === 'kerjakan' && (
                <BatchModal
                  patung={patung}
                  kebutuhan={modal.kebutuhan}
                  onClose={close}
                  onSaved={() => {
                    saved(needs.reload);
                    production.reload();
                  }}
                />
              )}
            </>
          )}
        </AsyncContent>
      )}
    </>
  );
}
