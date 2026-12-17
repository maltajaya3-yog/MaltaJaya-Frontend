import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Archive, ArrowLeft, Banknote } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import { useLocalPage } from '../hooks/usePaged';
import { api } from '../services/api';
import { rupiah, tanggal } from '../lib/format';
import { AsyncContent, Button, ButtonLink, Card, EmptyState, PageHeader, StatCard, TablePager, TableWrap } from '../components/ui';
import { BayarModal } from '../features/piutang/BayarModal';
import { ArsipkanDialog } from '../features/arsip/ArsipkanDialog';
import { NotaStatus } from '../components/StatusBadge';

function NotaTerbukaTable({ rows, canPay, disabled, onPay }) {
  const pager = useLocalPage(rows, { limit: 10 });
  return (
    <>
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
              {canPay && (
                <th className="w-0">
                  <span className="sr-only">Aksi</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {pager.rows.map((n) => (
              <tr key={n.id}>
                <td>
                  <Link to={`/nota/${n.id}`} className="font-mono text-xs font-medium text-brand-700 hover:underline">
                    {n.no}
                  </Link>
                  {n.hanyaOngkir && <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-800">Ongkir</span>}
                </td>
                <td className="whitespace-nowrap">{tanggal(n.tanggal)}</td>
                <td className="whitespace-nowrap">{tanggal(n.jatuhTempo)}</td>
                <td className="num">{rupiah(n.total)}</td>
                <td className="num font-semibold">{rupiah(n.sisa)}</td>
                <td>
                  <NotaStatus status={n.status} />
                </td>
                {canPay && (
                  <td>
                    <Button size="sm" disabled={disabled} onClick={() => onPay(n)}>
                      <Banknote className="size-3.5" aria-hidden="true" /> Pelunasan
                    </Button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
      <TablePager pager={pager} />
    </>
  );
}

function BukuTable({ rows }) {
  // Terbaru dulu supaya halaman pertama berisi transaksi terakhir.
  const pager = useLocalPage([...rows].reverse(), { limit: 10 });
  return (
    <>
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
            {pager.rows.map((r) => (
              <tr key={r.id}>
                <td className="whitespace-nowrap text-slate-700">{tanggal(r.tanggal)}</td>
                <td>
                  <p className="text-slate-900">{r.uraian}</p>
                  {r.jatuhTempo && <p className="text-xs text-slate-500">Jatuh tempo {tanggal(r.jatuhTempo)}</p>}
                </td>
                <td className="num">{r.debit ? rupiah(r.debit) : <span className="text-slate-300">–</span>}</td>
                <td className="num font-medium text-emerald-700">{r.kredit ? rupiah(r.kredit) : <span className="text-slate-300">–</span>}</td>
                <td className="num font-semibold">{rupiah(r.saldo)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
      <TablePager pager={pager} />
    </>
  );
}

export default function PiutangDetail() {
  const { tokoId } = useParams();
  const { can } = useAuth();
  const canPay = can('keuangan.edit');
  const [payment, setPayment] = useState(null);
  const [arsip, setArsip] = useState(false);
  const navigate = useNavigate();
  const resource = useResource(() => api.piutang.ledger(tokoId), [tokoId]);

  return (
    <>
      <PageHeader
        title={resource.data?.toko.nama ?? 'Buku piutang'}
        description={resource.data ? `${resource.data.toko.kota}${resource.data.toko.telepon ? ` · ${resource.data.toko.telepon}` : ''}` : undefined}
        actions={
          <>
            <ButtonLink to="/piutang" variant="ghost">
              <ArrowLeft className="size-4" aria-hidden="true" /> Semua toko
            </ButtonLink>
            {canPay && resource.data && (
              <Button
                variant="secondary"
                onClick={() => setArsip(true)}
                disabled={resource.data.sisa > 0}
                title={resource.data.sisa > 0 ? 'Lunasi sisa piutang dulu sebelum diarsipkan' : undefined}
              >
                <Archive className="size-4" aria-hidden="true" /> Arsipkan
              </Button>
            )}
          </>
        }
      />
      <AsyncContent resource={resource}>
        {({ buku, notaTerbuka, sisa, lewatJatuhTempo, totalDebit, totalKredit }) => {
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
                  <NotaTerbukaTable rows={notaTerbuka} canPay={canPay} disabled={resource.loading} onPay={(n) => setPayment({ tokoId, notaId: n.id })} />
                )}
              </Card>

              <Card title="Buku piutang">
                {buku.length === 0 ? (
                  <EmptyState title="Belum ada transaksi tempo dengan toko ini" />
                ) : (
                  <BukuTable rows={buku} />
                )}
              </Card>
              {arsip && (
                <ArsipkanDialog
                  jenis="customer"
                  id={tokoId}
                  judul={resource.data.toko.nama}
                  keterangan={resource.data.toko.kode}
                  catatan="Pelanggan tidak muncul lagi di daftar piutang dan pilihan nota. Nota dan buku piutang lamanya tetap tersimpan."
                  onClose={() => setArsip(false)}
                  onDone={() => navigate('/piutang', { replace: true })}
                />
              )}
              {canPay && payment?.tokoId === tokoId && (
                <BayarModal
                  key={payment.notaId}
                  tokoId={tokoId}
                  notaId={payment.notaId}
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
