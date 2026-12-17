import { useState } from 'react';
import { ArrowLeftRight, Pencil, Plus } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useResource } from '../../hooks/useResource';
import { rupiah } from '../../lib/format';
import { cleanText, isIntInRange } from '../../lib/validate';
import { AsyncContent, Badge, Button, Card, EmptyState, Field, Input, invalidProps, LocalPaged, Modal, Select, TableWrap } from '../../components/ui';
import { api } from '../../services/api';
import { BAGIAN, bagianKaryawan, JENIS_KARYAWAN, labelJenis, PREMI_HARIAN_DEFAULT, usulanTarifLembur } from '../../services/modules/karyawan';

const KODE_PATTERN = /^[A-Z0-9._-]{2,32}$/;
const MAX_TARIF = 100_000_000;

// Perpindahan dua arah antara karyawan harian dan perajin borongan (kontrak per unit).
const TUJUAN_PINDAH = { harian: 'borongan', borongan: 'harian' };
const HINT_LEMBUR = 'Usulan otomatis: tarif harian ÷ 7, dibulatkan ke atas per Rp100. Boleh diubah. Dipakai juga untuk potongan telat (per menit = tarif ÷ 60).';

// Isi tarif lembur otomatis selama nilainya masih kosong atau masih sama dengan usulan dari tarif harian sebelumnya.
function ikutiUsulan(tarifLemburSekarang, tarifHarianLama, tarifHarianBaru) {
  const lembur = Number(tarifLemburSekarang) || 0;
  return lembur === 0 || lembur === usulanTarifLembur(tarifHarianLama) ? String(usulanTarifLembur(tarifHarianBaru)) : tarifLemburSekarang;
}

function PindahJenisModal({ karyawan, onClose, onSaved }) {
  const toast = useToast();
  const tujuan = TUJUAN_PINDAH[karyawan.jenis];
  const keHarian = tujuan === 'harian';
  const [tarifHarian, setTarifHarian] = useState(String(karyawan.tarifHarian || ''));
  const [tarifLembur, setTarifLembur] = useState(String(karyawan.tarifLembur || usulanTarifLembur(karyawan.tarifHarian)));
  const [errors, setErrors] = useState({});
  const ubahTarifHarian = (value) => {
    setTarifLembur((lembur) => ikutiUsulan(lembur, tarifHarian, value));
    setTarifHarian(value);
  };
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (keHarian && !isIntInRange(tarifHarian, 1, MAX_TARIF)) errs.tarifHarian = 'Isi tarif harian lebih dari 0.';
    if (keHarian && !isIntInRange(tarifLembur, 0, MAX_TARIF)) errs.tarifLembur = 'Isi angka 0 atau lebih.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const changes = keHarian ? { jenis: tujuan, tarifHarian: Number(tarifHarian), tarifLembur: Number(tarifLembur) } : { jenis: tujuan };
    setSaving(true);
    try {
      await toast.promise(api.karyawan.update(karyawan.id, changes), {
        loading: 'Memindahkan jenis pekerja…',
        success: (k) => `${k.nama} sekarang ${JENIS_KARYAWAN[k.jenis].toLowerCase()}.`,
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
      onClose={() => !saving && onClose()}
      size="sm"
      title="Pindah jenis pekerja"
      description={`${karyawan.nama} (${karyawan.kode}): ${JENIS_KARYAWAN[karyawan.jenis]} → ${JENIS_KARYAWAN[tujuan]}`}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="pindah-jenis-form" loading={saving}>
            Pindahkan
          </Button>
        </>
      }
    >
      <form id="pindah-jenis-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <ul className="list-disc space-y-1 rounded-md bg-slate-50 py-2 pr-3 pl-7 text-sm text-slate-600">
          <li>Riwayat absensi, produksi, dan slip gaji yang sudah dibayar tidak berubah.</li>
          <li>Bisa dipindah setelah semua absensi dan unit lolos QC jenis lama masuk periode payroll yang sudah dibayar, dan tidak ada batch yang masih menunggu QC.</li>
          <li>
            {keHarian
              ? 'Mulai sekarang karyawan ini muncul di Absensi dan digaji per hari, tidak lagi di form batch produksi.'
              : 'Mulai sekarang karyawan ini muncul di form batch produksi dan digaji per unit lolos QC, tidak lagi di Absensi.'}
          </li>
        </ul>
        {keHarian && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tarif harian (Rp)" htmlFor="pj-harian" error={errors.tarifHarian} required>
              <Input id="pj-harian" type="number" inputMode="numeric" min={1} value={tarifHarian} onChange={(e) => ubahTarifHarian(e.target.value)} {...invalidProps('pj-harian', errors.tarifHarian)} />
            </Field>
            <Field label="Tarif lembur per jam (Rp)" htmlFor="pj-lembur" error={errors.tarifLembur} hint={HINT_LEMBUR}>
              <Input id="pj-lembur" type="number" inputMode="numeric" min={0} value={tarifLembur} onChange={(e) => setTarifLembur(e.target.value)} {...invalidProps('pj-lembur', errors.tarifLembur)} />
            </Field>
          </div>
        )}
      </form>
    </Modal>
  );
}

