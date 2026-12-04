import { Link } from 'react-router-dom';
import { ArrowLeft, CircleAlert, LoaderCircle, RefreshCw } from 'lucide-react';
import { cx } from '../../lib/cx';
import { Button } from './Button';

/** `back`: { to, label } -> tautan kembali kecil di kiri, tepat di bawah judul. */
export function PageHeader({ title, description, actions, back }) {
  return (
    <div className="mb-6 flex flex-col gap-3 border-b border-slate-200/80 pb-5 sm:flex-row sm:items-end sm:justify-between print:hidden">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>}
        {back && (
          <Link to={back.to} className="mt-2 inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-brand-700">
            <ArrowLeft className="size-4" aria-hidden="true" /> {back.label}
          </Link>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, actions, className, bodyClassName, children }) {
  return (
    <section className={cx('card', className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-5 py-3.5">
          {title && <h2 className="text-sm font-semibold text-slate-800">{title}</h2>}
          {actions}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

export function StatCard({ label, value, note, tone = 'default' }) {
  const toneCls = { default: 'text-slate-900', danger: 'text-red-700', success: 'text-emerald-700' }[tone];
  return (
    <div className="card px-5 py-4">
      <p className="text-xs font-medium text-slate-500">{label}</p>
      <p className={cx('mt-1.5 text-2xl font-bold tracking-tight tabular-nums', toneCls)}>{value}</p>
      {note && <p className="mt-0.5 text-xs text-slate-500">{note}</p>}
    </div>
  );
}

const BADGE_TONES = {
  neutral: 'bg-slate-100 text-slate-700',
  brand: 'bg-brand-100 text-brand-800',
  success: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  warning: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  danger: 'bg-red-50 text-red-700 ring-red-600/20',
  info: 'bg-sky-50 text-sky-700 ring-sky-600/20',
};

export function Badge({ tone = 'neutral', children }) {
  return (
    <span className={cx('inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-transparent ring-inset', BADGE_TONES[tone])}>
      {children}
    </span>
  );
}

export function Loading({ label = 'Memuat data…' }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500" role="status">
      <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
      {label}
    </div>
  );
}

export function ErrorState({ error, onRetry }) {
  return (
    <div className="flex flex-col items-center gap-3 py-12 text-center" role="alert">
      <CircleAlert className="size-6 text-red-500" aria-hidden="true" />
      <p className="text-sm text-slate-700">{error?.message || 'Gagal memuat data.'}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <RefreshCw className="size-3.5" aria-hidden="true" /> Coba lagi
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ title, description, action, icon: Icon }) {
  return (
    <div className="flex flex-col items-center gap-1 px-4 py-10 text-center">
      {Icon && (
        <div className="mb-2 flex size-12 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <Icon className="size-6" aria-hidden="true" />
        </div>
      )}
      <p className="text-sm font-medium text-slate-700">{title}</p>
      {description && <p className="max-w-sm text-sm text-slate-500">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

/** Pembungkus status muat/error yang dipakai di hampir semua halaman. */
export function AsyncContent({ resource, children }) {
  if (resource.error && !resource.data) return <ErrorState error={resource.error} onRetry={resource.reload} />;
  if (!resource.data) return <Loading />;
  return children(resource.data);
}

export function Tabs({ tabs, value, onChange, label }) {
  return (
    <div role="tablist" aria-label={label} className="mb-5 inline-flex max-w-full gap-1 overflow-x-auto rounded-xl border border-slate-200/80 bg-white p-1 print:hidden">
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cx(
            'rounded-lg px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors',
            value === t.value ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
          )}
        >
          {t.label}
          {t.count !== undefined && <span className={cx('ml-1.5 rounded px-1.5 text-xs tabular-nums', value === t.value ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600')}>{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function TableWrap({ children }) {
  // `relative` agar teks sr-only (position: absolute) di header ikut terpotong
  // area scroll dan tidak melebarkan halaman di layar sempit.
  return <div className="relative overflow-x-auto">{children}</div>;
}

export function Notice({ tone = 'info', children }) {
  const cls = {
    info: 'border-sky-200 bg-sky-50 text-sky-900',
    warning: 'border-amber-200 bg-amber-50 text-amber-900',
    danger: 'border-red-200 bg-red-50 text-red-900',
  }[tone];
  return <div className={cx('rounded-lg border px-3.5 py-2.5 text-sm', cls)}>{children}</div>;
}
