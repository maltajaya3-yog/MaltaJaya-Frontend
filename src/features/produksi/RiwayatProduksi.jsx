import { useState } from 'react';
import { History } from 'lucide-react';
import { usePaged } from '../../hooks/usePaged';
import { api } from '../../services/api';
import { angka, waktu } from '../../lib/format';
import { monthKey, todayISO } from '../../lib/date';
import { cx } from '../../lib/cx';
import { AsyncContent, Card, EmptyState, isRangeInvalid, labelRentang, PeriodFilter, rangeOfPeriode, Select, TablePager, TableWrap } from '../../components/ui';

// Jenis kejadian per kelompok. Nilai filter: '' (semua), 'batch', 'batch:qc_diperiksa', 'pengajuan', dst.
const KELOMPOK = [
  {
    value: 'batch',
    label: 'Batch',
    jenis: [
      ['batch_dicatat', 'Batch dicatat'],
      ['qc_diperiksa', 'Diperiksa QC'],
      ['perbaikan_dikirim', 'Dikirim perbaikan'],
      ['perbaikan_selesai', 'Perbaikan selesai'],
    ],
  },
  {
    value: 'pengajuan',
    label: 'Pengajuan',
    jenis: [
      ['kebutuhan_diajukan', 'Kebutuhan diajukan'],
      ['kebutuhan_dibatalkan', 'Kebutuhan dibatalkan'],
    ],
  },
];
const LABEL_JENIS = Object.fromEntries(KELOMPOK.flatMap((k) => k.jenis));
const WARNA_JENIS = {
  batch_dicatat: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  qc_diperiksa: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  perbaikan_dikirim: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  perbaikan_selesai: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  kebutuhan_diajukan: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  kebutuhan_dibatalkan: 'bg-red-50 text-red-700 ring-red-600/20',
};

function Kejadian({ jenis }) {
  return (
    <span className={cx('inline-flex whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset', WARNA_JENIS[jenis])}>
      {LABEL_JENIS[jenis] ?? jenis}
    </span>
  );
}

function Jumlah({ a }) {
  // Baris "Dikirim perbaikan": yang ditonjolkan unit yang dikirim perbaikan, bukan total diperiksa.
  if (a.jenis === 'perbaikan_dikirim')
    return (
      <>
        <span className="font-medium text-amber-700">{angka(a.perbaikan)}</span>
        <span className="block text-xs text-slate-500">dari {angka(a.qty)} diperiksa</span>
      </>
    );
  if (a.jenis !== 'qc_diperiksa') return <span className="font-medium">{angka(a.qty)}</span>;
  const bagian = [
    [a.lolos, 'lolos', 'text-emerald-700'],
    [a.perbaikan, 'perbaikan', 'text-amber-700'],
    [a.ditolak, 'ditolak', 'text-red-700'],
  ].filter(([n]) => n > 0);
  return (
    <>
      <span className="font-medium">{angka(a.qty)}</span>
      <span className="block text-xs">
        {bagian.map(([n, label, cls], i) => (
          <span key={label} className={cls}>
            {i > 0 && <span className="text-slate-400"> · </span>}
            {angka(n)} {label}
          </span>
        ))}
      </span>
    </>
  );
}