function KaryawanForm({ karyawan, onClose, onSaved }) {
  const toast = useToast();
  const edit = Boolean(karyawan);
  const [form, setForm] = useState({
    kode: karyawan?.kode ?? '',
    nama: karyawan?.nama ?? '',
    panggilan: karyawan?.panggilan ?? '',
    jenis: karyawan?.jenis ?? 'borongan',
    kelompok: karyawan && BAGIAN[karyawan.jenis] ? (bagianKaryawan(karyawan.jenis, karyawan.kelompok) ?? '') : (karyawan?.kelompok ?? ''),
    tarifHarian: String(karyawan?.tarifHarian ?? 0),
    tarifLembur: String(karyawan?.tarifLembur ?? 0),
    premiHarian: String(karyawan?.premiHarian ?? PREMI_HARIAN_DEFAULT),
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const setTarifHarian = (e) => {
    const value = e.target.value;
    setForm((f) => ({ ...f, tarifHarian: value, tarifLembur: ikutiUsulan(f.tarifLembur, f.tarifHarian, value) }));
  };
  const pakaiTarifHarian = form.jenis !== 'borongan';
  const daftarBagian = BAGIAN[form.jenis];

  async function onSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!KODE_PATTERN.test(form.kode.trim().toUpperCase())) errs.kode = 'Kode 2–32 karakter: huruf, angka, titik, strip, atau garis bawah.';
    if (cleanText(form.nama, 120).length < 2) errs.nama = 'Isi nama lengkap.';
    if (daftarBagian && !form.kelompok) errs.kelompok = 'Pilih bagian.';
    if (!isIntInRange(form.tarifHarian, 0, MAX_TARIF)) errs.tarifHarian = 'Isi angka 0 atau lebih.';
    if (!isIntInRange(form.tarifLembur, 0, MAX_TARIF)) errs.tarifLembur = 'Isi angka 0 atau lebih.';
    if (!isIntInRange(form.premiHarian, 0, MAX_TARIF)) errs.premiHarian = 'Isi angka 0 atau lebih.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const input = { ...form, tarifHarian: Number(form.tarifHarian), tarifLembur: Number(form.tarifLembur), premiHarian: Number(form.premiHarian) };
    // Saat mengubah, kirim hanya field yang berubah (jenis pekerja dikunci backend bila sudah ada riwayat).
    const changes = edit ? Object.fromEntries(Object.entries(input).filter(([k, v]) => v !== karyawan[k])) : input;
    if (edit && Object.keys(changes).length === 0) {
      onClose();
      return;
    }
    setSaving(true);
    try {
      await toast.promise(edit ? api.karyawan.update(karyawan.id, changes) : api.karyawan.create(input), {
        loading: 'Menyimpan data karyawan…',
        success: (k) => (edit ? `Data ${k.nama} diperbarui.` : `${k.nama} ditambahkan.`),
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
      onClose={() => !saving && onClose()}
      size="sm"
      title={edit ? 'Ubah data karyawan' : 'Tambah karyawan'}
      description="Borongan (Cetak, Prodo, Cat) dibayar per patung lolos QC; harian (Rias, Plastik) dibayar dari absensi."
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="karyawan-form" loading={saving}>
            Simpan
          </Button>
        </>
      }
    >
      <form id="karyawan-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Kode" htmlFor="kr-kode" error={errors.kode} required>
            <Input id="kr-kode" value={form.kode} maxLength={32} onChange={set('kode')} placeholder="Mis. PRJ-01" className="uppercase" {...invalidProps('kr-kode', errors.kode)} />
          </Field>
          <Field label="Jenis pekerja" htmlFor="kr-jenis" required>
            <Select id="kr-jenis" value={form.jenis} onChange={(e) => setForm((f) => ({ ...f, jenis: e.target.value, kelompok: '' }))} disabled={edit} title={edit ? 'Gunakan tombol Pindah jenis di tabel' : undefined}>
              {Object.entries(JENIS_KARYAWAN).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="Nama lengkap" htmlFor="kr-nama" error={errors.nama} required>
          <Input id="kr-nama" value={form.nama} maxLength={120} onChange={set('nama')} {...invalidProps('kr-nama', errors.nama)} />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nama panggilan" htmlFor="kr-panggilan">
            <Input id="kr-panggilan" value={form.panggilan} maxLength={120} onChange={set('panggilan')} />
          </Field>
          {daftarBagian ? (
            <Field label="Bagian" htmlFor="kr-kelompok" error={errors.kelompok} required>
              <Select id="kr-kelompok" value={form.kelompok} onChange={set('kelompok')} {...invalidProps('kr-kelompok', errors.kelompok)}>
                <option value="">Pilih bagian…</option>
                {Object.entries(daftarBagian).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
          ) : (
            <Field label="Kelompok" htmlFor="kr-kelompok">
              <Input id="kr-kelompok" value={form.kelompok} maxLength={50} onChange={set('kelompok')} placeholder="Mis. Kantor" />
            </Field>
          )}
        </div>
        {pakaiTarifHarian ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tarif harian (Rp)" htmlFor="kr-harian" error={errors.tarifHarian} hint="Gaji = hari masuk × tarif harian.">
              <Input id="kr-harian" type="number" inputMode="numeric" min={0} value={form.tarifHarian} onChange={setTarifHarian} {...invalidProps('kr-harian', errors.tarifHarian)} />
            </Field>
            <Field label="Tarif lembur per jam (Rp)" htmlFor="kr-lembur" error={errors.tarifLembur} hint={HINT_LEMBUR}>
              <Input id="kr-lembur" type="number" inputMode="numeric" min={0} value={form.tarifLembur} onChange={set('tarifLembur')} {...invalidProps('kr-lembur', errors.tarifLembur)} />
            </Field>
            <Field label="Premi kerajinan per hari (Rp)" htmlFor="kr-premi" error={errors.premiHarian} hint="Bonus per hari masuk yang dicentang premi dan telat maksimal 15 menit.">
              <Input id="kr-premi" type="number" inputMode="numeric" min={0} value={form.premiHarian} onChange={set('premiHarian')} {...invalidProps('kr-premi', errors.premiHarian)} />
            </Field>
          </div>
        ) : (
          <p className="rounded-md bg-slate-50 px-3 py-2 text-sm text-slate-600">
            Gaji perajin borongan = jumlah lolos QC × tarif borongan per produk (diatur di halaman Stok).
          </p>
        )}
      </form>
    </Modal>
  );
}

export function Employees() {
  const toast = useToast();
  const [jenis, setJenis] = useState('');
  const [status, setStatus] = useState('active');
  const [cari, setCari] = useState('');
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null);
  const [toggling, setToggling] = useState(null);
  const confirm = useConfirm();
  const [pindah, setPindah] = useState(null);
  // Filter "borongan:Cetak", "harian:Rias" dsb. = jenis dari backend lalu disaring per bagian di sisi klien.
  const [jenisApi, bagianFilter] = jenis.split(':');
  const list = useResource(
    () =>
      api.karyawan
        .list({ jenis: jenisApi, status, cari: query })
        .then((rows) => (bagianFilter ? rows.filter((k) => bagianKaryawan(jenisApi, k.kelompok) === bagianFilter) : rows)),
    [jenis, status, query],
  );

  async function toggleAktif(k) {
    if (
      k.aktif &&
      !(await confirm({
        tone: 'danger',
        title: `Nonaktifkan ${k.nama}?`,
        message: 'Karyawan nonaktif tidak muncul di absensi dan tidak ikut dihitung di draf payroll berikutnya. Riwayat lamanya tetap tersimpan.',
        confirmLabel: 'Nonaktifkan',
      }))
    )
      return;
    setToggling(k.id);
    try {
      await toast.promise(api.karyawan.update(k.id, { aktif: !k.aktif }), {
        loading: k.aktif ? 'Menonaktifkan…' : 'Mengaktifkan…',
        success: k.aktif ? `${k.nama} dinonaktifkan.` : `${k.nama} diaktifkan kembali.`,
      });
      list.reload();
    } catch {
      // ditampilkan oleh toast
    } finally {
      setToggling(null);
    }
  }

  return (
    <Card
      title="Data karyawan"
      actions={
        <Button size="sm" onClick={() => setModal({ karyawan: null })}>
          <Plus className="size-4" aria-hidden="true" /> Tambah karyawan
        </Button>
      }
    >
      <form
        className="flex flex-wrap gap-2 px-5 pb-4"
        onSubmit={(e) => {
          e.preventDefault();
          setQuery(cari);
        }}
      >
        <Input aria-label="Cari karyawan" value={cari} onChange={(e) => setCari(e.target.value)} onBlur={() => setQuery(cari)} placeholder="Cari nama atau kode…" className="h-9 w-56" maxLength={60} />
        <Select aria-label="Jenis pekerja" value={jenis} onChange={(e) => setJenis(e.target.value)} className="h-9 w-44">
          <option value="">Semua jenis</option>
          {Object.entries(JENIS_KARYAWAN).map(([value, label]) =>
            BAGIAN[value] ? (
              <optgroup key={value} label={label}>
                <option value={value}>Semua {label.toLowerCase()}</option>
                {Object.entries(BAGIAN[value]).map(([bagian, labelBagian]) => (
                  <option key={bagian} value={`${value}:${bagian}`}>
                    {labelBagian}
                  </option>
                ))}
              </optgroup>
            ) : (
              <option key={value} value={value}>
                {label}
              </option>
            ),
          )}
        </Select>
        <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className="h-9 w-36">
          <option value="active">Aktif</option>
          <option value="inactive">Nonaktif</option>
          <option value="all">Semua status</option>
        </Select>
      </form>

      <AsyncContent resource={list}>
        {(rows) =>
          rows.length === 0 ? (
            <EmptyState title="Belum ada karyawan" description="Tambahkan perajin borongan dan karyawan harian agar bisa dipakai di Produksi, Absensi, dan Payroll." />
          ) : (
            <LocalPaged rows={rows} resetKey={`${query}|${jenis}|${status}`}>
              {(pageRows) => (
                <TableWrap>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Kode</th>
                        <th>Nama</th>
                        <th>Jenis</th>
                        <th>Kelompok</th>
                        <th className="num">Tarif harian</th>
                        <th className="num">Lembur/jam</th>
                        <th className="num">Premi/hari</th>
                        <th>Status</th>
                        <th className="w-0" />
                      </tr>
                    </thead>
                    <tbody>
                      {pageRows.map((k) => (
                        <tr key={k.id} className={k.aktif ? '' : 'text-slate-400'}>
                          <td className="font-mono text-xs whitespace-nowrap">{k.kode}</td>
                          <td>
                            {k.nama}
                            {k.panggilan && <span className="block text-xs text-slate-500">{k.panggilan}</span>}
                          </td>
                          <td className="whitespace-nowrap">{labelJenis(k)}</td>
                          <td className="text-slate-600">{(!BAGIAN[k.jenis] && k.kelompok) || '–'}</td>
                          <td className="num">{k.jenis === 'borongan' ? '–' : rupiah(k.tarifHarian)}</td>
                          <td className="num">{k.jenis === 'borongan' ? '–' : rupiah(k.tarifLembur)}</td>
                          <td className="num">{k.jenis === 'borongan' ? '–' : rupiah(k.premiHarian)}</td>
                          <td>
                            <Badge tone={k.aktif ? 'success' : 'neutral'}>{k.aktif ? 'Aktif' : 'Nonaktif'}</Badge>
                          </td>
                          <td>
                            <div className="flex justify-end gap-1.5">
                              <Button size="sm" variant="ghost" onClick={() => setModal({ karyawan: k })} aria-label={`Ubah ${k.nama}`}>
                                <Pencil className="size-3.5" aria-hidden="true" /> Ubah
                              </Button>
                              {TUJUAN_PINDAH[k.jenis] && k.aktif && (
                                <Button size="sm" variant="ghost" onClick={() => setPindah(k)} aria-label={`Pindah jenis ${k.nama}`}>
                                  <ArrowLeftRight className="size-3.5" aria-hidden="true" /> Pindah jenis
                                </Button>
                              )}
                              <Button size="sm" variant="secondary" loading={toggling === k.id} onClick={() => toggleAktif(k)}>
                                {k.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              )}
            </LocalPaged>
          )
        }
      </AsyncContent>

      {pindah && (
        <PindahJenisModal
          karyawan={pindah}
          onClose={() => setPindah(null)}
          onSaved={() => {
            setPindah(null);
            list.reload();
          }}
        />
      )}

      {modal && (
        <KaryawanForm
          karyawan={modal.karyawan}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            list.reload();
          }}
        />
      )}
    </Card>
  );
}
