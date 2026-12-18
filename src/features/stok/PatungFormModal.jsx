import { useState } from 'react';
import { useResource } from '../../hooks/useResource';
import { KategoriCombobox } from '../kas/KategoriCombobox';
import { Sparkles } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { cleanText, isIntInRange, KODE_PATTERN, MAX_RUPIAH } from '../../lib/validate';
import { rupiah } from '../../lib/format';
import { Button, Field, ImagePicker, Input, invalidProps, Modal, Select } from '../../components/ui';

// Dipakai selama daftar kategori dari server belum termuat.
const KATEGORI_BAWAAN = [
  { kode: 'patung', label: 'Patung', buatan: false },
  { kode: 'salib', label: 'Salib', buatan: false },
];

const EMPTY_FORM = { kode: '', nama: '', kategori: 'patung', bahan: '', ukuran: '', harga: '', tarifBorongan: '0', stokAwal: '' };

function toForm(patung) {
  if (!patung) return EMPTY_FORM;
  return { ...patung, harga: String(patung.harga ?? ''), tarifBorongan: String(patung.tarifBorongan ?? 0), stokAwal: '' };
}

function validateForm(form, { isEdit, canEditRate }) {
  const e = {};
  if (!form.kategori) e.kategori = 'Pilih kategori.';
  if (!isEdit && !KODE_PATTERN.test(form.kode.trim().toUpperCase())) e.kode = 'Mulai dengan huruf atau angka. Gunakan huruf, angka, spasi, titik, garis miring, atau tanda hubung.';
  if (!cleanText(form.nama, 80)) e.nama = 'Nama wajib diisi.';
  if (canEditRate && form.harga !== '' && !isIntInRange(form.harga, 0, MAX_RUPIAH)) e.harga = 'Isi nominal Rupiah yang valid.';
  if (canEditRate && !isIntInRange(form.tarifBorongan, 0, MAX_RUPIAH)) e.tarifBorongan = 'Isi angka 0 atau lebih.';
  if (!isEdit && form.stokAwal !== '' && !isIntInRange(form.stokAwal, 0, 100_000)) e.stokAwal = 'Isi angka 0 atau lebih.';
  return e;
}

/** Hasil audit harga dari model katalog AI (estimasi harga wajar + peringatan salah ketik). */
function CekHargaAI({ form }) {
  const [state, setState] = useState({ loading: false, hasil: null, error: null });
  const ready = cleanText(form.nama, 80);

  async function cek() {
    setState({ loading: true, hasil: null, error: null });
    try {
      setState({ loading: false, hasil: await api.ai.cekHarga(form), error: null });
    } catch (err) {
      setState({ loading: false, hasil: null, error: err.message });
    }
  }

  const { hasil } = state;
  return (
    <div className="space-y-2 rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-sm sm:col-span-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-slate-600">Bandingkan harga jual dengan estimasi harga wajar dari model AI katalog.</p>
        <Button type="button" size="sm" variant="secondary" onClick={cek} loading={state.loading} disabled={!ready}>
          <Sparkles className="size-3.5" aria-hidden="true" /> Cek harga wajar (AI)
        </Button>
      </div>
      {state.error && <p className="text-red-700">{state.error}</p>}
      {hasil && (
        <div className="space-y-1 text-slate-700">
          <p>
            Estimasi <span className="font-semibold">{rupiah(hasil.estimasi)}</span> (wajar {rupiah(hasil.rentang[0])} – {rupiah(hasil.rentang[1])}) · dikenali
            sebagai {hasil.subKategori.toLowerCase()} ({Math.round(hasil.yakin * 100)}% yakin)
          </p>
          {hasil.catatan.map((c) => (
            <p key={c} className={hasil.anomali ? 'text-amber-800' : 'text-emerald-700'}>
              {c}
            </p>
          ))}
          <p className="text-xs text-slate-500">Hanya saran: model dilatih dari data katalog contoh, harga akhir tetap keputusan Owner.</p>
        </div>
      )}
    </div>
  );
}

/**
 * Tambah / ubah patung, termasuk foto produk.
 * Data patung disimpan dulu, lalu foto. Keduanya dilaporkan dalam SATU notifikasi.
 * Bila foto gagal, data tetap tersimpan dan pesannya menyarankan unggah ulang lewat tombol ubah.
 */
