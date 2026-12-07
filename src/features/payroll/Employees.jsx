import { useState } from 'react';
import { Pencil, Plus } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useResource } from '../../hooks/useResource';
import { rupiah } from '../../lib/format';
import { cleanText, isIntInRange } from '../../lib/validate';
import { AsyncContent, Badge, Button, Card, EmptyState, Field, Input, invalidProps, LocalPaged, Modal, Select, TableWrap } from '../../components/ui';
import { api } from '../../services/api';
import { JENIS_KARYAWAN } from '../../services/modules/karyawan';

const KODE_PATTERN = /^[A-Z0-9._-]{2,32}$/;
const MAX_TARIF = 100_000_000;

function KaryawanForm({ karyawan, onClose, onSaved }) {
  const toast = useToast();
  const edit = Boolean(karyawan);
  const [form, setForm] = useState({
    kode: karyawan?.kode ?? '',
    nama: karyawan?.nama ?? '',
    panggilan: karyawan?.panggilan ?? '',
    jenis: karyawan?.jenis ?? 'borongan',
    kelompok: karyawan?.kelompok ?? '',
    tarifHarian: String(karyawan?.tarifHarian ?? 0),
    tarifLembur: String(karyawan?.tarifLembur ?? 0),
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const pakaiTarifHarian = form.jenis !== 'borongan';

  async function onSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!KODE_PATTERN.test(form.kode.trim().toUpperCase())) errs.kode = 'Kode 2–32 karakter: huruf, angka, titik, strip, atau garis bawah.';
    if (cleanText(form.nama, 120).length < 2) errs.nama = 'Isi nama lengkap.';
    if (!isIntInRange(form.tarifHarian, 0, MAX_TARIF)) errs.tarifHarian = 'Isi angka 0 atau lebih.';
    if (!isIntInRange(form.tarifLembur, 0, MAX_TARIF)) errs.tarifLembur = 'Isi angka 0 atau lebih.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const input = { ...form, tarifHarian: Number(form.tarifHarian), tarifLembur: Number(form.tarifLembur) };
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
      description="Perajin borongan muncul di form batch produksi; karyawan harian muncul di absensi dan payroll."
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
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
            <Select id="kr-jenis" value={form.jenis} onChange={set('jenis')}>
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
          <Field label="Kelompok" htmlFor="kr-kelompok">
            <Input id="kr-kelompok" value={form.kelompok} maxLength={50} onChange={set('kelompok')} placeholder="Mis. Cetak, Kantor" />
          </Field>
        </div>
        {pakaiTarifHarian ? (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tarif harian (Rp)" htmlFor="kr-harian" error={errors.tarifHarian} hint="Gaji = hari masuk × tarif harian.">
              <Input id="kr-harian" type="number" inputMode="numeric" min={0} value={form.tarifHarian} onChange={set('tarifHarian')} {...invalidProps('kr-harian', errors.tarifHarian)} />
            </Field>
            <Field label="Tarif lembur per jam (Rp)" htmlFor="kr-lembur" error={errors.tarifLembur}>
              <Input id="kr-lembur" type="number" inputMode="numeric" min={0} value={form.tarifLembur} onChange={set('tarifLembur')} {...invalidProps('kr-lembur', errors.tarifLembur)} />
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
  const list = useResource(() => api.karyawan.list({ jenis, status, cari: query }), [jenis, status, query]);

  async function toggleAktif(k) {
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
        <Input aria-label="Cari karyawan" value={cari} onChange={(e) => setCari(e.target.value)} onBlur={() => setQuery(cari)} placeholder="Cari nama atau kode…" className="h-9 w-56" />
        <Select aria-label="Jenis pekerja" value={jenis} onChange={(e) => setJenis(e.target.value)} className="h-9 w-44">
          <option value="">Semua jenis</option>
          {Object.entries(JENIS_KARYAWAN).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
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
                          <td className="whitespace-nowrap">{JENIS_KARYAWAN[k.jenis] ?? k.jenis}</td>
                          <td className="text-slate-600">{k.kelompok || '–'}</td>
                          <td className="num">{k.jenis === 'borongan' ? '–' : rupiah(k.tarifHarian)}</td>
                          <td>
                            <Badge tone={k.aktif ? 'success' : 'neutral'}>{k.aktif ? 'Aktif' : 'Nonaktif'}</Badge>
                          </td>
                          <td>
                            <div className="flex justify-end gap-1.5">
                              <Button size="sm" variant="ghost" onClick={() => setModal({ karyawan: k })} aria-label={`Ubah ${k.nama}`}>
                                <Pencil className="size-3.5" aria-hidden="true" /> Ubah
                              </Button>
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
