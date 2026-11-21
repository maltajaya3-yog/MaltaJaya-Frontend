import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Cross, History, LayoutGrid, List, Pencil, PersonStanding, Plus, Search, SlidersHorizontal } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { angka, rupiah, tanggal } from '../lib/format';
import { cleanText, isIntInRange, KODE_PATTERN, MAX_RUPIAH } from '../lib/validate';
import { cx } from '../lib/cx';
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

const EMPTY_FORM = { kode: '', nama: '', bahan: 'Fiberglass', ukuran: '', harga: '', tarifBorongan: '', stokAwal: '0' };

// Modal di-mount hanya saat dibuka, jadi state form selalu mulai dari data terbaru.
function PatungFormModal({ initial, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(initial);
  const [form, setForm] = useState(() =>
    initial ? { ...initial, harga: String(initial.harga), tarifBorongan: String(initial.tarifBorongan), stokAwal: '0' } : EMPTY_FORM,
  );
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function validate() {
    const e = {};
    if (!isEdit && !KODE_PATTERN.test(cleanText(form.kode, 10).toUpperCase())) e.kode = 'Format: huruf, tanda hubung, 3–4 angka. Contoh P-010.';
    if (!cleanText(form.nama, 80)) e.nama = 'Nama wajib diisi.';
    if (!cleanText(form.ukuran, 20)) e.ukuran = 'Ukuran wajib diisi.';
    if (!isIntInRange(form.harga, 1000, MAX_RUPIAH)) e.harga = 'Harga minimal Rp1.000.';
    if (!isIntInRange(form.tarifBorongan, 0, MAX_RUPIAH)) e.tarifBorongan = 'Isi angka 0 atau lebih.';
    if (!isEdit && !isIntInRange(form.stokAwal, 0, 100_000)) e.stokAwal = 'Isi angka 0 atau lebih.';
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const payload = {
        kode: form.kode,
        nama: form.nama,
        bahan: form.bahan,
        ukuran: form.ukuran,
        harga: Number(form.harga),
        tarifBorongan: Number(form.tarifBorongan),
        stokAwal: Number(form.stokAwal),
      };
      await toast.promise(isEdit ? api.patung.update(initial.kode, payload) : api.patung.create(payload), {
        loading: 'Menyimpan data patung…',
        success: isEdit ? 'Data patung diperbarui.' : 'Patung baru ditambahkan.',
      });
      onSaved();
    } catch (err) {
      if (err.details?.field) setErrors({ [err.details.field]: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? `Ubah ${initial.kode}` : 'Tambah patung'}
      description={isEdit ? 'Jumlah stok tidak diubah di sini. Gunakan "Sesuaikan" untuk stok opname.' : undefined}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="patung-form" loading={saving}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="patung-form" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Kode" htmlFor="f-kode" error={errors.kode} required={!isEdit}>
          <Input id="f-kode" value={form.kode} onChange={set('kode')} disabled={isEdit} maxLength={10} placeholder="P-010" className="font-mono uppercase" {...invalidProps('f-kode', errors.kode)} />
        </Field>
        <Field label="Bahan" htmlFor="f-bahan">
          <Select id="f-bahan" value={form.bahan} onChange={set('bahan')}>
            <option>Fiberglass</option>
            <option>Kayu</option>
          </Select>
        </Field>
        <Field label="Nama patung" htmlFor="f-nama" error={errors.nama} required className="sm:col-span-2">
          <Input id="f-nama" value={form.nama} onChange={set('nama')} maxLength={80} {...invalidProps('f-nama', errors.nama)} />
        </Field>
        <Field label="Ukuran" htmlFor="f-ukuran" error={errors.ukuran} required>
          <Input id="f-ukuran" value={form.ukuran} onChange={set('ukuran')} maxLength={20} placeholder="30 cm" {...invalidProps('f-ukuran', errors.ukuran)} />
        </Field>
        <Field label="Harga jual (Rp)" htmlFor="f-harga" error={errors.harga} required>
          <Input id="f-harga" type="number" inputMode="numeric" min={0} value={form.harga} onChange={set('harga')} {...invalidProps('f-harga', errors.harga)} />
        </Field>
        <Field label="Tarif borongan per patung (Rp)" htmlFor="f-tarif" error={errors.tarifBorongan} hint="Dipakai untuk menghitung gaji perajin." required>
          <Input id="f-tarif" type="number" inputMode="numeric" min={0} value={form.tarifBorongan} onChange={set('tarifBorongan')} {...invalidProps('f-tarif', errors.tarifBorongan)} />
        </Field>
        {!isEdit && (
          <Field label="Stok awal" htmlFor="f-stok" error={errors.stokAwal}>
            <Input id="f-stok" type="number" inputMode="numeric" min={0} value={form.stokAwal} onChange={set('stokAwal')} {...invalidProps('f-stok', errors.stokAwal)} />
          </Field>
        )}
      </form>
    </Modal>
  );
}

function AdjustModal({ patung, onClose, onSaved }) {
  const toast = useToast();
  const [stokFisik, setStokFisik] = useState(String(patung.stok));
  const [alasan, setAlasan] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!isIntInRange(stokFisik, 0, 100_000)) errs.stokFisik = 'Isi jumlah fisik (0 atau lebih).';
    else if (Number(stokFisik) === patung.stok) errs.stokFisik = 'Sama dengan stok sistem.';
    if (!cleanText(alasan, 120)) errs.alasan = 'Alasan wajib diisi agar bisa ditelusuri.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await toast.promise(api.patung.adjust(patung.kode, { stokFisik: Number(stokFisik), alasan }), {
        loading: 'Menyesuaikan stok…',
        success: 'Stok disesuaikan dan tercatat di riwayat mutasi.',
      });
      onSaved();
    } catch {
      // pesan sudah ditampilkan oleh toast
    } finally {
      setSaving(false);
    }
  }

  const selisih = isIntInRange(stokFisik, 0, 100_000) ? Number(stokFisik) - patung.stok : null;

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Penyesuaian stok"
      description={`${patung.kode} · ${patung.nama} ${patung.ukuran}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="adjust-form" loading={saving}>
            Simpan penyesuaian
          </Button>
        </>
      }
    >
      <form id="adjust-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="flex justify-between rounded-md bg-slate-50 px-3 py-2 text-sm">
          <span className="text-slate-500">Stok di sistem</span>
          <span className="font-semibold tabular-nums">{angka(patung.stok)}</span>
        </div>
        <Field
          label="Jumlah fisik di gudang"
          htmlFor="a-fisik"
          error={errors.stokFisik}
          hint={selisih ? `Selisih ${selisih > 0 ? '+' : ''}${selisih}` : undefined}
          required
        >
          <Input id="a-fisik" type="number" inputMode="numeric" min={0} value={stokFisik} onChange={(e) => setStokFisik(e.target.value)} {...invalidProps('a-fisik', errors.stokFisik)} />
        </Field>
        <Field label="Alasan" htmlFor="a-alasan" error={errors.alasan} required>
          <Input id="a-alasan" value={alasan} onChange={(e) => setAlasan(e.target.value)} maxLength={120} placeholder="Mis. hasil hitung ulang rak B" {...invalidProps('a-alasan', errors.alasan)} />
        </Field>
      </form>
    </Modal>
  );
}

function ProductVisual({ kode }) {
  // Placeholder sampai foto patung tersedia dari backend (thumbnail WebP ±400 px).
  const Icon = kode.startsWith('S-') ? Cross : PersonStanding;
  return <Icon className="size-14 text-brand-300" strokeWidth={1.25} aria-hidden="true" />;
}

const ICON_BTN =
  'flex size-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900';

function PatungCard({ p, canEdit, onAdjust, onEdit }) {
  const habis = p.stok === 0;
  return (
    <li className="card flex flex-col p-2.5">
      <div className="relative flex h-36 items-center justify-center rounded-lg bg-gradient-to-b from-brand-50 to-brand-100/60">
        <span className={cx('absolute top-2 left-2 rounded-md px-2 py-0.5 text-[11px] font-semibold text-white', habis ? 'bg-slate-500' : 'bg-emerald-600')}>
          {habis ? 'Habis' : 'Tersedia'}
        </span>
        <span className="absolute top-2 right-2 rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-medium text-slate-600">{p.bahan}</span>
        <ProductVisual kode={p.kode} />
      </div>

      <div className="px-1.5 pt-3">
        <p className="font-mono text-[11px] text-slate-500">{p.kode}</p>
        <h3 className="mt-0.5 truncate text-sm font-semibold text-slate-900" title={`${p.nama} ${p.ukuran}`}>
          {p.nama} <span className="font-normal text-slate-500">{p.ukuran}</span>
        </h3>
      </div>

      <dl className="mx-1.5 mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200/80 text-xs">
        <div className="flex items-center justify-between px-3 py-2">
          <dt className="text-slate-500">Stok</dt>
          <dd className={cx('font-semibold tabular-nums', habis ? 'text-red-700' : 'text-slate-900')}>{angka(p.stok)} unit</dd>
        </div>
        <div className="flex items-center justify-between px-3 py-2">
          <dt className="text-slate-500">Harga jual</dt>
          <dd className="font-medium tabular-nums text-slate-900">{rupiah(p.harga)}</dd>
        </div>
        <div className="flex items-center justify-between px-3 py-2">
          <dt className="text-slate-500">Nilai stok</dt>
          <dd className="font-semibold tabular-nums text-slate-900">{rupiah(p.stok * p.harga)}</dd>
        </div>
      </dl>

      <div className="mx-1.5 mt-3 mb-1 flex gap-1.5">
        <Link
          to={`?tab=mutasi&kode=${encodeURIComponent(p.kode)}`}
          className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-100 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200"
        >
          <History className="size-3.5" aria-hidden="true" /> Riwayat mutasi
        </Link>
        {canEdit && (
          <>
            <button type="button" onClick={onAdjust} className={ICON_BTN} aria-label={`Sesuaikan stok ${p.kode}`} title="Sesuaikan stok">
              <SlidersHorizontal className="size-3.5" />
            </button>
            <button type="button" onClick={onEdit} className={ICON_BTN} aria-label={`Ubah ${p.kode}`} title="Ubah data">
              <Pencil className="size-3.5" />
            </button>
          </>
        )}
      </div>
    </li>
  );
}

function PatungTable({ rows, canEdit, onAdjust, onEdit }) {
  return (
    <Card>
      <TableWrap>
        <table className="tbl">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Nama</th>
              <th>Bahan</th>
              <th className="num">Harga jual</th>
              <th className="num">Tarif borongan</th>
              <th className="num">Stok</th>
              {canEdit && <th className="w-0" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.kode}>
                <td className="font-mono text-xs">{p.kode}</td>
                <td>
                  {p.nama} <span className="text-slate-500">{p.ukuran}</span>
                </td>
                <td className="text-slate-600">{p.bahan}</td>
                <td className="num">{rupiah(p.harga)}</td>
                <td className="num text-slate-600">{rupiah(p.tarifBorongan)}</td>
                <td className={cx('num font-semibold', p.stok === 0 && 'text-red-700')}>{angka(p.stok)}</td>
                {canEdit && (
                  <td>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => onAdjust(p)} title="Sesuaikan stok">
                        <SlidersHorizontal className="size-3.5" aria-hidden="true" /> Sesuaikan
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => onEdit(p)} aria-label={`Ubah ${p.kode}`}>
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
    </Card>
  );
}

const VIEWS = [
  { value: 'kartu', label: 'Tampilan kartu', icon: LayoutGrid },
  { value: 'tabel', label: 'Tampilan tabel', icon: List },
];

function DaftarPatung({ canEdit }) {
  const resource = useResource(() => api.patung.list(), []);
  const [q, setQ] = useState('');
  const [view, setView] = useState('kartu');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [adjusting, setAdjusting] = useState(null);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (p) => {
    setEditing(p);
    setFormOpen(true);
  };

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <Input aria-label="Cari patung" placeholder="Cari kode atau nama patung" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" maxLength={60} />
        </div>
        <div className="flex gap-2">
          <div className="inline-flex rounded-lg border border-slate-200/80 bg-white p-0.5" role="group" aria-label="Pilih tampilan">
            {VIEWS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setView(value)}
                aria-pressed={view === value}
                aria-label={label}
                title={label}
                className={cx(
                  'flex size-8 items-center justify-center rounded-md transition-colors',
                  view === value ? 'bg-brand-700 text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800',
                )}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
          {canEdit && (
            <Button onClick={openCreate}>
              <Plus className="size-4" aria-hidden="true" /> Tambah patung
            </Button>
          )}
        </div>
      </div>

      <AsyncContent resource={resource}>
        {(list) => {
          const query = q.trim().toLowerCase();
          const rows = list.filter((p) => !query || p.kode.toLowerCase().includes(query) || p.nama.toLowerCase().includes(query));
          const totalStok = rows.reduce((s, p) => s + p.stok, 0);
          const totalNilai = rows.reduce((s, p) => s + p.stok * p.harga, 0);
          return (
            <>
              <p className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
                <span>
                  Jenis: <strong className="font-semibold text-slate-900 tabular-nums">{angka(rows.length)}</strong>
                </span>
                <span>
                  Total stok: <strong className="font-semibold text-slate-900 tabular-nums">{angka(totalStok)} unit</strong>
                </span>
                <span>
                  Nilai stok (harga jual): <strong className="font-semibold text-slate-900 tabular-nums">{rupiah(totalNilai)}</strong>
                </span>
              </p>
              {rows.length === 0 ? (
                <Card>
                  <EmptyState title="Tidak ada patung yang cocok" description="Coba kata kunci lain." />
                </Card>
              ) : view === 'kartu' ? (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {rows.map((p) => (
                    <PatungCard key={p.kode} p={p} canEdit={canEdit} onAdjust={() => setAdjusting(p)} onEdit={() => openEdit(p)} />
                  ))}
                </ul>
              ) : (
                <PatungTable rows={rows} canEdit={canEdit} onAdjust={setAdjusting} onEdit={openEdit} />
              )}
            </>
          );
        }}
      </AsyncContent>

      {formOpen && (
        <PatungFormModal
          key={editing?.kode ?? 'baru'}
          initial={editing}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            resource.reload();
          }}
        />
      )}
      {adjusting && (
        <AdjustModal
          key={adjusting.kode}
          patung={adjusting}
          onClose={() => setAdjusting(null)}
          onSaved={() => {
            setAdjusting(null);
            resource.reload();
          }}
        />
      )}
    </>
  );
}

const JENIS_TONE = { masuk: 'success', keluar: 'neutral', penyesuaian: 'warning' };

function RiwayatMutasi({ initialKode }) {
  const [kode, setKode] = useState(() => (KODE_PATTERN.test(initialKode ?? '') ? initialKode : ''));
  const [jenis, setJenis] = useState('');
  const patung = useResource(() => api.patung.list(), []);
  const resource = useResource(() => api.mutasi.list({ kode, jenis }), [kode, jenis]);
  const options = useMemo(() => patung.data ?? [], [patung.data]);

  return (
    <Card
      title="Riwayat mutasi stok"
      actions={
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          <Select aria-label="Filter patung" value={kode} onChange={(e) => setKode(e.target.value)} className="h-8 w-full py-1 sm:w-56">
            <option value="">Semua patung</option>
            {options.map((p) => (
              <option key={p.kode} value={p.kode}>
                {p.kode} · {p.nama} {p.ukuran}
              </option>
            ))}
          </Select>
          <Select aria-label="Filter jenis" value={jenis} onChange={(e) => setJenis(e.target.value)} className="h-8 w-full py-1 sm:w-40">
            <option value="">Semua jenis</option>
            <option value="masuk">Masuk</option>
            <option value="keluar">Keluar</option>
            <option value="penyesuaian">Penyesuaian</option>
          </Select>
        </div>
      }
    >
      <AsyncContent resource={resource}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title="Belum ada mutasi" />
          ) : (
            <TableWrap>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Tanggal</th>
                    <th>Patung</th>
                    <th>Jenis</th>
                    <th className="num">Jumlah</th>
                    <th className="num">Stok akhir</th>
                    <th>Keterangan</th>
                    <th>Oleh</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((m) => (
                    <tr key={m.id}>
                      <td className="whitespace-nowrap">{tanggal(m.tanggal)}</td>
                      <td className="whitespace-nowrap">
                        <span className="font-mono text-xs text-slate-500">{m.kode}</span> {m.nama}
                      </td>
                      <td>
                        <Badge tone={JENIS_TONE[m.jenis]}>{m.jenis}</Badge>
                      </td>
                      <td className={`num font-medium ${m.qty > 0 ? 'text-emerald-700' : ''}`}>{m.qty > 0 ? `+${m.qty}` : m.qty}</td>
                      <td className="num">{angka(m.stokSetelah)}</td>
                      <td className="text-slate-600">{m.keterangan}</td>
                      <td className="whitespace-nowrap text-slate-500">{m.oleh}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )
        }
      </AsyncContent>
    </Card>
  );
}

export default function Stok() {
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'mutasi' ? 'mutasi' : 'daftar';

  return (
    <>
      <PageHeader title="Patung & stok barang jadi" description="Stok berkurang otomatis dari nota dan bertambah dari patung yang lolos QC. Semua perubahan tercatat di riwayat mutasi." />
      <Tabs
        label="Bagian stok"
        value={tab}
        onChange={(v) => setParams(v === 'mutasi' ? { tab: 'mutasi' } : {}, { replace: true })}
        tabs={[
          { value: 'daftar', label: 'Daftar patung' },
          { value: 'mutasi', label: 'Riwayat mutasi' },
        ]}
      />
      {tab === 'daftar' ? (
        <DaftarPatung canEdit={can('stok.edit')} />
      ) : (
        <RiwayatMutasi key={params.get('kode') ?? ''} initialKode={params.get('kode')} />
      )}
    </>
  );
}
