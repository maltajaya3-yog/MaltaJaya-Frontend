import { Pencil, Trash2 } from 'lucide-react';
import { initials } from '../../lib/initials';
import { cx } from '../../lib/cx';
import { tanggal } from '../../lib/format';
import { toISO } from '../../lib/date';
import { Button, TableWrap } from '../../components/ui';
import { RoleBadge } from './RoleBadge';

const waktuFmt = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const AVATAR = {
  owner_manager: 'bg-brand-100 text-brand-800',
  inventory: 'bg-sky-100 text-sky-800',
  produksi: 'bg-amber-100 text-amber-800',
  qc: 'bg-emerald-100 text-emerald-800',
};

/** Tabel akun. `selfId` = akun yang sedang login (tidak bisa dihapus dari sini). */
export function AkunTable({ rows, selfId, onEdit, onDelete }) {
  return (
    <TableWrap>
      <table className="tbl">
        <thead>
          <tr>
            <th>Karyawan</th>
            <th>Role</th>
            <th>Status</th>
            <th>Login terakhir</th>
            <th>Dibuat</th>
            <th className="w-0" />
          </tr>
        </thead>
        <tbody>
          {rows.map((a) => {
            const isSelf = a.id === selfId;
            return (
              <tr key={a.id} className={cx('transition-colors hover:bg-slate-50/80', !a.aktif && 'text-slate-400')}>
                <td>
                  <div className="flex items-center gap-3">
                    <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold', a.aktif ? AVATAR[a.role] : 'bg-slate-100 text-slate-400')} aria-hidden="true">
                      {initials(a.nama) || '?'}
                    </span>
                    <div className="min-w-0">
                      <p className={cx('flex items-center gap-1.5 font-medium', a.aktif ? 'text-slate-900' : 'text-slate-500')}>
                        <span className="truncate">{a.nama}</span>
                        {isSelf && <span className="rounded bg-brand-700 px-1.5 py-px text-[10px] font-semibold text-white">Anda</span>}
                      </p>
                      <p className="truncate text-xs text-slate-500">{a.email}</p>
                    </div>
                  </div>
                </td>
                <td>
                  <RoleBadge role={a.role} />
                </td>
                <td>
                  <span className={cx('inline-flex items-center gap-1.5 text-xs font-medium', a.aktif ? 'text-emerald-700' : 'text-slate-500')}>
                    <span className={cx('size-2 rounded-full', a.aktif ? 'bg-emerald-500' : 'bg-slate-300')} aria-hidden="true" />
                    {a.aktif ? 'Aktif' : 'Nonaktif'}
                  </span>
                </td>
                <td className="whitespace-nowrap text-slate-600">{a.loginTerakhir ? waktuFmt.format(new Date(a.loginTerakhir)) : <span className="text-slate-400">Belum pernah</span>}</td>
                <td className="whitespace-nowrap text-slate-600">{tanggal(toISO(new Date(a.dibuat)))}</td>
                <td>
                  <div className="flex justify-end gap-1">
                    <Button variant="ghost" size="sm" onClick={() => onEdit(a)} aria-label={`Ubah akun ${a.nama}`} title="Ubah / reset password">
                      <Pencil className="size-3.5" aria-hidden="true" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onDelete(a)}
                      disabled={isSelf}
                      aria-label={`Hapus akun ${a.nama}`}
                      title={isSelf ? 'Akun sendiri tidak bisa dihapus' : 'Hapus akun'}
                      className="hover:text-red-600"
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </TableWrap>
  );
}
