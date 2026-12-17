import { useState } from 'react';
import { Archive, RotateCcw, Search, Trash2 } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { useDebounced } from '../hooks/useDebounced';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { JENIS_ARSIP } from '../services/modules/arsip';
import { angka, tanggal } from '../lib/format';
import { toISO } from '../lib/date';
import { cx } from '../lib/cx';
import { isIntInRange } from '../lib/validate';
import { AsyncContent, Badge, Button, Card, EmptyState, Field, Input, invalidProps, PageHeader, Pagination, Select, TableWrap } from '../components/ui';

const jamFmt = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' });
const tglJam = (iso) => {
  const d = new Date(iso);
  return { tgl: tanggal(toISO(d)), jam: jamFmt.format(d) };
};
const sisaHari = (iso) => Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000));

/** Pengaturan masa simpan arsip (hari) sebelum dihapus permanen otomatis. */
function MasaSimpan({ onSaved }) {
  const toast = useToast();
  const resource = useResource(api.arsip.pengaturan, []);
  const [nilai, setNilai] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const tersimpan = resource.data?.masaSimpan;
  const maksimal = resource.data?.maksimal ?? 3650;
  const tampil = nilai ?? (tersimpan == null ? '' : String(tersimpan));

  async function simpan(e) {
    e.preventDefault();
    if (saving) return;
    if (!isIntInRange(tampil, 0, maksimal)) {
      setError(`Isi 0 sampai ${angka(maksimal)} hari.`);
      return;
    }
    setSaving(true);
    try {
      await toast.promise(api.arsip.simpanPengaturan(Number(tampil)), { loading: 'Menyimpan…', success: 'Masa simpan arsip disimpan.' });
      setNilai(null);
      resource.reload();
      onSaved();
    } catch {
      // pesan sudah tampil di toast
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card title="Hapus permanen otomatis" bodyClassName="px-5 pb-5">
      <form onSubmit={simpan} noValidate className="flex flex-wrap items-end gap-3">
        <Field
          label="Masa simpan arsip (hari)"
          htmlFor="arsip-hari"
          error={error}
          hint="Data arsip dihapus permanen setelah sekian hari. Isi 0 agar tidak pernah dihapus otomatis."
          className="w-full max-w-sm"
        >
          <Input
            id="arsip-hari"
            type="number"
            inputMode="numeric"
            min={0}
            max={maksimal}
            value={tampil}
            disabled={resource.loading && tersimpan == null}
            onChange={(e) => {
              setNilai(e.target.value);
              setError('');
            }}
            {...invalidProps('arsip-hari', error)}
          />
        </Field>
        <Button type="submit" loading={saving} disabled={nilai == null || tampil === String(tersimpan)}>
          Simpan
        </Button>
      </form>
      <p className="mt-3 text-xs text-slate-500">
        Data yang punya riwayat transaksi (mis. pelanggan dengan nota, karyawan dengan absensi atau slip gaji) tidak pernah dihapus permanen agar laporan lama tetap utuh.
      </p>
    </Card>
  );
}

export default function Arsip() {
  const toast = useToast();
  const confirm = useConfirm();
  const [jenis, setJenis] = useState('');
  const [q, setQ] = useState('');
  const query = useDebounced(q.trim(), 300);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(25);
  const [busy, setBusy] = useState(null);
  const resource = useResource(() => api.arsip.list({ jenis, q: query, page, limit }), [jenis, query, page, limit]);

  async function pulihkan(row) {
    setBusy(row.id);
    try {
      await toast.promise(api.arsip.pulihkan(row.jenis, row.id), { loading: 'Memulihkan…', success: `${row.nama} dipulihkan.` });
      resource.reload();
    } catch {
      // pesan sudah tampil di toast
    } finally {
      setBusy(null);
    }
  }

  async function hapus(row) {
    const ok = await confirm({
      tone: 'danger',
      title: 'Hapus permanen?',
      message: `${JENIS_ARSIP[row.jenis]} "${row.nama}" akan dihapus permanen dan tidak bisa dipulihkan lagi.`,
      confirmLabel: 'Hapus permanen',
    });
    if (!ok) return;
    setBusy(row.id);
    try {
      await toast.promise(api.arsip.hapusPermanen(row.jenis, row.id), { loading: 'Menghapus permanen…', success: `${row.nama} dihapus permanen.` });
      resource.reload();
    } catch {
      // pesan sudah tampil di toast
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <PageHeader title="Arsip" description="Pelanggan, batch produksi, draf payroll, dan karyawan yang diarsipkan. Pulihkan atau hapus permanen dari sini." />
      <div className="space-y-4">
        <MasaSimpan onSaved={resource.reload} />
        <Card
          title={
            <span className="flex items-center gap-2">
              <Archive className="size-4 text-slate-500" aria-hidden="true" /> Data diarsipkan
              {resource.data && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">{angka(resource.data.total)}</span>
              )}
            </span>
          }
          actions={
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <Select
                aria-label="Jenis arsip"
                className="h-8 w-auto"
                value={jenis}
                onChange={(e) => {
                  setJenis(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">Semua jenis</option>
                {Object.entries(JENIS_ARSIP).map(([k, label]) => (
                  <option key={k} value={k}>{label}</option>
                ))}
              </Select>
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                <Input
                  aria-label="Cari arsip"
                  placeholder="Cari nama atau kode"
                  value={q}
                  maxLength={60}
                  className="h-8 pl-9"
                  onChange={(e) => {
                    setQ(e.target.value);
                    setPage(1);
                  }}
                />
              </div>
            </div>
          }
        >
          <AsyncContent resource={resource}>
            {(data) =>
              data.rows.length === 0 ? (
                <EmptyState
                  icon={Archive}
                  title={query || jenis ? 'Tidak ada arsip yang cocok' : 'Arsip kosong'}
                  description="Data yang diarsipkan dari menu Piutang, Produksi, dan Payroll akan muncul di sini."
                />
              ) : (
                <>
                  <div className={cx('transition-opacity', resource.loading && 'pointer-events-none opacity-50')} aria-busy={resource.loading}>
                    <TableWrap>
                      <table className="tbl">
                        <thead>
                          <tr>
                            <th>Diarsipkan</th>
                            <th>Jenis</th>
                            <th>Data</th>
                            <th>Alasan</th>
                            <th>Hapus permanen</th>
                            <th className="w-0">
                              <span className="sr-only">Aksi</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.rows.map((r) => {
                            const { tgl, jam } = tglJam(r.diarsipkan);
                            return (
                              <tr key={`${r.jenis}-${r.id}`}>
                                <td className="whitespace-nowrap">
                                  <p className="font-medium text-slate-800">{tgl}</p>
                                  <p className="text-xs text-slate-500 tabular-nums">
                                    {jam}
                                    {r.oleh ? ` · ${r.oleh}` : ''}
                                  </p>
                                </td>
                                <td className="whitespace-nowrap">
                                  <Badge>{JENIS_ARSIP[r.jenis]}</Badge>
                                </td>
                                <td>
                                  <p className="max-w-[18rem] truncate font-medium text-slate-900" title={r.nama}>{r.nama}</p>
                                  <p className="font-mono text-xs text-slate-500">{r.kode}</p>
                                </td>
                                <td className="max-w-[16rem]">
                                  <p className="line-clamp-2 text-slate-600" title={r.alasan}>{r.alasan || '–'}</p>
                                </td>
                                <td className="whitespace-nowrap text-sm">
                                  {r.punyaRiwayat ? (
                                    <span className="text-slate-500">Disimpan (punya riwayat)</span>
                                  ) : r.hapusPada ? (
                                    <span className="text-slate-700">
                                      {tanggal(toISO(new Date(r.hapusPada)))}
                                      <span className="block text-xs text-slate-500">{sisaHari(r.hapusPada) === 0 ? 'hari ini' : `${sisaHari(r.hapusPada)} hari lagi`}</span>
                                    </span>
                                  ) : (
                                    <span className="text-slate-500">Tidak otomatis</span>
                                  )}
                                </td>
                                <td>
                                  <div className="flex justify-end gap-1.5">
                                    <Button size="sm" variant="secondary" onClick={() => pulihkan(r)} loading={busy === r.id} disabled={Boolean(busy)}>
                                      <RotateCcw className="size-3.5" aria-hidden="true" /> Pulihkan
                                    </Button>
                                    {!r.punyaRiwayat && (
                                      <Button size="sm" variant="dangerGhost" onClick={() => hapus(r)} disabled={Boolean(busy)} aria-label={`Hapus permanen ${r.nama}`} title="Hapus permanen">
                                        <Trash2 className="size-3.5" aria-hidden="true" />
                                      </Button>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </TableWrap>
                  </div>
                  <div className="border-t border-slate-100 px-5 py-3">
                    <Pagination
                      page={page}
                      totalPages={Math.max(1, Math.ceil(data.total / limit))}
                      total={data.total}
                      limit={limit}
                      disabled={resource.loading}
                      limitOptions={[10, 25, 50]}
                      onPageChange={setPage}
                      onLimitChange={(n) => {
                        setLimit(n);
                        setPage(1);
                      }}
                    />
                  </div>
                </>
              )
            }
          </AsyncContent>
        </Card>
      </div>
    </>
  );
}
