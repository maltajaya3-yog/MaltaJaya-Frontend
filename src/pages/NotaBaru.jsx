import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Trash2, TriangleAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { useLeaveGuard } from '../hooks/useLeaveGuard';
import KodeBarangCombobox from '../features/nota/KodeBarangCombobox';
import { ArsipkanDialog } from '../features/arsip/ArsipkanDialog';
import { TokoCombobox } from '../features/nota/TokoCombobox';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { todayISO } from '../lib/date';
import { angka, rupiah } from '../lib/format';
import { cleanText, isIntInRange, PHONE_PATTERN } from '../lib/validate';
import {
  AsyncContent,
  Button,
  ButtonLink,
  Card,
  Field,
  Input,
  invalidProps,
  Modal,
  Notice,
  PageHeader,
  Select,
  Textarea,
} from '../components/ui';

let lineSeq = 0;
const newLine = () => ({ key: ++lineSeq, kode: '', qty: '' });

/** Tambah toko rekanan, atau ubah toko bila `initial` diberikan. */
function TokoModal({ initial, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(initial);
  const [form, setForm] = useState(() =>
    isEdit ? { kode: initial.kode, nama: initial.nama, kota: initial.kota ?? '', telepon: initial.telepon ?? '' } : { kode: '', nama: '', kota: '', telepon: '' },
  );
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    e.stopPropagation(); // jangan ikut men-submit form nota
    const errs = {};
    if (!form.kode.trim()) errs.kode = 'Kode toko wajib diisi.';
    if (!cleanText(form.nama, 80)) errs.nama = 'Nama toko wajib diisi.';
    if (!cleanText(form.kota, 40)) errs.kota = 'Kota wajib diisi.';
    if (form.telepon && !PHONE_PATTERN.test(form.telepon.trim())) errs.telepon = 'Nomor telepon tidak valid.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      const toko = await toast.promise(isEdit ? api.toko.update(initial.id, form) : api.toko.create(form), {
        loading: 'Menyimpan toko…',
        success: isEdit ? 'Data toko diperbarui.' : 'Toko rekanan ditambahkan.',
      });
      onSaved(toko);
    } catch (err) {
      if (err.details?.code === 'DUPLICATE_CODE') setErrors({ kode: err.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={isEdit ? `Ubah toko ${initial.kode}` : 'Tambah toko rekanan'}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="toko-form" loading={saving}>
            {isEdit ? 'Simpan perubahan' : 'Simpan toko'}
          </Button>
        </>
      }
    >
      <form id="toko-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label="Kode toko" htmlFor="t-kode" error={errors.kode} required>
          <Input id="t-kode" value={form.kode} maxLength={32} onChange={(e) => setForm({ ...form, kode: e.target.value })} {...invalidProps('t-kode', errors.kode)} />
        </Field>
        <Field label="Nama toko" htmlFor="t-nama" error={errors.nama} required>
          <Input id="t-nama" value={form.nama} maxLength={80} onChange={(e) => setForm({ ...form, nama: e.target.value })} {...invalidProps('t-nama', errors.nama)} />
        </Field>
        <Field label="Kota" htmlFor="t-kota" error={errors.kota} required>
          <Input id="t-kota" value={form.kota} maxLength={40} onChange={(e) => setForm({ ...form, kota: e.target.value })} {...invalidProps('t-kota', errors.kota)} />
        </Field>
        <Field label="Telepon" htmlFor="t-telp" error={errors.telepon}>
          <Input id="t-telp" type="tel" value={form.telepon} maxLength={20} onChange={(e) => setForm({ ...form, telepon: e.target.value })} {...invalidProps('t-telp', errors.telepon)} />
        </Field>
      </form>
    </Modal>
  );
}