export function RiwayatProduksi() {
  const today = todayISO();
  const [filter, setFilter] = useState('');
  const [periode, setPeriode] = useState('bulan');
  const [custom, setCustom] = useState({ dari: `${monthKey(today)}-01`, sampai: today });
  const range = rangeOfPeriode(periode, custom);
  const rangeInvalid = isRangeInvalid(periode, range);
  const query = rangeInvalid ? { dari: '', sampai: '' } : range;
  const [kelompok, jenis = ''] = filter.split(':');

  const paged = usePaged((p) => api.produksi.aktivitas({ kelompok, jenis, ...query, ...p }), {
    limit: 10,
    deps: [filter, query.dari, query.sampai],
  });

  const pilihFilter = (value) => {
    setFilter(value);
    paged.setPage(1);
  };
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
          <h2 className="text-sm font-semibold text-slate-800">Riwayat aktivitas produksi</h2>
          <p className="text-xs text-slate-500">
            {labelRentang(range)}
            {paged.data && (jenis === 'perbaikan_dikirim' || jenis === 'perbaikan_selesai') && (
              <>
                {' · '}
                <span className="font-medium text-amber-700">
                  {jenis === 'perbaikan_dikirim'
                    ? `${angka(paged.data.total)} pemeriksaan · ${angka(paged.data.totalPerbaikan)} unit dikirim perbaikan`
                    : `${angka(paged.data.total)} kejadian · ${angka(paged.data.totalDiperbaiki)} unit selesai diperbaiki`}
                </span>
              </>
            )}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select aria-label="Filter aktivitas" value={filter} onChange={(e) => pilihFilter(e.target.value)} className="h-8 w-52 py-1">
            <option value="">Semua aktivitas</option>
            {KELOMPOK.map((k) => (
              <optgroup key={k.value} label={k.label}>
                <option value={k.value}>Semua {k.label.toLowerCase()}</option>
                {k.jenis.map(([value, label]) => (
                  <option key={value} value={`${k.value}:${value}`}>
                    {label}
                  </option>
                ))}
              </optgroup>
            ))}
          </Select>
          <PeriodFilter value={periode} onChange={pilihPeriode} custom={custom} onCustomChange={ubahTanggal} />
        </div>
      </div>
      {rangeInvalid && <p className="border-b border-slate-100 bg-red-50 px-5 py-2 text-xs text-red-700">Tanggal awal tidak boleh setelah tanggal akhir.</p>}

      <AsyncContent resource={paged}>
        {(data) =>
          data.total === 0 ? (
            <EmptyState icon={History} title="Belum ada aktivitas pada periode ini" description="Coba pilih periode atau filter lain." />
          ) : (
            <>
              <div className={cx('transition-opacity', paged.loading && 'opacity-60')}>
                <TableWrap>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Waktu</th>
                        <th>Kejadian</th>
                        <th>No.</th>
                        <th>Patung</th>
                        <th className="num">Jumlah</th>
                        <th>Perajin</th>
                        <th>Keterangan</th>
                        <th>Oleh</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows
                        // Filter "Dikirim perbaikan" memakai baris pemeriksaan QC yang punya unit perbaikan:
                        // tampilkan sebagai kejadian perbaikan, bukan "Diperiksa QC".
                        .map((a) => (jenis === 'perbaikan_dikirim' && a.jenis === 'qc_diperiksa' ? { ...a, jenis: 'perbaikan_dikirim' } : a))
                        .map((a) => (
                        <tr key={a.id}>
                          <td className="whitespace-nowrap text-slate-700">{waktu(a.waktu)}</td>
                          <td>
                            <Kejadian jenis={a.jenis} />
                          </td>
                          <td className="font-mono text-xs">
                            <span className="block max-w-[12rem] truncate" title={a.no}>
                              {a.no}
                            </span>
                            {a.kebutuhanNo && <span className="block text-slate-500">untuk {a.kebutuhanNo}</span>}
                          </td>
                          <td>
                            <span className="font-mono text-xs text-slate-500">{a.kode}</span> {a.nama} <span className="text-slate-500">{a.ukuran}</span>
                          </td>
                          <td className="num">
                            <Jumlah a={a} />
                          </td>
                          <td className="whitespace-nowrap text-slate-600">{a.kelompok === 'batch' ? a.perajin || '–' : '–'}</td>
                          <td className="max-w-[16rem]">
                            <p className={cx('truncate', a.catatan ? 'text-slate-700' : 'text-slate-300')} title={a.catatan ?? ''}>
                              {a.catatan || '–'}
                            </p>
                          </td>
                          <td className="whitespace-nowrap text-slate-500">{a.oleh}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              </div>
              <TablePager pager={{ ...data, setPage: paged.setPage, setLimit: paged.setLimit }} disabled={paged.loading} />
            </>
          )
        }
      </AsyncContent>
    </Card>
  );
}
