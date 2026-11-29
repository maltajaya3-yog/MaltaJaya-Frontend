// Halaman Kelola Akun (Owner & Manajer): daftar akun per role, tambah, ubah, hapus, reset password.

import { useState } from 'react';
import { Plus, Search, UsersRound } from 'lucide-react';
import { ROLE_LABEL, ROLES } from '../config/roles';
import { useAuth } from '../context/AuthContext';
import { useDebounced } from '../hooks/useDebounced';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { cx } from '../lib/cx';
import { AsyncContent, Button, Card, EmptyState, Input, PageHeader, Pagination, Tabs } from '../components/ui';
import { AkunFormModal } from '../features/akun/AkunFormModal';
import { AkunTable } from '../features/akun/AkunTable';
import { HapusAkunDialog } from '../features/akun/HapusAkunDialog';

const ROLE_ORDER = [ROLES.OWNER_MANAGER, ROLES.INVENTORY, ROLES.PRODUKSI, ROLES.QC];
const STATUS = [
  { value: 'all', label: 'Semua' },
  { value: 'active', label: 'Aktif' },
  { value: 'inactive', label: 'Nonaktif' },
];

export default function Akun() {
  const { user } = useAuth();
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('all');
  const [q, setQ] = useState('');
  const query = useDebounced(q.trim(), 300);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [dialog, setDialog] = useState(null); // { type: 'form' | 'delete', akun? }

  const resource = useResource(() => api.akun.list({ role, status, q: query, page, limit }), [role, status, query, page, limit]);
  const perRole = resource.data?.perRole ?? {};
  const totalSemua = Object.values(perRole).reduce((s, n) => s + n, 0);

  // Setiap filter berubah, kembali ke halaman 1.
  const withReset = (setter) => (value) => {
    setter(value);
    setPage(1);
  };
  const close = () => setDialog(null);
  const closeAndReload = () => {
    setDialog(null);
    resource.reload();
  };

  return (
    <>
      <PageHeader
        title="Kelola akun"
        description="Atur akun login karyawan untuk setiap bagian. Karyawan masuk memakai email dan password."
        actions={
          <Button onClick={() => setDialog({ type: 'form', akun: null })}>
            <Plus className="size-4" aria-hidden="true" /> Tambah akun
          </Button>
        }
      />

      <Tabs
        label="Filter role"
        value={role}
        onChange={withReset(setRole)}
        tabs={[{ value: '', label: 'Semua', count: resource.data ? totalSemua : undefined }, ...ROLE_ORDER.map((r) => ({ value: r, label: ROLE_LABEL[r], count: resource.data ? perRole[r] ?? 0 : undefined }))]}
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
            <Input aria-label="Cari akun" placeholder="Cari nama atau email" value={q} onChange={(e) => withReset(setQ)(e.target.value)} className="pl-9" maxLength={60} />
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5" role="group" aria-label="Filter status">
            {STATUS.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => withReset(setStatus)(s.value)}
                aria-pressed={status === s.value}
                className={cx(
                  'rounded-md px-3 py-1.5 text-xs font-medium transition-colors',
                  status === s.value ? 'bg-white text-brand-800 shadow-sm ring-1 ring-slate-200' : 'text-slate-600 hover:text-slate-900',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <AsyncContent resource={resource}>
          {(data) =>
            data.rows.length === 0 ? (
              <EmptyState
                icon={UsersRound}
                title={query || role || status !== 'all' ? 'Tidak ada akun yang cocok' : 'Belum ada akun'}
                description={query || role || status !== 'all' ? 'Coba ubah filter atau kata kunci.' : 'Tambahkan akun untuk setiap bagian.'}
                action={
                  role && !query && (
                    <Button onClick={() => setDialog({ type: 'form', akun: null })}>
                      <Plus className="size-4" aria-hidden="true" /> Tambah akun {ROLE_LABEL[role]}
                    </Button>
                  )
                }
              />
            ) : (
              <>
                <div className={cx('transition-opacity', resource.loading && 'pointer-events-none opacity-50')} aria-busy={resource.loading}>
                  <AkunTable rows={data.rows} selfId={user.id} onEdit={(akun) => setDialog({ type: 'form', akun })} onDelete={(akun) => setDialog({ type: 'delete', akun })} />
                </div>
                <div className="border-t border-slate-100 px-5 py-3">
                  <Pagination
                    page={data.page}
                    totalPages={data.totalPages}
                    total={data.total}
                    limit={data.limit}
                    disabled={resource.loading}
                    onPageChange={setPage}
                    onLimitChange={withReset(setLimit)}
                  />
                </div>
              </>
            )
          }
        </AsyncContent>
      </Card>

      {dialog?.type === 'form' && (
        <AkunFormModal
          key={dialog.akun?.id ?? 'baru'}
          initial={dialog.akun}
          defaultRole={role || undefined}
          isSelf={dialog.akun?.id === user.id}
          onClose={close}
          onSaved={closeAndReload}
        />
      )}
      {dialog?.type === 'delete' && <HapusAkunDialog akun={dialog.akun} onClose={close} onDone={closeAndReload} />}
    </>
  );
}