export function PatungFormModal({ initial, canEditRate, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(initial);
  const [form, setForm] = useState(() => toForm(initial));
  const [foto, setFoto] = useState({ file: null, removed: false });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const kategoriRes = useResource(api.patung.kategori, []);
  const daftarKategori = kategoriRes.data ?? KATEGORI_BAWAAN;

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function saveFoto(patung) {
    if (foto.file) await api.patung.uploadFoto(patung.id, foto.file);
    else if (foto.removed) await api.patung.hapusFoto(patung.id);
  }

  /** Simpan data lalu foto. Gagal di foto -> error dengan `dataSaved` agar modal tetap ditutup. */
  async function saveAll(payload) {
    const saved = await (isEdit ? api.patung.update(initial.id, payload) : api.patung.create(payload));
    try {
      await saveFoto(saved);
    } catch (err) {
      const fotoErr = new Error(`Data produk tersimpan, tetapi foto gagal disimpan: ${err.message} Coba unggah ulang lewat tombol ubah.`);
      fotoErr.dataSaved = true;
      throw fotoErr;
    }
    return saved;
  }

  async function onSubmit(e) {
    e.preventDefault();
    const errs = validateForm(form, { isEdit, canEditRate });
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    const payload = {
      kode: form.kode,
      nama: form.nama,
      kategori: form.kategori,
      bahan: form.bahan,
      ukuran: form.ukuran,
      harga: canEditRate ? (form.harga === '' ? null : Number(form.harga)) : undefined,
      // Tarif borongan hanya dikirim oleh Owner & Manajer; backend menolak perubahan dari role lain.
      tarifBorongan: canEditRate ? Number(form.tarifBorongan) : undefined,
      stokAwal: form.stokAwal === '' ? undefined : Number(form.stokAwal),
    };
    try {
      await toast.promise(saveAll(payload), {
        loading: 'Menyimpan produk…',
        success: isEdit ? 'Produk berhasil diperbarui.' : 'Produk berhasil disimpan.',
      });
    } catch (err) {
      setSaving(false);
      if (err.dataSaved) onSaved(); // data sudah masuk, hanya fotonya yang gagal
      else if (err.details?.field) setErrors({ [err.details.field]: err.message });
      return;
    }
    setSaving(false);
    onSaved();
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? `Ubah ${initial.kode}` : 'Tambah patung'}
      description={isEdit ? 'Jumlah stok tidak diubah di sini. Gunakan "Sesuaikan" untuk stok opname.' : undefined}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="patung-form" loading={saving}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="patung-form" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <ImagePicker
            label="Foto produk"
            file={foto.file}
            currentUrl={initial?.fotoUrl}
            removed={foto.removed}
            error={errors.foto}
            onChange={(file, { removed }) => setFoto({ file, removed })}
          />
        </div>
        <Field label="Kode" htmlFor="f-kode" error={errors.kode} required={!isEdit}>
          <Input id="f-kode" value={form.kode} onChange={set('kode')} disabled={isEdit} maxLength={50} placeholder="DEMO PT-120" className="font-mono uppercase" {...invalidProps('f-kode', errors.kode)} />
        </Field>
        <Field label="Kategori" htmlFor="f-kategori" error={errors.kategori ?? errors.main_category} required>
          <KategoriCombobox
            id="f-kategori"
            pilihan={daftarKategori}
            value={form.kategori}
            onChange={(kategori) => {
              setForm((f) => ({ ...f, kategori }));
              setErrors((e) => ({ ...e, kategori: undefined, main_category: undefined }));
            }}
            onReload={kategoriRes.reload}
            tambah={api.patung.tambahKategori}
            hapus={api.patung.hapusKategori}
            contohBaru="Mis. Tempat lilin"
            error={errors.kategori ?? errors.main_category}
          />
        </Field>
        <Field label="Bahan" htmlFor="f-bahan">
          <Select id="f-bahan" value={form.bahan} onChange={set('bahan')}>
            <option value="">Belum diisi</option>
            <option>Fiberglass</option>
            <option>Kayu</option>
          </Select>
        </Field>
        <Field label="Nama patung" htmlFor="f-nama" error={errors.nama} required className="sm:col-span-2">
          <Input id="f-nama" value={form.nama} onChange={set('nama')} maxLength={80} {...invalidProps('f-nama', errors.nama)} />
        </Field>
        <Field label="Ukuran" htmlFor="f-ukuran" error={errors.ukuran}>
          <Input id="f-ukuran" value={form.ukuran} onChange={set('ukuran')} maxLength={20} placeholder="30 cm" {...invalidProps('f-ukuran', errors.ukuran)} />
        </Field>
        <Field label="Harga jual (Rp)" htmlFor="f-harga" error={errors.harga} hint={form.harga === '' ? 'Harga belum terverifikasi' : undefined}>
          <Input id="f-harga" type="number" inputMode="numeric" min={0} value={form.harga} onChange={set('harga')} disabled={!canEditRate} {...invalidProps('f-harga', errors.harga)} />
        </Field>
        {canEditRate && <CekHargaAI form={form} />}
        {canEditRate && (
          <Field label="Tarif borongan per patung (Rp)" htmlFor="f-tarif" error={errors.tarifBorongan} hint="Dipakai untuk menghitung gaji perajin." required>
            <Input id="f-tarif" type="number" inputMode="numeric" min={0} value={form.tarifBorongan} onChange={set('tarifBorongan')} {...invalidProps('f-tarif', errors.tarifBorongan)} />
          </Field>
        )}
        {!isEdit && (
          <Field label="Stok awal" htmlFor="f-stok" error={errors.stokAwal} hint="Isi setelah hitung fisik. Masukkan 0 jika sudah dicek dan kosong.">
            <Input id="f-stok" type="number" inputMode="numeric" min={0} value={form.stokAwal} onChange={set('stokAwal')} {...invalidProps('f-stok', errors.stokAwal)} />
          </Field>
        )}
      </form>
    </Modal>
  );
}
