import { useState } from 'react';
import { LayoutGrid, List, PackageOpen, Plus, Search } from 'lucide-react';
import { useResource } from '../../hooks/useResource';
import { api } from '../../services/api';
import { angka, rupiah } from '../../lib/format';
import { cx } from '../../lib/cx';
import { AsyncContent, Button, Card, EmptyState, Input } from '../../components/ui';
import { AdjustModal } from './AdjustModal';
import { HapusPatungDialog } from './HapusPatungDialog';
import { PatungCard } from './PatungCard';
import { PatungFormModal } from './PatungFormModal';
import { PatungTable } from './PatungTable';

const VIEWS = [
  { value: 'kartu', label: 'Tampilan kartu', icon: LayoutGrid },
  { value: 'tabel', label: 'Tampilan tabel', icon: List },
];

function matches(p, query) {
  return !query || p.kode.toLowerCase().includes(query) || p.nama.toLowerCase().includes(query);
}

/**
 * Daftar patung + semua aksi CRUD. `perm` = { canEdit, canEditRate, showPrice, showMutasi }.
 * Hanya satu dialog yang terbuka dalam satu waktu (state `dialog`).
 */
export function DaftarPatung({ perm }) {
  const resource = useResource(() => api.patung.list(), []);
  const [q, setQ] = useState('');
  const [view, setView] = useState('kartu');
  const [dialog, setDialog] = useState(null); // { type: 'form' | 'adjust' | 'delete', patung? }

  const close = () => setDialog(null);
  const closeAndReload = () => {
    setDialog(null);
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
          <Input aria-label="Cari patung" placeholder="Cari kode atau nama patung" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" maxLength={60} />
        </div>
        <div className="flex gap-2">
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
              <Plus className="size-4" aria-hidden="true" /> Tambah patung
            </Button>
          )}
        </div>
      </div>

      <AsyncContent resource={resource}>
        {(list) => {
          if (list.length === 0) {
            return (
              <Card>
                <EmptyState
                  icon={PackageOpen}
                  title="Belum ada patung"
                  description={perm.canEdit ? 'Tambahkan patung pertama beserta foto dan stok awalnya.' : 'Data patung belum diisi oleh bagian Inventory.'}
                  action={
                    perm.canEdit && (
                      <Button onClick={on.create}>
                        <Plus className="size-4" aria-hidden="true" /> Tambah patung
                      </Button>
                    )
                  }
                />
              </Card>
            );
          }
          const query = q.trim().toLowerCase();
          const rows = list.filter((p) => matches(p, query));
          const totalStok = rows.reduce((s, p) => s + p.stok, 0);
          return (
            <>
              <p className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-500">
                <span>
                  Jenis: <strong className="font-semibold text-slate-900 tabular-nums">{angka(rows.length)}</strong>
                </span>
                <span>
                  Total stok: <strong className="font-semibold text-slate-900 tabular-nums">{angka(totalStok)} unit</strong>
                </span>
                {perm.showPrice && (
                  <span>
                    Nilai stok (harga jual):{' '}
                    <strong className="font-semibold text-slate-900 tabular-nums">{rupiah(rows.reduce((s, p) => s + p.stok * p.harga, 0))}</strong>
                  </span>
                )}
              </p>
              {rows.length === 0 ? (
                <Card>
                  <EmptyState title="Tidak ada patung yang cocok" description="Coba kata kunci lain." />
                </Card>
              ) : view === 'kartu' ? (
                <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {rows.map((p) => (
                    <PatungCard key={p.id} patung={p} perm={perm} on={on} />
                  ))}
                </ul>
              ) : (
                <PatungTable rows={rows} perm={perm} on={on} />
              )}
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
