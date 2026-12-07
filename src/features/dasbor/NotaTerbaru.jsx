import { Link } from 'react-router-dom';
import { ReceiptText } from 'lucide-react';
import { usePaged } from '../../hooks/usePaged';
import { api } from '../../services/api';
import { angka, rupiah, tanggal } from '../../lib/format';
import { cx } from '../../lib/cx';
import { NotaStatus } from '../../components/StatusBadge';
import { AsyncContent, Badge, Card, CardFooter, EmptyState, Pagination, TableWrap } from '../../components/ui';

/** Nota penjualan terbaru (server-side pagination). */
export function NotaTerbaru({ initialLimit = 5 }) {
  const paged = usePaged((p) => api.nota.listPage(p), { limit: initialLimit });

  return (
    <Card
      title="Nota penjualan terbaru"
      actions={
        <Link to="/nota" className="text-xs font-medium text-brand-700 hover:underline">
          Lihat semua
        </Link>
      }
    >
      <AsyncContent resource={paged}>
        {(data) =>
          data.total === 0 ? (
            <EmptyState icon={ReceiptText} title="Belum ada nota" description="Nota yang dibuat akan muncul di sini." />
          ) : (
            <>
              <div className={cx('transition-opacity', paged.loading && 'opacity-60')}>
                <TableWrap>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>No. nota</th>
                        <th>Pembeli</th>
                        <th>Metode</th>
                        <th className="num">Total</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((n) => (
                        <tr key={n.id} className="transition-colors hover:bg-slate-50/80">
                          <td className="whitespace-nowrap">
                            <Link to={`/nota/${n.id}`} className="font-mono text-xs font-medium text-brand-700 hover:underline">
                              {n.no}
                            </Link>
                            <p className="text-xs text-slate-500">{tanggal(n.tanggal)}</p>
                          </td>
                          <td>
                            <p className="max-w-[12rem] truncate text-slate-800" title={n.pembeli}>
                              {n.pembeli}
                            </p>
                            <p className="text-xs text-slate-500">{angka(n.jumlahItem)} pcs</p>
                          </td>
                          <td>
                            <Badge tone={n.metode === 'tempo' ? 'brand' : 'neutral'}>{n.metode === 'tempo' ? 'Tempo' : 'Tunai'}</Badge>
                          </td>
                          <td className="num font-medium text-slate-900">{rupiah(n.total)}</td>
                          <td>
                            <NotaStatus status={n.status} />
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
