import { useState } from 'react';
import { ClipboardCheck, Eye } from 'lucide-react';
import { usePaged } from '../../hooks/usePaged';
import { api } from '../../services/api';
import { angka, tanggal } from '../../lib/format';
import { monthKey, todayISO } from '../../lib/date';
import { cx } from '../../lib/cx';
import { AsyncContent, Button, Card, EmptyState, isRangeInvalid, labelRentang, PeriodFilter, rangeOfPeriode, TableWrap, TablePager } from '../../components/ui';
import { DetailQcModal } from './DetailQcModal';

function Jumlah({ value, tone }) {
  if (!value) return <span className="text-slate-300">–</span>;
  const cls = { lolos: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20', perbaikan: 'bg-amber-50 text-amber-800 ring-amber-600/20', ditolak: 'bg-red-50 text-red-700 ring-red-600/20' }[tone];
  return <span className={cx('inline-flex min-w-8 justify-center rounded-md px-1.5 py-0.5 text-xs font-semibold tabular-nums ring-1 ring-inset', cls)}>{angka(value)}</span>;
}

function Ringkasan({ totals, total }) {
  const items = [
    { label: 'Pemeriksaan', value: total, cls: 'text-slate-900' },
    { label: 'Lolos', value: totals.lolos, cls: 'text-emerald-700' },
    { label: 'Perbaikan', value: totals.perbaikan, cls: 'text-amber-700' },
    { label: 'Ditolak', value: totals.ditolak, cls: 'text-red-700' },
  ];
  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden border-b border-slate-100 bg-slate-100 sm:grid-cols-4">
      {items.map((it) => (
        <div key={it.label} className="bg-white px-5 py-3">
          <p className="text-xs text-slate-500">{it.label}</p>
          <p className={cx('text-lg font-bold tabular-nums', it.cls)}>
            {angka(it.value)}
            {it.label !== 'Pemeriksaan' && <span className="ml-1 text-xs font-normal text-slate-400">pcs</span>}
          </p>
        </div>
      ))}
    </div>
  );
}

export function RiwayatQc() {
  const today = todayISO();
  const [periode, setPeriode] = useState('bulan');
  const [custom, setCustom] = useState({ dari: `${monthKey(today)}-01`, sampai: today });
  const [detail, setDetail] = useState(null);
  const range = rangeOfPeriode(periode, custom);
  const rangeInvalid = isRangeInvalid(periode, range);
  const query = rangeInvalid ? { dari: '', sampai: '' } : range;

  const paged = usePaged((p) => api.qc.riwayat({ ...query, ...p }), { limit: 10, deps: [query.dari, query.sampai] });

  const pilihPeriode = (value) => {
    setPeriode(value);
    paged.setPage(1);
  };
  const ubahTanggal = (next) => {
    setCustom(next);
    paged.setPage(1);
  };

  return (
    <Card>
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">Riwayat pemeriksaan QC</h2>
          <p className="text-xs text-slate-500">{labelRentang(range)}</p>
        </div>
        <PeriodFilter value={periode} onChange={pilihPeriode} custom={custom} onCustomChange={ubahTanggal} />
      </div>
      {rangeInvalid && <p className="border-b border-slate-100 bg-red-50 px-5 py-2 text-xs text-red-700">Tanggal awal tidak boleh setelah tanggal akhir.</p>}

      <AsyncContent resource={paged}>
        {(data) => (
          <>
            <Ringkasan totals={data.totals} total={data.total} />
            {data.total === 0 ? (
              <EmptyState icon={ClipboardCheck} title="Belum ada pemeriksaan pada periode ini" description="Coba pilih periode lain." />
            ) : (
              <>
                <div className={cx('transition-opacity', paged.loading && 'opacity-60')}>
                  <TableWrap>
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Tanggal</th>
                          <th>Batch &amp; patung</th>
                          <th>Perajin</th>
                          <th className="text-center">Lolos</th>
                          <th className="text-center">Perbaikan</th>
                          <th className="text-center">Ditolak</th>
                          <th>Catatan / alasan</th>
                          <th>Pemeriksa</th>
                          <th className="w-0">
                            <span className="sr-only">Aksi</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.rows.map((l) => (
                          <tr key={l.id} className="transition-colors hover:bg-slate-50/80">
                            <td className="whitespace-nowrap text-slate-700">{tanggal(l.tanggal)}</td>
                            <td>
                              <p className="font-medium text-slate-900">
                                {l.nama} <span className="font-normal text-slate-500">{l.ukuran}</span>
                              </p>
                              <p className="max-w-[14rem] truncate font-mono text-[11px] text-slate-500" title={l.batchNo}>
                                {l.batchNo}
                              </p>
                            </td>
                            <td className="whitespace-nowrap text-slate-600">{l.perajin}</td>
                            <td className="text-center">
                              <Jumlah value={l.lolos} tone="lolos" />
                            </td>
                            <td className="text-center">
                              <Jumlah value={l.perbaikan} tone="perbaikan" />
                            </td>
                            <td className="text-center">
                              <Jumlah value={l.ditolak} tone="ditolak" />
                            </td>
                            <td className="max-w-[16rem]">
                              <p className={cx('truncate', l.catatan ? 'text-slate-700' : 'text-slate-300')} title={l.catatan ?? ''}>
                                {l.catatan || '–'}
                              </p>
                            </td>
                            <td className="whitespace-nowrap text-slate-500">{l.oleh}</td>
                            <td className="whitespace-nowrap">
                              <Button size="sm" variant="secondary" onClick={() => setDetail(l)}>
                                <Eye className="size-3.5" aria-hidden="true" /> Lihat detail
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                </div>
                <TablePager pager={{ ...data, setPage: paged.setPage, setLimit: paged.setLimit }} disabled={paged.loading} />
              </>
            )}
          </>
        )}
      </AsyncContent>
      {detail && <DetailQcModal inspeksi={detail} onClose={() => setDetail(null)} />}
    </Card>
  );
}
