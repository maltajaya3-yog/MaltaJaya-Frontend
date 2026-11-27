import { useState } from 'react';
import { RotateCcw, Search, Trash2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useDebounced } from '../../hooks/useDebounced';
import { useResource } from '../../hooks/useResource';
import { api } from '../../services/api';
import { angka, tanggal } from '../../lib/format';
import { toISO } from '../../lib/date';
import { cx } from '../../lib/cx';
import { AsyncContent, Button, Card, EmptyState, Input, Pagination, TableWrap } from '../../components/ui';
import { PatungFoto } from './PatungFoto';

const jamFmt = new Intl.DateTimeFormat('id-ID', { hour: '2-digit', minute: '2-digit' });
const DEFAULT_LIMIT = 10;

/** Riwayat produk yang dihapus (diarsipkan): siapa, kapan, alasan, stok saat dihapus, dan tombol pulihkan. */
export function RiwayatHapus({ canRestore }) {
  const toast = useToast();
  const [q, setQ] = useState('');
  const query = useDebounced(q.trim(), 300);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(DEFAULT_LIMIT);
  const [restoring, setRestoring] = useState(null);
  const resource = useResource(() => api.patung.listTerhapus({ q: query, page, limit }), [query, page, limit]);

  async function pulihkan(p) {
    setRestoring(p.id);
    try {
      await toast.promise(api.patung.pulihkan(p.id), {
        loading: `Memulihkan ${p.kode}…`,
        success: `${p.kode} kembali ke daftar stok.`,
      });
      resource.reload();
    } catch {
      // pesan sudah tampil di toast
    } finally {
      setRestoring(null);
    }
  }

  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <Trash2 className="size-4 text-red-500" aria-hidden="true" /> Riwayat hapus barang
          {resource.data && (
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">{angka(resource.data.total)} barang</span>
          )}
        </span>
      }
      actions={
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <Input
            aria-label="Cari barang terhapus"
            placeholder="Cari kode atau nama"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
            className="h-8 pl-9"
            maxLength={60}
          />
        </div>
      }
    >
      <AsyncContent resource={resource}>
        {(data) =>
          data.rows.length === 0 ? (
            <EmptyState
              icon={Trash2}
              title={query ? 'Tidak ada barang terhapus yang cocok' : 'Belum ada barang yang dihapus'}
              description={query ? 'Coba kata kunci lain.' : 'Barang yang dihapus dari daftar stok akan tercatat di sini beserta alasannya.'}
            />
          ) : (
            <>
              <div className={cx('transition-opacity', resource.loading && 'pointer-events-none opacity-50')} aria-busy={resource.loading}>
                <TableWrap>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Dihapus</th>
                        <th>Barang</th>
                        <th className="num">Stok saat dihapus</th>
                        <th>Alasan</th>
                        <th>Oleh</th>
                        {canRestore && <th className="w-0" />}
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((p) => (
                        <tr key={p.id} className="transition-colors hover:bg-slate-50/80">
                          <td className="whitespace-nowrap">
                            {p.dihapusPada ? (
                              <>
                                <p className="font-medium text-slate-800">{tanggal(toISO(new Date(p.dihapusPada)))}</p>
                                <p className="text-xs text-slate-500 tabular-nums">{jamFmt.format(new Date(p.dihapusPada))}</p>
                              </>
                            ) : (
                              <span className="text-slate-400">–</span>
                            )}
                          </td>
                          <td>
                            <div className="flex items-center gap-3">
                              <PatungFoto patung={p} className="size-10 shrink-0 rounded-md grayscale" iconClassName="size-5" />
                              <div className="min-w-0">
                                <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-600 line-through decoration-slate-400">{p.kode}</span>
                                <p className="mt-0.5 max-w-[14rem] truncate text-slate-800" title={`${p.nama} ${p.ukuran}`}>
                                  {p.nama} <span className="text-slate-500">{p.ukuran}</span>
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="num font-semibold tabular-nums">{p.saldoAwalTerverifikasi ? angka(p.stok) : '–'}</td>
                          <td className="max-w-[18rem]">
                            <p className="line-clamp-2 text-slate-600" title={p.alasanHapus}>
                              {p.alasanHapus || '–'}
                            </p>
                          </td>
                          <td className="whitespace-nowrap text-slate-600">{p.dihapusOleh}</td>
                          {canRestore && (
                            <td>
                              <Button variant="ghost" size="sm" onClick={() => pulihkan(p)} loading={restoring === p.id} disabled={Boolean(restoring)}>
                                <RotateCcw className="size-3.5" aria-hidden="true" /> Pulihkan
                              </Button>
                            </td>
                          )}
                        </tr>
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
                  limitOptions={[10, 20, 50]}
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
