import { ROLE_LABEL } from '../../config/roles';
import { cx } from '../../lib/cx';

const ROLE_STYLE = {
  owner_manager: 'bg-brand-50 text-brand-800 ring-brand-200',
  inventory: 'bg-sky-50 text-sky-800 ring-sky-200',
  produksi: 'bg-amber-50 text-amber-800 ring-amber-200',
  qc: 'bg-emerald-50 text-emerald-800 ring-emerald-200',
};

export function RoleBadge({ role }) {
  return (
    <span className={cx('inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset', ROLE_STYLE[role] ?? 'bg-slate-100 text-slate-700 ring-slate-200')}>
      {ROLE_LABEL[role] ?? role}
    </span>
  );
}
