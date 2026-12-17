import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Banknote, ChevronRight, Search, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import { useLocalPage } from '../hooks/usePaged';
import { BayarModal } from '../features/piutang/BayarModal';
import { api } from '../services/api';
import { angka, rupiah, tanggal } from '../lib/format';
import { AsyncContent, Button, ButtonLink, Card, EmptyState, Input, PageHeader, StatCard, TablePager, TableWrap } from '../components/ui';

function TokoTable({ rows, canPay, onPay, resetKey }) {
  const pager = useLocalPage(rows, { limit: 10, resetKey });
  return (
    <>
      <TableWrap>
        <table className="tbl">
          <thead>
            <tr>
              <th>Toko</th>
              <th className="num">Sisa piutang</th>
              <th className="num">Lewat jatuh tempo</th>
              <th className="num">Nota terbuka</th>
              <th>Jatuh tempo tertua</th>
              <th className="num">Terlambat</th>
              <th className="w-0">
                <span className="sr-only">Aksi</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pager.rows.map((r) => (
              <tr key={r.toko.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
                      <Store className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <Link to={`/piutang/${r.toko.id}`} className="font-medium text-slate-900 hover:text-brand-700 hover:underline">
                        {r.toko.nama}
                      </Link>
                      <p className="text-xs text-slate-500">{[r.toko.kode, r.toko.kota].filter(Boolean).join(' · ')}</p>
                    </div>
                  </div>
                </td>
                <td className={`num font-semibold ${r.sisa > 0 ? 'text-slate-900' : 'text-slate-400'}`}>{rupiah(r.sisa)}</td>
                <td className={`num ${r.lewatJatuhTempo ? 'font-medium text-red-700' : 'text-slate-300'}`}>{r.lewatJatuhTempo ? rupiah(r.lewatJatuhTempo) : '–'}</td>
                <td className="num">{r.notaTerbuka || <span className="text-slate-300">–</span>}</td>
                <td className="whitespace-nowrap">{r.jatuhTempoTerdekat ? tanggal(r.jatuhTempoTerdekat) : <span className="text-slate-300">–</span>}</td>
                <td className="num">
                  {r.hariTerlambatMaks ? (
                    <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-xs font-semibold text-red-700 ring-1 ring-red-600/20 ring-inset">{r.hariTerlambatMaks} hari</span>
                  ) : (
                    <span className="text-slate-300">–</span>
                  )}
                </td>
                <td>
                  <div className="flex justify-end gap-1.5">
                    {canPay && r.sisa > 0 && (
                      <Button size="sm" onClick={() => onPay(r.toko.id)}>
                        <Banknote className="size-3.5" aria-hidden="true" /> Pelunasan
                      </Button>
                    )}
                    <ButtonLink to={`/piutang/${r.toko.id}`} size="sm" variant="ghost" aria-label={`Buku piutang ${r.toko.nama}`} title="Lihat buku piutang">
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </ButtonLink>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
      <TablePager pager={pager} />
    </>
  );
}

export default function Piutang() {
  const { can } = useAuth();
  const canPay = can('keuangan.edit');
  const resource = useResource(() => api.piutang.summary(), []);
  const [q, setQ] = useState('');
  const [hanyaAda, setHanyaAda] = useState(true);
  const [bayar, setBayar] = useState(null); // { tokoId } | null
  const tokoBerpiutang = (resource.data ?? []).filter((r) => r.sisa > 0).map((r) => ({ id: r.toko.id, nama: r.toko.nama, sisa: r.sisa }));

  return (
    <>
      <PageHeader
        title="Transaksi & piutang toko"
        description="Lihat saldo buku piutang dan tagihan nota tempo setiap toko. Klik Pelunasan saat toko melunasi tagihannya."
        actions={
          <div className="flex flex-wrap gap-2">
            <ButtonLink to="/nota" variant="secondary">
              Semua transaksi penjualan
            </ButtonLink>
            {canPay && (
              <Button onClick={() => setBayar({ tokoId: '' })} disabled={!tokoBerpiutang.length}>
                <Banknote className="size-4" aria-hidden="true" /> Catat pembayaran
              </Button>
            )}
          </div>
        }
      />
      <AsyncContent resource={resource}>
        {(list) => {
          const total = list.reduce((s, r) => s + Math.max(0, r.sisa), 0);
          const lewat = list.reduce((s, r) => s + r.lewatJatuhTempo, 0);
          const query = q.trim().toLowerCase();
          const rows = list
            .filter((r) => (!hanyaAda || r.sisa > 0) &&
              (!query || [r.toko.kode, r.toko.nama, r.toko.kota].some((part) => (part ?? '').toLowerCase().includes(query))))
            .sort((a, b) => b.lewatJatuhTempo - a.lewatJatuhTempo || b.sisa - a.sisa);
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard label="Total sisa piutang" value={rupiah(total)} />
                <StatCard label="Lewat jatuh tempo" value={rupiah(lewat)} tone={lewat ? 'danger' : 'default'} />
                <StatCard label="Toko dengan piutang" value={angka(list.filter((r) => r.sisa > 0).length)} note={`dari ${list.length} toko rekanan`} />
                <StatCard label="Toko lewat jatuh tempo" value={angka(list.filter((r) => r.lewatJatuhTempo > 0).length)} tone={lewat ? 'danger' : 'default'} />
              </div>

              <Card
                actions={
                  <div className="flex w-full flex-wrap items-center gap-3">
                    <div className="relative min-w-48 flex-1">
                      <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                      <Input aria-label="Cari toko" placeholder="Cari kode, nama toko, atau kota" value={q} onChange={(e) => setQ(e.target.value)} className="h-8 py-1 pl-8" maxLength={60} />
                    </div>
                    <label className="flex items-center gap-2 text-sm text-slate-600">
                      <input type="checkbox" checked={hanyaAda} onChange={(e) => setHanyaAda(e.target.checked)} className="size-4 rounded border-slate-300 accent-brand-700" />
                      Hanya yang masih punya piutang
                    </label>
                  </div>
                }
              >
                {rows.length === 0 ? (
                  <EmptyState
                    icon={Store}
                    title={hanyaAda && !query ? 'Tidak ada toko yang masih punya piutang' : 'Tidak ada toko yang cocok'}
                    description={hanyaAda && !query ? 'Semua tagihan nota tempo sudah lunas.' : undefined}
                  />
                ) : (
                  <TokoTable rows={rows} canPay={canPay} onPay={(tokoId) => setBayar({ tokoId })} resetKey={`${query}|${hanyaAda}`} />
                )}
              </Card>
            </div>
          );
        }}
      </AsyncContent>
      {bayar && (
        <BayarModal
          tokoList={tokoBerpiutang}
          tokoId={bayar.tokoId}
          onClose={() => setBayar(null)}
          onSaved={() => {
            setBayar(null);
            resource.reload();
          }}
        />
      )}
    </>
  );
}
