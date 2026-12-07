import { Link } from 'react-router-dom';
import { History } from 'lucide-react';
import { usePaged } from '../../hooks/usePaged';
import { api } from '../../services/api';
import { angka, tanggal } from '../../lib/format';
import { cx } from '../../lib/cx';
import { JenisBadge } from '../stok/RiwayatMutasi';
import { AsyncContent, Card, CardFooter, EmptyState, Pagination, TableWrap } from '../../components/ui';

/** Mutasi stok terbaru (server-side pagination). */
export function MutasiTerakhir({ initialLimit = 5 }) {
  const paged = usePaged((p) => api.mutasi.list(p), { limit: initialLimit });

  return (
    <Card
      title="Mutasi stok terakhir"
      actions={
        <Link to="/stok?tab=mutasi" className="text-xs font-medium text-brand-700 hover:underline">
          Lihat semua
        </Link>
      }
    >
      <AsyncContent resource={paged}>
        {(data) =>
          data.total === 0 ? (
            <EmptyState icon={History} title="Belum ada mutasi stok" />
          ) : (
            <>
              <div className={cx('transition-opacity', paged.loading && 'opacity-60')}>
                <TableWrap>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Tanggal</th>
                        <th>Patung</th>
                        <th>Jenis</th>
                        <th className="num">Jumlah</th>
                        <th>Keterangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((m) => (
                        <tr key={m.id} className="transition-colors hover:bg-slate-50/80">
                          <td className="whitespace-nowrap text-slate-700">{tanggal(m.tanggal)}</td>
                          <td>
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600">{m.kode}</span>
                            <p className="mt-0.5 max-w-[14rem] truncate text-slate-800" title={m.nama}>
                              {m.nama}
                            </p>
                          </td>
                          <td>
                            <JenisBadge tipe={m.tipe} />
                          </td>
                          <td className={cx('num font-semibold', m.qty > 0 ? 'text-emerald-600' : 'text-red-600')}>
                            {m.qty > 0 ? '+' : '−'}
                            {angka(Math.abs(m.qty))}
                          </td>
                          <td className="max-w-[16rem]">
                            <p className="truncate text-slate-500" title={m.keterangan}>
                              {m.keterangan}
                            </p>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              </div>
              <CardFooter>
                <Pagination
                  page={data.page}
                  totalPages={data.totalPages}
                  total={data.total}
                  limit={data.limit}
                  limitOptions={[5, 10, 20]}
                  disabled={paged.loading}
                  onPageChange={paged.setPage}
                  onLimitChange={paged.setLimit}
                />
              </CardFooter>
            </>
          )
        }
      </AsyncContent>
    </Card>
  );
}
