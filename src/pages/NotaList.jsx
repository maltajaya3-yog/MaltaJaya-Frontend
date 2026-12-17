import { useState } from 'react';
import { Eye, Plus, Search, Truck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import { useDebounced } from '../hooks/useDebounced';
import { api } from '../services/api';
import { angka, rupiah, tanggal } from '../lib/format';
import { AsyncContent, Badge, Button, ButtonLink, Card, EmptyState, Input, PageHeader, Pagination, Select, TableWrap } from '../components/ui';
import { NOTA_STATUS_OPTIONS, NotaStatus } from '../components/StatusBadge';
import { OngkirModal } from '../features/nota/OngkirModal';

export default function NotaList() {
  const { can } = useAuth();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [ongkirNota, setOngkirNota] = useState(null);
  const canOngkir = can('nota.create');
  const debouncedQ = useDebounced(q);
  const resource = useResource(() => api.nota.listPage({ q: debouncedQ, status, page, limit }), [debouncedQ, status, page, limit]);

  return (
    <>
      <PageHeader
        title="Nota penjualan"
        description="Setiap nota yang disimpan otomatis memotong stok barang jadi dan tercatat sebagai transaksi tunai atau piutang tempo."
        actions={
          can('nota.create') && (
            <ButtonLink to="/nota/baru">
              <Plus className="size-4" aria-hidden="true" /> Buat nota
            </ButtonLink>
          )
        }
      />
      <Card
        actions={
          <div className="flex w-full flex-wrap gap-2">
            <div className="relative min-w-48 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <Input aria-label="Cari nota" placeholder="Cari nomor nota, pembeli, atau kode toko" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="h-8 py-1 pl-8" maxLength={60} />
            </div>
            <Select aria-label="Filter status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className="h-8 w-full py-1 sm:w-48">
              <option value="">Semua status</option>
              {NOTA_STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </Select>
          </div>
        }
      >
        <AsyncContent resource={resource}>
          {({ rows, total, totalPages }) =>
            rows.length === 0 ? (
              <EmptyState title="Tidak ada nota" description="Ubah kata kunci atau filter status." />
            ) : (
              <>
              <TableWrap>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>No. nota</th>
                      <th>Tanggal</th>
                      <th>Pembeli</th>
                      <th>Metode</th>
                      <th className="num">Item</th>
                      <th className="num">Total</th>
                      <th>Status</th>
                      <th className="w-0">
                        <span className="sr-only">Aksi</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((n) => (
                      <tr key={n.id}>
                        <td className="font-mono text-xs whitespace-nowrap">{n.no}</td>
                        <td className="whitespace-nowrap">{tanggal(n.tanggal)}</td>
                        <td>{n.pembeli}</td>
                        <td>
                          <Badge tone={n.metode === 'tempo' ? 'brand' : 'neutral'}>{n.metode === 'tempo' ? 'Tempo' : 'Tunai'}</Badge>
                        </td>
                        <td className="num">{angka(n.jumlahItem)}</td>
                        <td className="num font-medium">
                          {rupiah(n.ongkirPiutang ? n.subtotal : n.total)}
                          {n.ongkirPiutang && <span className="block text-xs font-normal text-slate-500">+ ongkir {rupiah(n.ongkir)}</span>}
                        </td>
                        <td>
                          <NotaStatus status={n.status} />
                        </td>
                        <td className="whitespace-nowrap">
                          <div className="flex justify-end gap-2">
                          {canOngkir && !(n.ongkir > 0 && !n.ongkirPiutang) && (
                            <Button variant="secondary" size="sm" onClick={() => setOngkirNota(n)} aria-label={`${n.ongkir > 0 ? 'Ubah' : 'Catat'} ongkir nota ${n.no}`}>
                              <Truck className="size-3.5" aria-hidden="true" /> {n.ongkir > 0 ? 'Ubah ongkir' : 'Catat ongkir'}
                            </Button>
                          )}
                          <ButtonLink to={`/nota/${n.id}`} variant="secondary" size="sm" aria-label={`Lihat detail nota ${n.no}`}>
                            <Eye className="size-3.5" aria-hidden="true" /> Lihat detail
                          </ButtonLink>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
              <div className="border-t border-slate-100 px-5 py-3">
                <Pagination page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={setPage} onLimitChange={(size) => { setLimit(size); setPage(1); }} />
              </div>
              </>
            )
          }
        </AsyncContent>
      </Card>
      {ongkirNota && (
        <OngkirModal
          nota={ongkirNota}
          onClose={() => setOngkirNota(null)}
          onSaved={() => {
            setOngkirNota(null);
            resource.reload();
          }}
        />
      )}
    </>
  );
}
