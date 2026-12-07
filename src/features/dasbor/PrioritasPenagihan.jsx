import { Link } from 'react-router-dom';
import { CircleCheck } from 'lucide-react';
import { usePaged } from '../../hooks/usePaged';
import { api } from '../../services/api';
import { rupiah, tanggal } from '../../lib/format';
import { cx } from '../../lib/cx';
import { AsyncContent, Badge, Card, CardFooter, EmptyState, Pagination, TableWrap } from '../../components/ui';

function TerlambatBadge({ hari }) {
  if (!hari) return <Badge tone="success">Belum jatuh tempo</Badge>;
  return <Badge tone={hari > 60 ? 'danger' : hari > 30 ? 'warning' : 'neutral'}>{hari} hari</Badge>;
}

/** Toko berpiutang dari backend, diurutkan dari yang paling mendesak ditagih. */
export function PrioritasPenagihan({ initialLimit = 5, title = 'Prioritas penagihan' }) {
  const paged = usePaged((p) => api.analisis.prioritas(p), { limit: initialLimit });

  return (
    <Card
      title={title}
      actions={
        <Link to="/piutang" className="text-xs font-medium text-brand-700 hover:underline">
          Semua piutang
        </Link>
      }
    >
      <AsyncContent resource={paged}>
        {(data) =>
          data.total === 0 ? (
            <EmptyState icon={CircleCheck} title="Tidak ada piutang berjalan" description="Semua nota tempo sudah lunas." />
          ) : (
            <>
              <div className={cx('transition-opacity', paged.loading && 'opacity-60')}>
                <TableWrap>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Toko</th>
                        <th className="num">Lewat jatuh tempo</th>
                        <th className="num">Sisa piutang</th>
                        <th>Terlambat</th>
                        <th>Jatuh tempo terdekat</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((r) => (
                        <tr key={r.toko.id} className="transition-colors hover:bg-slate-50/80">
                          <td>
                            <Link to={`/piutang/${r.toko.id}`} className="font-medium text-brand-700 hover:underline">
                              {r.toko.nama}
                            </Link>
                            <p className="text-xs text-slate-500">
                              {[r.toko.kode, r.toko.kota].filter(Boolean).join(' · ')} · {r.notaTerbuka} nota terbuka
                            </p>
                          </td>
                          <td className={cx('num', r.lewatJatuhTempo ? 'font-semibold text-red-700' : 'text-slate-400')}>
                            {r.lewatJatuhTempo ? rupiah(r.lewatJatuhTempo) : '–'}
                          </td>
                          <td className="num font-medium text-slate-900">{rupiah(r.sisa)}</td>
                          <td>
                            <TerlambatBadge hari={r.hariTerlambatMaks} />
                          </td>
                          <td className="whitespace-nowrap text-slate-600">{tanggal(r.jatuhTempoTerdekat)}</td>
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
