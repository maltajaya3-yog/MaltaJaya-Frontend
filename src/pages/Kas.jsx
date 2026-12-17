import { useState } from 'react';
import { ArrowDownLeft, ArrowUpRight, ExternalLink, Info, Lock, Pencil, Plus, Trash2, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useResource } from '../hooks/useResource';
import { useLocalPage } from '../hooks/usePaged';
import { api } from '../services/api';
import { monthKey, todayISO } from '../lib/date';
import { rupiah, tanggal } from '../lib/format';
import { cx } from '../lib/cx';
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
  isRangeInvalid,
  labelRentang,
  Modal,
  PageHeader,
  PeriodFilter,
  rangeOfPeriode,
  Select,
  StatCard,
  TablePager,
  TableWrap,
} from '../components/ui';

// Kategori bawaan dipakai sebagai cadangan selama daftar kategori dari server belum termuat.
const KATEGORI_BAWAAN = {
  keluar: [{ kode: 'paket_cod', label: 'Paket COD' }, { kode: 'operasional', label: 'Operasional' }, { kode: 'lainnya', label: 'Pengeluaran lain' }],
  masuk: [{ kode: 'lainnya', label: 'Pemasukan lain' }],
};

/** Pilih kategori + tambah kategori baru (dan hapus kategori buatan yang belum dipakai). */
function KategoriField({ jenis, value, onChange, daftar, onReload }) {
  const toast = useToast();
  const [menambah, setMenambah] = useState(false);
  const [nama, setNama] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const pilihan = daftar[jenis];
  const terpilih = pilihan.find((k) => k.kode === value);

  async function simpan() {
    if (busy) return;
    const label = cleanText(nama, 60);
    if (label.length < 2) {
      setError('Nama kategori minimal 2 huruf.');
      return;
    }
    setBusy(true);
    try {
      const baru = await toast.promise(api.kas.tambahKategori(jenis, label), { loading: 'Menambah kategori…', success: `Kategori "${label}" ditambahkan.` });
      await onReload();
      onChange(baru.code);
      setMenambah(false);
      setNama('');
      setError('');
    } catch (err) {
      if (err.status === 409) setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function hapus() {
    if (busy || !terpilih?.buatan) return;
    setBusy(true);
    try {
      await toast.promise(api.kas.hapusKategori(terpilih.kode), { loading: 'Menghapus kategori…', success: `Kategori "${terpilih.label}" dihapus.` });
      await onReload();
      onChange(pilihan.find((k) => k.kode !== terpilih.kode)?.kode ?? 'lainnya');
    } catch {
      // pesan sudah tampil di toast
    } finally {
      setBusy(false);
    }
  }

  return (
    <Field label="Kategori" htmlFor="k-kategori" error={menambah ? error : undefined}>
      <div className="flex gap-2">
        <Select id="k-kategori" className="min-w-0 flex-1" value={value} onChange={(e) => onChange(e.target.value)}>
          {pilihan.map((k) => (
            <option key={k.kode} value={k.kode}>{k.label}</option>
          ))}
        </Select>
        {terpilih?.buatan && !terpilih.dipakai && !menambah && (
          <Button type="button" variant="secondary" onClick={hapus} disabled={busy} aria-label={`Hapus kategori ${terpilih.label}`} title="Hapus kategori ini">
            <Trash2 className="size-4" aria-hidden="true" />
          </Button>
        )}
        {!menambah && (
          <Button type="button" variant="secondary" onClick={() => setMenambah(true)} title="Tambah kategori baru">
            <Plus className="size-4" aria-hidden="true" /> Tambah
          </Button>
        )}
      </div>
      {menambah && (
        <div className="mt-2 flex gap-2">
          <Input
            id="k-kategori-baru"
            className="min-w-0 flex-1"
            autoFocus
            maxLength={60}
            placeholder="Mis. Bahan baku"
            value={nama}
            onChange={(e) => setNama(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                simpan();
              }
              if (e.key === 'Escape') {
                e.stopPropagation();
                setMenambah(false);
              }
            }}
          />
          <Button type="button" onClick={simpan} loading={busy}>Simpan</Button>
          <Button type="button" variant="secondary" onClick={() => { setMenambah(false); setNama(''); setError(''); }} disabled={busy}>Batal</Button>
        </div>
      )}
    </Field>
  );
}

/** Tambah transaksi manual, atau ubah transaksi manual bila `entry` diberikan. */
function KasModal({ entry, onClose, onSaved }) {
  const toast = useToast();
  const today = todayISO();
  const editing = Boolean(entry);
  const [requestId] = useState(() => crypto.randomUUID());
  const kategoriRes = useResource(api.kas.kategori, []);
  const daftar = kategoriRes.data ?? KATEGORI_BAWAAN;
  const [form, setForm] = useState(() =>
    editing
      ? { tanggal: entry.tanggal, jenis: entry.jenis, kategori: entry.kodeKategori, uraian: entry.uraian, jumlah: String(entry.jumlah) }
      : { tanggal: today, jenis: 'keluar', kategori: KATEGORI_BAWAAN.keluar[0].kode, uraian: '', jumlah: '' },
  );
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
      const payload = { ...form, jumlah: Number(form.jumlah) };
      await toast.promise(editing ? api.kas.update(entry.id, payload) : api.kas.create({ ...payload, requestId }), {
        loading: 'Menyimpan transaksi…',
        success: editing ? 'Transaksi kas diperbarui.' : 'Transaksi kas dicatat.',
      });
      onSaved(form.tanggal);
    } catch {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      title={editing ? 'Ubah transaksi kas' : 'Tambah transaksi kas'}
      description="Untuk transaksi seperti paket COD, bahan baku, dan biaya operasional."
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="kas-form" loading={saving}>
            {editing ? 'Simpan perubahan' : 'Simpan'}
          </Button>
        </>
      }
    >
      <form id="kas-form" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Jenis" htmlFor="k-jenis">
          <Select id="k-jenis" value={form.jenis} onChange={(e) => setForm({ ...form, jenis: e.target.value, kategori: daftar[e.target.value][0].kode })}>
            <option value="keluar">Pengeluaran</option>
            <option value="masuk">Pemasukan</option>
          </Select>
        </Field>
        <KategoriField
          jenis={form.jenis}
          value={form.kategori}
          onChange={(kategori) => setForm((f) => ({ ...f, kategori }))}
          daftar={daftar}
          onReload={kategoriRes.reload}
        />
        {form.jenis === 'masuk' && (
          <p className="flex gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5 text-sm text-amber-900 sm:col-span-2">
            <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span>
              Pembayaran piutang toko jangan dicatat di sini, karena sisa piutangnya tidak akan berkurang. Catat lewat{' '}
              <Link to="/piutang" onClick={onClose} className="font-semibold underline underline-offset-2">
                menu Piutang
              </Link>{' '}
              → tombol <b>Bayar</b>. Kas akan terisi otomatis.
            </span>
          </p>
        )}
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
          <Button variant="secondary" data-cancel onClick={onClose} disabled={saving}>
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
      <p className="mt-2 text-xs text-slate-500">Saldo setelah tanggal ini akan dihitung ulang.</p>
    </Modal>
  );
}

