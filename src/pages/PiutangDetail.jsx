import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { rupiah, tanggal } from '../lib/format';
import { AsyncContent, Button, ButtonLink, Card, EmptyState, PageHeader, StatCard, TableWrap } from '../components/ui';
import { BayarModal } from '../features/piutang/BayarModal';
import { NotaStatus } from '../components/StatusBadge';

export default function PiutangDetail() {
  const { tokoId } = useParams();
  const { can } = useAuth();
  const canPay = can('keuangan.edit');
  const [payment, setPayment] = useState(null);
  const resource = useResource(() => api.piutang.ledger(tokoId), [tokoId]);

  return (
    <>
      <PageHeader
        title={resource.data?.toko.nama ?? 'Buku piutang'}
        description={resource.data ? `${resource.data.toko.kota}${resource.data.toko.telepon ? ` · ${resource.data.toko.telepon}` : ''}` : undefined}
        actions={
          <ButtonLink to="/piutang" variant="ghost">
            <ArrowLeft className="size-4" aria-hidden="true" /> Semua toko
          </ButtonLink>
        }
      />
      <AsyncContent resource={resource}>
        {({ toko, buku, notaTerbuka, sisa, lewatJatuhTempo, totalDebit, totalKredit }) => {
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard label="Saldo buku piutang" value={rupiah(sisa)} />
                <StatCard label="Lewat jatuh tempo" value={rupiah(lewatJatuhTempo)} tone={lewatJatuhTempo ? 'danger' : 'default'} />
                <StatCard label="Total debit" value={rupiah(totalDebit)} />
                <StatCard label="Total kredit" value={rupiah(totalKredit)} />
              </div>

              <Card title="Nota belum lunas">
                {notaTerbuka.length === 0 ? (
                  <EmptyState title="Tidak ada nota tempo terbuka" />
                ) : (
                  <TableWrap>
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>No. nota</th>
                          <th>Tanggal</th>
                          <th>Jatuh tempo</th>
                          <th className="num">Total</th>
                          <th className="num">Sisa</th>
                          <th>Status</th>
                          {canPay && <th className="w-0" aria-label="Aksi" />}
                        </tr>
                      </thead>
                      <tbody>
                        {notaTerbuka.map((n) => (
                          <tr key={n.id}>
                            <td>
                              <Link to={`/nota/${n.id}`} className="font-mono text-xs font-medium text-brand-700 hover:underline">
                                {n.no}
                              </Link>
                            </td>
                            <td className="whitespace-nowrap">{tanggal(n.tanggal)}</td>
                            <td className="whitespace-nowrap">{tanggal(n.jatuhTempo)}</td>
                            <td className="num">{rupiah(n.total)}</td>
                            <td className="num font-medium">{rupiah(n.sisa)}</td>
                            <td>
                              <NotaStatus status={n.status} />
                            </td>
                            {canPay && (
                              <td>
                                <Button variant="secondary" size="sm" disabled={resource.loading}
                                  onClick={() => setPayment({ tokoId, nota: n })}>
                                  Catat pembayaran
                                </Button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                )}
              </Card>

              <Card title="Buku piutang">
                {buku.length === 0 ? (
                  <EmptyState title="Belum ada transaksi tempo dengan toko ini" />
                ) : (
                  <TableWrap>
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Tanggal</th>
                          <th>Uraian</th>
                          <th className="num">Debit</th>
                          <th className="num">Kredit</th>
                          <th className="num">Saldo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {buku.map((r) => (
                          <tr key={r.id}>
                            <td className="whitespace-nowrap">{tanggal(r.tanggal)}</td>
                            <td>
                              {r.uraian}
                              {r.jatuhTempo && <span className="text-xs text-slate-500"> · jatuh tempo {tanggal(r.jatuhTempo)}</span>}
                            </td>
                            <td className="num">{r.debit ? rupiah(r.debit) : ''}</td>
                            <td className="num text-emerald-700">{r.kredit ? rupiah(r.kredit) : ''}</td>
                            <td className="num font-medium">{rupiah(r.saldo)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                )}
              </Card>
              {canPay && payment?.tokoId === tokoId && (
                <BayarModal
                  key={payment.nota.id}
                  nota={payment.nota}
                  namaToko={toko.nama}
                  onClose={() => setPayment(null)}
                  onSaved={() => {
                    setPayment(null);
                    resource.reload();
                  }}
                />
              )}
            </div>
          );
        }}
      </AsyncContent>
    </>
  );
}