function NotaForm({ patung, tokoAwal }) {
  const { can } = useAuth();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();
  const today = todayISO();

  const [toko, setToko] = useState(tokoAwal);
  const [tipe, setTipe] = useState('toko');
  const [tokoId, setTokoId] = useState('');
  const [pelanggan, setPelanggan] = useState('');
  const [tanggal, setTanggal] = useState(today);
  const [metode, setMetode] = useState('tempo');
  const [tempoHari, setTempoHari] = useState('60');
  const [catatan, setCatatan] = useState('');
  const [lines, setLines] = useState(() => [newLine()]);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const lastRequest = useRef(null);
  const [tokoModal, setTokoModal] = useState(null); // null | { toko: null (baru) | toko (ubah) }
  const [hapusToko, setHapusToko] = useState(null); // toko yang akan diarsipkan
  const [mengajukan, setMengajukan] = useState(false);
  const [diajukan, setDiajukan] = useState(null); // { key, nomor: [] } kekurangan yang sudah diajukan
  const kodeRefs = useRef(new Map());
  const qtyRefs = useRef(new Map());

  const byKode = useMemo(() => new Map(patung.map((p) => [p.kode, p])), [patung]);

  const rows = lines.map((line) => {
    const kodeNorm = line.kode.trim().toUpperCase();
    return {
      ...line,
      kodeNorm,
      patung: byKode.get(kodeNorm) ?? null,
      qtyNum: isIntInRange(line.qty, 1, 10_000) ? Number(line.qty) : 0,
    };
  });
  const quantityByCode = new Map();
  rows.forEach((row) => quantityByCode.set(row.kodeNorm, (quantityByCode.get(row.kodeNorm) ?? 0) + row.qtyNum));
  rows.forEach((row) => {
    row.kurang = row.patung?.saldoAwalTerverifikasi ? Math.max(0, quantityByCode.get(row.kodeNorm) - row.patung.stok) : 0;
  });
  const isiBelumDisimpan =
    !saving &&
    (Boolean(tokoId) || Boolean(pelanggan.trim()) || Boolean(catatan.trim()) || lines.some((l) => l.kode.trim() || String(l.qty ?? '').trim()));
  useLeaveGuard(isiBelumDisimpan);
  const total = rows.reduce((sum, row) => sum + (row.patung?.harga ?? 0) * row.qtyNum, 0);
  const adaKekurangan = rows.some((row) => row.kurang > 0);
  // Kekurangan per barang (baris dengan kode sama dijumlahkan).
  const kekurangan = [...new Map(rows.filter((r) => r.kurang > 0).map((r) => [r.kodeNorm, { productId: r.patung.id, kode: r.kodeNorm, qty: r.kurang }])).values()];
  const kekuranganKey = kekurangan.map((k) => `${k.kode}:${k.qty}`).join('|');
  const sudahDiajukan = diajukan?.key === kekuranganKey;
  const belumSiap = rows.some((row) => row.patung && (!row.patung.saldoAwalTerverifikasi || row.patung.harga == null));
  const pilihToko = (id, data = toko) => {
    setTokoId(id);
    setTempoHari(String(data.find((t) => t.id === id)?.tempoHari ?? 60));
  };

  function updateLine(key, patch) {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function addLine() {
    if (lines.length >= 50) return;
    const l = newLine();
    setLines((ls) => [...ls, l]);
    requestAnimationFrame(() => kodeRefs.current.get(l.key)?.focus());
  }

  function removeLine(key) {
    setLines((ls) => (ls.length === 1 ? [newLine()] : ls.filter((l) => l.key !== key)));
  }

  async function ajukanKekurangan() {
    const pembeli = tipe === 'toko' ? toko.find((t) => t.id === tokoId)?.nama : cleanText(pelanggan, 80);
    setMengajukan(true);
    try {
      const rowsKb = await toast.promise(
        api.produksi.createKebutuhan(kekurangan.map((k) => ({
          productId: k.productId,
          qty: k.qty,
          sumber: 'nota',
          catatan: `Kekurangan pesanan${pembeli ? ` ${pembeli}` : ''} tanggal ${tanggal}`,
        }))),
        {
          loading: 'Mengajukan kekurangan ke Produksi…',
          success: (list) => `${list.length} kebutuhan produksi diajukan (${list.map((k) => k.no).join(', ')}).`,
        },
      );
      setDiajukan({ key: kekuranganKey, nomor: rowsKb.map((k) => k.no) });
    } catch {
      // ditampilkan oleh toast
    } finally {
      setMengajukan(false);
    }
  }

  /** Turunkan jumlah tiap baris agar tidak melebihi stok; baris yang tidak kebagian stok dihapus. */
  function sesuaikanKeStok() {
    setLines((ls) => {
      const sisa = new Map();
      const next = ls.flatMap((l) => {
        const kode = l.kode.trim().toUpperCase();
        const p = byKode.get(kode);
        if (!p?.saldoAwalTerverifikasi || !isIntInRange(l.qty, 1, 10_000)) return [l];
        const tersedia = sisa.has(kode) ? sisa.get(kode) : p.stok;
        const qty = Math.min(Number(l.qty), tersedia);
        sisa.set(kode, tersedia - qty);
        return qty > 0 ? [{ ...l, qty: String(qty) }] : [];
      });
      return next.length ? next : [newLine()];
    });
  }

  function validate() {
    const e = {};
    if (!tanggal || tanggal > today) e.tanggal = 'Tanggal tidak boleh di masa depan.';
    if (tipe === 'toko' && !tokoId) e.tokoId = 'Pilih toko rekanan.';
    if (tipe === 'umum' && !cleanText(pelanggan, 80)) e.pelanggan = 'Isi nama pelanggan.';
    if (metode === 'tempo' && !isIntInRange(tempoHari, 7, 180)) e.tempoHari = 'Tempo 7–180 hari.';
    const filled = rows.filter((r) => r.kodeNorm || r.qty);
    if (filled.length === 0) e.items = 'Tambahkan minimal satu barang.';
    filled.forEach((r) => {
      if (!r.patung) e[`kode-${r.key}`] = 'Kode tidak ditemukan.';
      if (!r.qtyNum) e[`qty-${r.key}`] = 'Isi jumlah.';
    });
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  async function submit() {
    setSaving(true);
    try {
      const payload = {
        tanggal,
        tokoId: tipe === 'toko' ? tokoId : null,
        pelanggan: tipe === 'umum' ? pelanggan : null,
        metode,
        tempoHari: Number(tempoHari),
        catatan,
        items: rows.filter((r) => r.patung && r.qtyNum).map((r) => ({ productId: r.patung.id, qty: r.qtyNum })),
      };
      const body = JSON.stringify(payload);
      if (lastRequest.current?.body !== body) lastRequest.current = { body, id: crypto.randomUUID() };
      const nota = await toast.promise(api.nota.create(payload, lastRequest.current.id), {
        loading: 'Menyimpan nota dan memotong stok…',
        success: (result) => `Nota ${result.no} tersimpan. Stok sudah dipotong.`,
      });
      navigate(`/nota/${nota.id}`, { replace: true });
    } catch {
      // Pesan dari API ditampilkan melalui toast, isian tetap tersedia.
    } finally {
      setSaving(false);
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (!validate()) {
      toast.error('Periksa kembali isian yang ditandai.');
      return;
    }
    if (adaKekurangan || belumSiap || saving) return;
    const terisi = rows.filter((r) => r.patung && r.qtyNum);
    const pembeli = tipe === 'toko' ? toko.find((t) => t.id === tokoId)?.nama : cleanText(pelanggan, 80);
    const ok = await confirm({
      tone: 'success',
      title: 'Simpan nota ini?',
      message: 'Setelah disimpan, stok langsung dipotong dan nota tidak bisa dihapus. Pastikan isiannya sudah benar.',
      details: [
        ['Pembeli', pembeli || '–'],
        ['Barang', `${terisi.length} baris · ${angka(terisi.reduce((n, r) => n + r.qtyNum, 0))} pcs`],
        ['Pembayaran', metode === 'tempo' ? `Tempo ${tempoHari} hari` : 'Tunai'],
        ['Total', rupiah(total)],
      ],
      confirmLabel: 'Simpan & potong stok',
    });
    if (ok) submit();
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">

      <div className="grid gap-4 lg:grid-cols-3">
        <Card title="Pembeli" className="lg:col-span-2" bodyClassName="grid gap-4 p-4 sm:grid-cols-2">
          <fieldset className="sm:col-span-2">
            <legend className="mb-1 text-sm font-medium text-slate-700">Jenis pembeli</legend>
            <div className="inline-flex rounded-md border border-slate-300 p-0.5">
              {[
                ['toko', 'Toko rekanan'],
                ['umum', 'Perorangan / gereja'],
              ].map(([v, label]) => (
                <label key={v} className={`cursor-pointer rounded px-3 py-1.5 text-sm ${tipe === v ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100'}`}>
                  <input
                    type="radio"
                    name="tipe"
                    value={v}
                    checked={tipe === v}
                    onChange={() => {
                      setTipe(v);
                      if (v === 'umum') setMetode('tunai');
                    }}
                    className="sr-only"
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          {tipe === 'toko' ? (
            <Field label="Toko" htmlFor="n-toko" error={errors.tokoId} required className="sm:col-span-2">
              <div className="flex gap-2">
                {/* Ikon hapus per toko = arsipkan (bisa dipulihkan dari menu Arsip). Hanya Owner & Manajer. */}
                <TokoCombobox
                  id="n-toko"
                  toko={toko}
                  value={tokoId}
                  onChange={(id) => pilihToko(id)}
                  onUbah={can('toko.create') ? (t) => setTokoModal({ toko: t }) : undefined}
                  onHapus={can('arsip.manage') ? setHapusToko : undefined}
                  error={errors.tokoId}
                />
                {can('toko.create') && (
                  <Button variant="secondary" className="shrink-0" onClick={() => setTokoModal({ toko: null })}>
                    <Plus className="size-4" aria-hidden="true" /> Toko baru
                  </Button>
                )}
              </div>
            </Field>
          ) : (
            <Field label="Nama pelanggan" htmlFor="n-pelanggan" error={errors.pelanggan} required className="sm:col-span-2">
              <Input id="n-pelanggan" value={pelanggan} maxLength={80} onChange={(e) => setPelanggan(e.target.value)} placeholder="Mis. Paroki Santo Yusup" {...invalidProps('n-pelanggan', errors.pelanggan)} />
            </Field>
          )}
        </Card>

        <Card title="Nota" bodyClassName="space-y-4 p-4">
          <Field label="Tanggal" htmlFor="n-tanggal" error={errors.tanggal} required>
            <Input id="n-tanggal" type="date" max={today} value={tanggal} onChange={(e) => setTanggal(e.target.value)} {...invalidProps('n-tanggal', errors.tanggal)} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Pembayaran" htmlFor="n-metode">
              <Select id="n-metode" value={metode} onChange={(e) => setMetode(e.target.value)}>
                <option value="tunai">Tunai</option>
                <option value="tempo" disabled={tipe === 'umum'}>
                  Tempo
                </option>
              </Select>
            </Field>
            {metode === 'tempo' && (
              <Field label="Tempo (hari)" htmlFor="n-tempo" error={errors.tempoHari}>
                <Input id="n-tempo" type="number" inputMode="numeric" min={7} max={180} value={tempoHari} onChange={(e) => setTempoHari(e.target.value)} {...invalidProps('n-tempo', errors.tempoHari)} />
              </Field>
            )}
          </div>
        </Card>
      </div>

      <Card title="Barang" bodyClassName="p-0">
        <div className="hidden grid-cols-[8rem_1fr_6rem_8rem_8rem_2.5rem] gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2 text-xs font-medium tracking-wide text-slate-500 uppercase md:grid">
          <span>Kode</span>
          <span>Nama barang</span>
          <span className="text-right">Jumlah</span>
          <span className="text-right">Harga</span>
          <span className="text-right">Subtotal</span>
          <span />
        </div>
        <ul className="divide-y divide-slate-100">
          {rows.map((r, idx) => {
            const kodeErr = errors[`kode-${r.key}`] && !r.patung ? errors[`kode-${r.key}`] : null;
            const qtyErr = errors[`qty-${r.key}`] && !r.qtyNum ? errors[`qty-${r.key}`] : null;
            return (
              <li key={r.key} className={`grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-2 px-4 py-3 md:grid-cols-[8rem_1fr_6rem_8rem_8rem_2.5rem] md:items-start ${r.kurang ? 'bg-red-50/60' : ''}`}>
                <div>
                  <label htmlFor={`kode-${r.key}`} className="mb-1 block text-xs text-slate-500 md:sr-only">
                    Kode barang {idx + 1}
                  </label>
                  <KodeBarangCombobox
                    id={`kode-${r.key}`}
                    label={`Kode barang ${idx + 1}`}
                    inputRef={(el) => {
                      if (el) kodeRefs.current.set(r.key, el);
                      else kodeRefs.current.delete(r.key);
                    }}
                    value={r.kode}
                    products={patung}
                    error={kodeErr}
                    onChange={(value) => updateLine(r.key, { kode: value })}
                    onSelect={(product) => {
                      updateLine(r.key, { kode: product.kode });
                      qtyRefs.current.get(r.key)?.focus();
                    }}
                  />
                  {kodeErr && (
                    <p id={`kode-${r.key}-error`} className="mt-1 text-xs text-red-600">
                      {kodeErr}
                    </p>
                  )}
                </div>
                <div className="col-span-2 row-start-2 text-sm md:col-span-1 md:row-start-auto md:pt-2">
                  {r.patung ? (
                    <>
                      <p className="text-slate-900">
                        {r.patung.nama} <span className="text-slate-500">{r.patung.ukuran}</span>
                      </p>
                      <p className={`text-xs ${r.kurang ? 'font-medium text-red-700' : 'text-slate-500'}`}>
                        {r.patung.saldoAwalTerverifikasi ? `Stok tersedia: ${angka(r.patung.stok)}` : 'Belum ada saldo awal'}
                        {r.kurang > 0 && ` · kurang ${angka(r.kurang)}`}
                      </p>
                    </>
                  ) : (
                    <p className="text-slate-400">{r.kodeNorm ? 'Pilih SKU yang sesuai' : 'Ketik kode untuk mengisi detail'}</p>
                  )}
                </div>
                <div>
                  <label htmlFor={`qty-${r.key}`} className="mb-1 block text-xs text-slate-500 md:sr-only">
                    Jumlah barang {idx + 1}
                  </label>
                  <Input
                    id={`qty-${r.key}`}
                    ref={(el) => {
                      if (el) qtyRefs.current.set(r.key, el);
                      else qtyRefs.current.delete(r.key);
                    }}
                    type="number"
                    inputMode="numeric"
                    min={1}
                    value={r.qty}
                    className="text-right"
                    onChange={(e) => updateLine(r.key, { qty: e.target.value })}
                    {...invalidProps(`qty-${r.key}`, qtyErr)}
                  />
                  {qtyErr && (
                    <p id={`qty-${r.key}-error`} className="mt-1 text-xs text-red-600">
                      {qtyErr}
                    </p>
                  )}
                </div>
                <p className="text-right text-sm tabular-nums text-slate-600 md:pt-2">
                  <span className="mb-1 block text-xs text-slate-500 md:hidden">Harga</span>
                  {r.patung?.harga != null ? rupiah(r.patung.harga) : r.patung ? 'Harga belum terverifikasi' : '–'}
                </p>
                <p className="col-span-2 text-right text-sm font-medium tabular-nums md:col-span-1 md:pt-2">
                  <span className="mr-2 text-xs font-normal text-slate-500 md:hidden">Subtotal</span>
                  {r.patung?.harga != null && r.qtyNum ? rupiah(r.patung.harga * r.qtyNum) : '–'}
                </p>
                <div className="col-start-2 row-start-1 flex justify-end md:col-start-auto md:row-start-auto md:pt-0.5">
                  <Button variant="dangerGhost" size="sm" onClick={() => removeLine(r.key)} aria-label={`Hapus baris ${idx + 1}`}>
                    <Trash2 className="size-4" aria-hidden="true" />
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-col gap-3 border-t border-slate-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <Button variant="secondary" size="sm" onClick={addLine} disabled={lines.length >= 50}>
            <Plus className="size-4" aria-hidden="true" /> Tambah baris
          </Button>
          <div className="text-right">
            <p className="text-xs text-slate-500">Total</p>
            <p className="text-lg font-semibold tabular-nums">{belumSiap ? '–' : rupiah(total)}</p>
          </div>
        </div>
        {errors.items && <p className="px-4 pb-3 text-sm text-red-600">{errors.items}</p>}
      </Card>

      {adaKekurangan && (
        <Notice tone="warning">
          <span className="inline-flex items-start gap-2">
            <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Jumlah pesanan melebihi stok tersedia. Sesuaikan jumlah barang sebelum menyimpan nota.
              {can('kebutuhan.create') && !sudahDiajukan && ' Kekurangannya bisa diajukan ke Produksi sebagai kebutuhan produksi.'}
              {sudahDiajukan && ` Kekurangan sudah diajukan ke Produksi (${diajukan.nomor.join(', ')}).`}
            </span>
          </span>
          <span className="mt-3 flex flex-wrap gap-2">
            {can('kebutuhan.create') && !sudahDiajukan && (
              <Button type="button" size="sm" variant="secondary" loading={mengajukan} onClick={ajukanKekurangan}>
                Ajukan kekurangan ke Produksi
              </Button>
            )}
            <Button type="button" size="sm" variant="secondary" onClick={sesuaikanKeStok}>
              Sesuaikan jumlah ke stok
            </Button>
          </span>
        </Notice>
      )}

      {belumSiap && <Notice tone="warning">Lengkapi harga jual dan saldo awal barang sebelum menyimpan nota.</Notice>}

      <Card bodyClassName="p-4">
        <Field label="Catatan (opsional)" htmlFor="n-catatan" hint="Tampil di nota cetak untuk bagian packing.">
          <Textarea id="n-catatan" value={catatan} maxLength={200} onChange={(e) => setCatatan(e.target.value)} rows={2} />
        </Field>
      </Card>

      <div className="flex justify-end gap-2">
        <ButtonLink to="/nota" variant="secondary">
          Batal
        </ButtonLink>
        <Button type="submit" loading={saving} disabled={adaKekurangan || belumSiap}>
          Simpan nota
        </Button>
      </div>

      {hapusToko && (
        <ArsipkanDialog
          jenis="customer"
          id={hapusToko.id}
          judul={hapusToko.nama}
          keterangan={hapusToko.kode}
          labelAksi="Hapus"
          catatan="Toko tidak muncul lagi di pilihan nota dan daftar piutang. Nota dan buku piutang lamanya tetap tersimpan, dan toko bisa dipulihkan dari menu Arsip."
          onClose={() => setHapusToko(null)}
          onDone={() => {
            setToko((list) => list.filter((t) => t.id !== hapusToko.id));
            if (tokoId === hapusToko.id) setTokoId('');
            setHapusToko(null);
          }}
        />
      )}
      {tokoModal && (
        <TokoModal
          initial={tokoModal.toko}
          onClose={() => setTokoModal(null)}
          onSaved={(t) => {
            if (tokoModal.toko) {
              setToko((list) => list.map((x) => (x.id === t.id ? t : x)));
            } else {
              setToko((list) => [...list, t]);
              pilihToko(t.id, [t]);
            }
            setTokoModal(null);
          }}
        />
      )}
    </form>
  );
}

export default function NotaBaru() {
  const resource = useResource(() => Promise.all([api.patung.list(), api.toko.list()]), []);
  return (
    <>
      <PageHeader
        title="Buat nota penjualan"
        description="Cari barang berdasarkan kode atau nama. Stok langsung terpotong saat nota disimpan."
        back={{ to: '/nota', label: 'Daftar nota' }}
      />
      <AsyncContent resource={resource}>{([patung, toko]) => <NotaForm patung={patung} tokoAwal={toko} />}</AsyncContent>
    </>
  );
}
