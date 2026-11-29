import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { angka, rupiah, tanggal } from '../lib/format';
import { AsyncContent, ButtonLink, Card, EmptyState, Input, PageHeader, StatCard, TableWrap } from '../components/ui';

export default function Piutang() {
  const resource = useResource(() => api.piutang.summary(), []);
  const [q, setQ] = useState('');
  const [hanyaAda, setHanyaAda] = useState(true);

  return (
    <>
      <PageHeader
        title="Transaksi & piutang toko"
        description="Lihat saldo buku piutang dan tagihan nota tempo setiap toko."
        actions={
          <ButtonLink to="/nota" variant="secondary">
            Semua transaksi penjualan
          </ButtonLink>
        }
      />
      <AsyncContent resource={resource}>
        {(list) => {
          const total = list.reduce((s, r) => s + Math.max(0, r.sisa), 0);
          const lewat = list.reduce((s, r) => s + r.lewatJatuhTempo, 0);
          const query = q.trim().toLowerCase();
          const rows = list
            .filter((r) => (!hanyaAda || r.sisa > 0) &&
              (!query || [r.toko.kode, r.toko.nama, r.toko.kota].some((part) => part.toLowerCase().includes(query))))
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
                  <EmptyState title="Tidak ada toko yang cocok" />
                ) : (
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
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((r) => (
                          <tr key={r.toko.id}>
                            <td>
                              <Link to={`/piutang/${r.toko.id}`} className="font-medium text-brand-700 hover:underline">
                                {r.toko.nama}
                              </Link>
                              <p className="text-xs text-slate-500">{[r.toko.kode, r.toko.kota].filter(Boolean).join(' · ')}</p>
                            </td>
                            <td className="num font-medium">{rupiah(r.sisa)}</td>
                            <td className={`num ${r.lewatJatuhTempo ? 'font-medium text-red-700' : 'text-slate-400'}`}>{r.lewatJatuhTempo ? rupiah(r.lewatJatuhTempo) : '–'}</td>
                            <td className="num">{r.notaTerbuka || '–'}</td>
                            <td className="whitespace-nowrap">{tanggal(r.jatuhTempoTerdekat)}</td>
                            <td className={`num ${r.hariTerlambatMaks ? 'text-red-700' : 'text-slate-400'}`}>{r.hariTerlambatMaks ? `${r.hariTerlambatMaks} hari` : '–'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                )}
              </Card>
            </div>
          );
        }}
      </AsyncContent>
    </>
  );
}
