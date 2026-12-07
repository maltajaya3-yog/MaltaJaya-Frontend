import { useMemo, useState } from 'react';
import { ArrowRight, History, X } from 'lucide-react';
import { useResource } from '../../hooks/useResource';
import { api } from '../../services/api';
import { angka, tanggal } from '../../lib/format';
import { todayISO } from '../../lib/date';
import { KODE_PATTERN } from '../../lib/validate';
import { cx } from '../../lib/cx';
import { initials } from '../../lib/initials';
import { AsyncContent, Card, EmptyState, Input, Pagination, Select, TableWrap } from '../../components/ui';
import { FILTER_JENIS, TIPE_MUTASI } from './mutasiLabels';

const jamFmt = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' });
const DEFAULT_LIMIT = 20;

export function JenisBadge({ tipe }) {
  const meta = TIPE_MUTASI[tipe] ?? { label: tipe, icon: History, cls: 'bg-slate-100 text-slate-700 ring-slate-200' };
  const Icon = meta.icon;
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset', meta.cls)}>
      <Icon className="size-3" aria-hidden="true" />
      {meta.label}
    </span>
  );
}

function MutasiRow({ m }) {
  const naik = m.qty > 0;
  return (
    <tr className="transition-colors hover:bg-slate-50/80">
      <td className="whitespace-nowrap">
        <p className="font-medium text-slate-800">{tanggal(m.tanggal)}</p>
        <p className="text-xs text-slate-500 tabular-nums">{jamFmt.format(new Date(m.waktu))}</p>
      </td>
      <td>
        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">{m.kode}</span>
        <p className="mt-0.5 max-w-[14rem] truncate text-slate-800" title={m.nama}>
          {m.nama}
        </p>
      </td>
      <td>
        <JenisBadge tipe={m.tipe} />
      </td>
      <td className={cx('num text-base font-semibold tabular-nums', naik ? 'text-emerald-600' : 'text-red-600')}>
        {naik ? '+' : '−'}
        {angka(Math.abs(m.qty))}
      </td>
      <td className="num whitespace-nowrap tabular-nums">
        <span className="text-slate-400">{angka(m.stokSebelum)}</span>
        <ArrowRight className="mx-1 inline size-3 text-slate-300" aria-label="menjadi" />
        <span className="font-semibold text-slate-900">{angka(m.stokSetelah)}</span>
      </td>
      <td className="max-w-[18rem]">
        <p className="line-clamp-2 text-slate-600" title={m.keterangan}>
          {m.keterangan}
        </p>
      </td>
      <td className="whitespace-nowrap">
        <span className="inline-flex items-center gap-2">
          <span className="flex size-7 items-center justify-center rounded-full bg-brand-100 text-[11px] font-semibold text-brand-800" aria-hidden="true">
            {initials(m.oleh) || '?'}
          </span>
          <span className="text-slate-600">{m.oleh}</span>
        </span>
      </td>
    </tr>
  );
}

/** Riwayat mutasi stok berhalaman (server-side) dengan filter patung, jenis, dan rentang tanggal. */
export function RiwayatMutasi({ initialKode }) {
  const [filter, setFilter] = useState(() => ({
    kode: KODE_PATTERN.test(initialKode ?? '') ? initialKode : '',
    jenis: '',
    dari: '',
    sampai: '',
  }));
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);

  const patung = useResource(() => api.patung.list(), []);
  const options = useMemo(() => patung.data ?? [], [patung.data]);
  const resource = useResource(() => api.mutasi.list({ ...filter, page, limit }), [filter.kode, filter.jenis, filter.dari, filter.sampai, page, limit]);

  const adaFilter = Boolean(filter.kode || filter.jenis || filter.dari || filter.sampai);
  // Setiap filter berubah, kembali ke halaman 1.
  const setF = (key, value) => {
    setFilter((f) => ({ ...f, [key]: value }));
    setPage(1);
  };
  const reset = () => {
    setFilter({ kode: '', jenis: '', dari: '', sampai: '' });
    setPage(1);
  };

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <History className="size-4 text-brand-600" aria-hidden="true" /> Riwayat mutasi stok
          {resource.data && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">{angka(resource.data.total)} catatan</span>
          )}
        </span>
      }
      actions={
        adaFilter && (
          <button type="button" onClick={reset} className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800">
            <X className="size-3.5" aria-hidden="true" /> Hapus filter
          </button>
        )
      }
    >
      {/* Filter */}
      <div className="grid gap-3 border-b border-slate-100 px-5 py-4 md:grid-cols-[minmax(0,1fr)_auto] lg:grid-cols-[minmax(0,16rem)_auto_auto]">
        <Select aria-label="Filter patung" value={filter.kode} onChange={(e) => setF('kode', e.target.value)} className="h-9 py-1">
          <option value="">Semua patung</option>
          {options.map((p) => (
            <option key={p.id} value={p.kode}>
              {p.kode} · {p.nama} {p.ukuran}
            </option>
          ))}
        </Select>

        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="Filter jenis mutasi">
          {FILTER_JENIS.map((j) => (
            <button
              key={j.value}
              type="button"
              onClick={() => setF('jenis', j.value)}
              aria-pressed={filter.jenis === j.value}
              className={cx(
                'rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors',
                filter.jenis === j.value ? 'bg-white text-brand-800 shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:text-slate-900',
              )}
            >
              {j.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 md:col-span-2 lg:col-span-1">
          <Input type="date" aria-label="Dari tanggal" value={filter.dari} max={filter.sampai || todayISO()} onChange={(e) => setF('dari', e.target.value)} className="h-9 py-1" />
          <span className="text-xs text-slate-400">s.d.</span>
          <Input type="date" aria-label="Sampai tanggal" value={filter.sampai} min={filter.dari || undefined} max={todayISO()} onChange={(e) => setF('sampai', e.target.value)} className="h-9 py-1" />
        </div>
      </div>

      <AsyncContent resource={resource}>
        {(data) =>
          data.rows.length === 0 ? (
            <EmptyState
              icon={History}
              title={adaFilter ? 'Tidak ada mutasi yang cocok' : 'Belum ada mutasi'}
              description={
                adaFilter
                  ? 'Coba ubah atau hapus filter.'
                  : 'Mutasi tercatat otomatis saat stok awal diisi, stok disesuaikan, nota dibuat, atau barang lolos QC.'
              }
            />
          ) : (
            <>
              <div className={cx('transition-opacity', resource.loading && 'pointer-events-none opacity-50')} aria-busy={resource.loading}>
                <TableWrap>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Waktu</th>
                        <th>Patung</th>
                        <th>Jenis</th>
                        <th className="num">Perubahan</th>
                        <th className="num">Stok</th>
                        <th>Keterangan</th>
                        <th>Oleh</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((m) => (
                        <MutasiRow key={m.id} m={m} />
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              </div>
              <div className="border-t border-slate-100 px-5 py-3">
                <Pagination
                  page={data.page}
                  totalPages={data.totalPages}
                  total={data.total}
                  limit={data.limit}
                  disabled={resource.loading}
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
  );
}
