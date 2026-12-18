import { useState } from 'react';
import { LayoutGrid, List, PackageOpen, Plus, Search } from 'lucide-react';
import { useDebounced } from '../../hooks/useDebounced';
import { useResource } from '../../hooks/useResource';
import { api } from '../../services/api';
import { angka, rupiah } from '../../lib/format';
import { cx } from '../../lib/cx';
import { AsyncContent, Button, Card, EmptyState, Input, Pagination, Select } from '../../components/ui';
import { AdjustModal } from './AdjustModal';
import { HapusPatungDialog } from './HapusPatungDialog';
import { PatungCard } from './PatungCard';
import { PatungFormModal } from './PatungFormModal';
import { PatungTable } from './PatungTable';

const VIEWS = [
  { value: 'kartu', label: 'Tampilan kartu', icon: LayoutGrid },
  { value: 'tabel', label: 'Tampilan tabel', icon: List },
];

/**
 * Daftar patung + semua aksi CRUD. `perm` = { canEdit, canEditRate, showPrice, showRate, showMutasi }.
 * Hanya satu dialog yang terbuka dalam satu waktu (state `dialog`).
 */
export function DaftarPatung({ perm }) {
  const [q, setQ] = useState('');
  const [kategori, setKategori] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(24);
  const query = useDebounced(q.trim());
  const kategoriRes = useResource(api.patung.kategori, []);
  const resource = useResource(() => api.patung.listPage({ q: query, kategori, page, limit }), [query, kategori, page, limit]);
  const [view, setView] = useState('kartu');
  const [dialog, setDialog] = useState(null); // { type: 'form' | 'adjust' | 'delete', patung? }

  // Kategori bisa ditambah/dihapus dari form patung, jadi daftar filter ikut dimuat ulang saat dialog ditutup.
  const close = () => {
    setDialog(null);
    kategoriRes.reload();
  };
  const closeAndReload = () => {
    close();
    resource.reload();
  };
  const on = {
    create: () => setDialog({ type: 'form', patung: null }),
    edit: (patung) => setDialog({ type: 'form', patung }),
    adjust: (patung) => setDialog({ type: 'adjust', patung }),
    remove: (patung) => setDialog({ type: 'delete', patung }),
  };

  return (
    <>
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <Input aria-label="Cari barang" placeholder="Cari kode atau nama barang" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} className="pl-9" maxLength={60} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Select aria-label="Kategori barang" value={kategori} onChange={(e) => { setKategori(e.target.value); setPage(1); }} className="w-auto">
            <option value="">Semua kategori</option>
            {(kategoriRes.data ?? []).map((k) => (
              <option key={k.kode} value={k.kode}>{k.label}</option>
            ))}
          </Select>
          <div className="inline-flex rounded-lg border border-slate-200/80 bg-white p-0.5" role="group" aria-label="Pilih tampilan">
            {VIEWS.map(({ value, label, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => setView(value)}
                aria-pressed={view === value}
                aria-label={label}
                title={label}
                className={cx(
                  'flex size-8 items-center justify-center rounded-md transition-colors',
                  view === value ? 'bg-brand-700 text-white' : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800',
                )}
              >
                <Icon className="size-4" />
              </button>
            ))}
          </div>
          {perm.canEdit && (
            <Button onClick={on.create}>
              <Plus className="size-4" aria-hidden="true" /> Tambah barang
            </Button>
          )}
        </div>
      </div>

      <AsyncContent resource={resource}>
        {({ rows, total, totalPages }) => {
          if (total === 0) {
            return (
              <Card>
                <EmptyState
                  icon={PackageOpen}
                  title={query || kategori ? 'Tidak ada barang yang cocok' : 'Belum ada barang'}
                  description={query || kategori ? 'Coba kata kunci atau kategori lain.' : 'Data barang belum diisi oleh bagian Inventory.'}
                  action={
                    perm.canEdit && (
                      <Button onClick={on.create}>
                        <Plus className="size-4" aria-hidden="true" /> Tambah barang
                      </Button>
                    )
                  }
                />
              </Card>
            );
          }
          const verified = rows.filter((p) => p.saldoAwalTerverifikasi);
          const priced = verified.filter((p) => p.harga != null);
          const totalStok = verified.reduce((s, p) => s + p.stok, 0);
          return (
            <>
              <p className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
                <span>
                  Jenis: <strong className="font-semibold text-slate-900 tabular-nums">{angka(total)}</strong>
                </span>
                <span>
                  Stok terverifikasi di halaman ini: <strong className="font-semibold text-slate-900 tabular-nums">{angka(totalStok)} unit</strong>
                </span>
                {perm.showRate && (
                  <span>
                    Nilai stok terverifikasi di halaman ini:{' '}
                    <strong className="font-semibold text-slate-900 tabular-nums">{priced.length ? rupiah(priced.reduce((s, p) => s + p.stok * p.harga, 0)) : '–'}</strong>
                  </span>
                )}
              </p>
              {view === 'kartu' ? (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {rows.map((p) => (
                    <PatungCard key={p.id} patung={p} perm={perm} on={on} />
                  ))}
                </ul>
              ) : (
                <PatungTable rows={rows} perm={perm} on={on} />
              )}
              <Pagination page={page} totalPages={totalPages} total={total} limit={limit} onPageChange={setPage} onLimitChange={(size) => { setLimit(size); setPage(1); }} limitOptions={[24, 48, 96]} />
            </>
          );
        }}
      </AsyncContent>

      {dialog?.type === 'form' && (
        <PatungFormModal key={dialog.patung?.id ?? 'baru'} initial={dialog.patung} canEditRate={perm.canEditRate} onClose={close} onSaved={closeAndReload} />
      )}
      {dialog?.type === 'adjust' && <AdjustModal key={dialog.patung.id} patung={dialog.patung} onClose={close} onSaved={closeAndReload} />}
      {dialog?.type === 'delete' && <HapusPatungDialog key={dialog.patung.id} patung={dialog.patung} onClose={close} onDeleted={closeAndReload} />}
    </>
  );
}