function JenisIcon({ jenis }) {
  const masuk = jenis === 'masuk';
  const Icon = masuk ? ArrowDownLeft : ArrowUpRight;
  return (
    <span className={cx('flex size-8 shrink-0 items-center justify-center rounded-full', masuk ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600')}>
      <Icon className="size-4" aria-hidden="true" />
    </span>
  );
}

function TransaksiTable({ rows, canEdit, onEdit, onDelete, resetKey }) {
  const pager = useLocalPage(rows, { limit: 10, resetKey });
  return (
    <>
      <TableWrap>
        <table className="tbl">
          <thead>
            <tr>
              <th>Tanggal</th>
              <th>Uraian</th>
              <th className="num">Masuk</th>
              <th className="num">Keluar</th>
              <th className="num">Saldo</th>
              {canEdit && (
                <th className="w-0">
                  <span className="sr-only">Aksi</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {pager.rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap text-slate-700">{tanggal(r.tanggal)}</td>
                <td>
                  <div className="flex items-center gap-3">
                    <JenisIcon jenis={r.jenis} />
                    <div className="min-w-0">
                      <p className="font-medium text-slate-900">{r.uraian}</p>
                      <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                        {r.kategori}
                        <Badge tone={r.otomatis ? 'info' : 'neutral'}>{r.otomatis ? 'Otomatis' : 'Manual'}</Badge>
                      </p>
                    </div>
                  </div>
                </td>
                <td className="num font-medium text-emerald-700">{r.jenis === 'masuk' ? rupiah(r.jumlah) : <span className="text-slate-300">–</span>}</td>
                <td className="num font-medium text-red-700">{r.jenis === 'keluar' ? rupiah(r.jumlah) : <span className="text-slate-300">–</span>}</td>
                <td className="num font-semibold text-slate-900">{rupiah(r.saldo)}</td>
                {canEdit && (
                  <td>
                    {r.otomatis ? (
                      r.sumber?.to ? (
                        <Link
                          to={r.sumber.to}
                          title={`${r.sumber.hint}. Untuk mengoreksi, ubah dari sana.`}
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium whitespace-nowrap text-brand-700 hover:bg-brand-50"
                        >
                          {r.sumber.label} <ExternalLink className="size-3" aria-hidden="true" />
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-400" title={r.sumber?.hint}>
                          <Lock className="inline size-3" aria-hidden="true" />
                        </span>
                      )
                    ) : (
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="sm" onClick={() => onEdit(r)} aria-label={`Ubah transaksi ${r.uraian}`} title="Ubah">
                          <Pencil className="size-3.5" aria-hidden="true" />
                        </Button>
                        <Button variant="dangerGhost" size="sm" onClick={() => onDelete(r)} aria-label={`Hapus transaksi ${r.uraian}`} title="Hapus">
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
      {canEdit && rows.some((r) => r.otomatis) && (
        <p className="border-t border-slate-100 px-5 py-2.5 text-xs text-slate-500">
          Transaksi <Badge tone="info">Otomatis</Badge> dibuat oleh menu lain (nota tunai, pembayaran piutang, payroll), jadi tidak bisa diubah di sini. Klik tautannya untuk
          membuka sumbernya.
        </p>
      )}
      <TablePager pager={pager} />
    </>
  );
}

function PengeluaranPerKategori({ rows, total }) {
  const perKategori = Object.entries(
    rows.filter((r) => r.jenis === 'keluar').reduce((acc, r) => ({ ...acc, [r.kategori]: (acc[r.kategori] ?? 0) + r.jumlah }), {}),
  ).sort((a, b) => b[1] - a[1]);
  return (
    <Card title="Pengeluaran per kategori" bodyClassName="p-5">
      {perKategori.length === 0 ? (
        <p className="text-sm text-slate-500">Belum ada pengeluaran.</p>
      ) : (
        <ul className="space-y-3.5">
          {perKategori.map(([k, v]) => (
            <li key={k}>
              <div className="flex justify-between gap-2 text-sm">
                <span className="text-slate-700">{k}</span>
                <span className="font-medium tabular-nums">{rupiah(v)}</span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-slate-100">
                <div className="h-1.5 rounded-full bg-red-400" style={{ width: `${Math.max(2, (v / total) * 100)}%` }} />
              </div>
              <p className="mt-0.5 text-right text-[11px] text-slate-400 tabular-nums">{Math.round((v / total) * 100)}%</p>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

export default function Kas() {
  const { can } = useAuth();
  const canEdit = can('keuangan.edit');
  const today = todayISO();
  const [periode, setPeriode] = useState('bulan');
  const [custom, setCustom] = useState({ dari: `${monthKey(today)}-01`, sampai: today });
  const [modal, setModal] = useState(null); // { type: 'add' | 'edit' | 'delete', entry? }
  const range = rangeOfPeriode(periode, custom);
  const rangeInvalid = isRangeInvalid(periode, range);
  const query = rangeInvalid ? { dari: '', sampai: '' } : range;
  const resource = useResource(() => api.kas.list(query), [query.dari, query.sampai]);
  const report = resource.loading || resource.error ? { ...resource, data: null } : resource;

  const afterSave = (tgl) => {
    setModal(null);
    // Transaksi di luar periode yang dipilih: pindah ke rentang yang memuatnya supaya langsung terlihat.
    if (tgl && ((query.dari && tgl < query.dari) || (query.sampai && tgl > query.sampai))) {
      setPeriode('rentang');
      setCustom({ dari: tgl, sampai: today });
    } else {
      resource.reload();
    }
  };

  return (
    <>
      <PageHeader
        title="Kas"
        description="Penjualan tunai dan pembayaran piutang tercatat otomatis. Pengeluaran seperti paket COD dicatat manual."
        actions={
          canEdit && (
            <Button onClick={() => setModal({ type: 'add' })}>
              <Plus className="size-4" aria-hidden="true" /> Tambah transaksi
            </Button>
          )
        }
      />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <PeriodFilter
          value={periode}
          onChange={setPeriode}
          custom={custom}
          onCustomChange={setCustom}
          options={['bulan', 'bulanLalu', '3bulan', 'semua', 'rentang']}
        />
        <p className="text-sm text-slate-500">
          Periode: <span className="font-medium text-slate-700">{labelRentang(query)}</span>
        </p>
      </div>
      {rangeInvalid && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">Tanggal awal tidak boleh setelah tanggal akhir.</p>}

      <AsyncContent resource={report}>
        {(d) => (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <StatCard label="Saldo awal" value={rupiah(d.saldoAwal)} note={query.dari ? `Sebelum ${tanggal(query.dari)}` : 'Awal pencatatan'} icon={Wallet} />
              <StatCard label="Pemasukan" value={rupiah(d.masuk)} tone="success" icon={ArrowDownLeft} note={`${d.rows.filter((r) => r.jenis === 'masuk').length} transaksi`} />
              <StatCard label="Pengeluaran" value={rupiah(d.keluar)} tone="danger" icon={ArrowUpRight} note={`${d.rows.filter((r) => r.jenis === 'keluar').length} transaksi`} />
              <StatCard label="Saldo akhir" value={rupiah(d.saldoAkhir)} note={`Selisih ${d.masuk - d.keluar >= 0 ? '+' : ''}${rupiah(d.masuk - d.keluar)}`} icon={Wallet} />
            </div>

            <div className="grid gap-4 lg:grid-cols-[1fr_18rem]">
              <Card title={`Transaksi · ${labelRentang(query)}`}>
                {d.rows.length === 0 ? (
                  <EmptyState icon={Wallet} title="Belum ada transaksi pada periode ini" description="Coba pilih periode lain." />
                ) : (
                  <TransaksiTable
                    rows={d.rows}
                    canEdit={canEdit}
                    resetKey={`${query.dari}|${query.sampai}`}
                    onEdit={(entry) => setModal({ type: 'edit', entry })}
                    onDelete={(entry) => setModal({ type: 'delete', entry })}
                  />
                )}
              </Card>
              <PengeluaranPerKategori rows={d.rows} total={d.keluar} />
            </div>
          </div>
        )}
      </AsyncContent>

      {(modal?.type === 'add' || modal?.type === 'edit') && <KasModal entry={modal.entry} onClose={() => setModal(null)} onSaved={afterSave} />}
      {modal?.type === 'delete' && <DeleteModal entry={modal.entry} onClose={() => setModal(null)} onDeleted={() => afterSave(null)} />}
    </>
  );
}
