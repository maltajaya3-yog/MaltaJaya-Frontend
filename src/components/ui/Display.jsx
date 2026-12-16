import { useEffect, useRef, useState } from 'react';
import * as RadixTabs from '@radix-ui/react-tabs';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CircleAlert, CircleCheck, Info, RefreshCw, TriangleAlert, WifiOff } from 'lucide-react';
import { cx } from '../../lib/cx';
import { Button } from './Button';
import { Skeleton, Spinner } from './Spinner';

/** `back`: { to, label } -> tautan kembali kecil di kiri, tepat di bawah judul. */
export function PageHeader({ title, description, actions, back }) {
  return (
    <div className="mb-6 flex flex-col gap-3 pb-1 sm:flex-row sm:items-end sm:justify-between print:hidden">
      <div>
        <h1 className="display text-[clamp(1.75rem,2.6vw,2.25rem)] text-ink">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-slate-500">{description}</p>}
        {back && (
          <Link to={back.to} className="group mt-2 inline-flex items-center gap-1.5 text-sm text-slate-600 transition-colors hover:text-ink">
            <ArrowLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" /> {back.label}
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
        <div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4 pb-2">
          {title && <h2 className="text-sm font-semibold text-slate-800">{title}</h2>}
          {actions}
        </div>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  );
}

const STAT_ICON_TONES = {
  default: 'bg-gold-soft/25 text-bronze',
  danger: 'bg-red-50 text-red-600',
  success: 'bg-emerald-50 text-emerald-600',
  warning: 'bg-amber-50 text-amber-700',
};

/**
 * Kartu angka ringkas. Opsional: `icon` (komponen lucide), `trend` ({ value: teks, up: boolean|null })
 * dan `to` (tautan detail).
 */
export function StatCard({ label, value, note, tone = 'default', icon: Icon, trend, to }) {
  const toneCls = { default: 'text-slate-900', danger: 'text-red-700', success: 'text-emerald-700', warning: 'text-amber-800' }[tone];
  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-medium text-slate-500">{label}</p>
        {Icon && (
          <span className={cx('hidden size-8 shrink-0 items-center justify-center rounded-ctl sm:flex', STAT_ICON_TONES[tone] ?? STAT_ICON_TONES.default)} aria-hidden="true">
            <Icon className="size-4" />
          </span>
        )}
      </div>
      <p className={cx('text-lg font-bold tracking-tight tabular-nums break-words sm:text-2xl', Icon ? 'mt-1 sm:-mt-1' : 'mt-1.5', toneCls)}>{value}</p>
      {(note || trend) && (
        <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-slate-500">
          {trend && (
            <span
              className={cx(
                'inline-flex items-center rounded px-1.5 py-0.5 font-medium tabular-nums',
                trend.up === true && 'bg-emerald-50 text-emerald-700',
                trend.up === false && 'bg-red-50 text-red-700',
                trend.up == null && 'bg-slate-100 text-slate-600',
              )}
            >
              {trend.value}
            </span>
          )}
          {note}
        </p>
      )}
    </>
  );
  if (to) {
    return (
      <Link to={to} className="card block px-4 py-4 transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-[0_2px_4px_rgb(122_86_12/0.06),0_18px_40px_-18px_rgb(15_34_39/0.26)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink motion-reduce:hover:translate-y-0 sm:px-5">
        {body}
      </Link>
    );
  }
  return <div className="card px-4 py-4 sm:px-5">{body}</div>;
}

/** Bagian bawah kartu tabel: tempat pagination, dipisah garis tipis. */
export function CardFooter({ children }) {
  return <div className="px-5 py-3">{children}</div>;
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
    <span className={cx('inline-flex items-center rounded-chip px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-transparent ring-inset', BADGE_TONES[tone])}>
      {children}
    </span>
  );
}

const SKELETON_WIDTHS = ['w-full', 'w-11/12', 'w-4/5', 'w-full', 'w-3/4', 'w-5/6'];

/** Status memuat: pemutar kecil + kerangka baris, bukan sekadar teks "Memuat". */
export function Loading({ label = 'Memuat data…', rows = 4 }) {
  return (
    <div className="mj-fade-up px-1 py-6" role="status" aria-live="polite">
      <div className="flex items-center gap-2.5 text-sm text-slate-500">
        <Spinner className="size-4 text-bronze" />
        <span>{label}</span>
      </div>
      <div className="mt-5 space-y-2.5" aria-hidden="true">
        {Array.from({ length: rows }, (_, i) => (
          <Skeleton key={i} className={cx('h-10', SKELETON_WIDTHS[i % SKELETON_WIDTHS.length])} />
        ))}
      </div>
    </div>
  );
}

function isNetworkError(error) {
  const msg = String(error?.message || '').toLowerCase();
  return error?.status === 0 || error?.name === 'TypeError' || msg.includes('fetch') || msg.includes('network') || msg.includes('jaringan');
}

/** Status galat: ikon bernada, judul jelas, penjelasan, dan tombol coba lagi. */
export function ErrorState({ error, onRetry, title }) {
  const offline = isNetworkError(error);
  const Icon = offline ? WifiOff : TriangleAlert;
  return (
    <div className="mj-fade-up mx-auto flex max-w-md flex-col items-center px-4 py-14 text-center" role="alert">
      <div className="mb-5 flex size-14 items-center justify-center rounded-card bg-red-50 text-red-700">
        <Icon className="size-6" aria-hidden="true" />
      </div>
      <p className="display text-[1.5rem] text-ink">
        {title || (offline ? 'Tidak dapat terhubung ke server' : 'Data belum bisa dimuat')}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-slate-500">
        {offline
          ? 'Periksa koneksi internet atau pastikan server sistem sedang berjalan, lalu coba lagi.'
          : error?.message || 'Terjadi kesalahan saat mengambil data.'}
      </p>
      {onRetry && (
        <Button variant="secondary" className="mt-6" onClick={onRetry}>
          <RefreshCw className="size-4" aria-hidden="true" /> Coba lagi
        </Button>
      )}
    </div>
  );
}

export function EmptyState({ title, description, action, icon: Icon }) {
  return (
    <div className="mj-fade-up flex flex-col items-center px-4 py-12 text-center">
      {Icon && (
        <div className="mb-4 flex size-14 items-center justify-center rounded-card bg-gold-soft/25 text-bronze">
          <Icon className="size-6" aria-hidden="true" />
        </div>
      )}
      <p className="text-[17px] font-medium tracking-[-0.01em] text-ink">{title}</p>
      {description && <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-slate-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

/** Pembungkus status muat/error yang dipakai di hampir semua halaman. */
export function AsyncContent({ resource, children }) {
  if (resource.error && !resource.data) return <ErrorState error={resource.error} onRetry={resource.reload} />;
  if (!resource.data) return <Loading />;
  return children(resource.data);
}

// Navigasi panah kiri/kanan, Home/End, dan atribut aria dari Radix Tabs; tampilan tetap milik kita.
export function Tabs({ tabs, value, onChange, label }) {
  return (
    <RadixTabs.Root value={value} onValueChange={onChange} activationMode="manual">
      <RadixTabs.List aria-label={label} className="mb-5 inline-flex border border-ink/10 max-w-full gap-1 overflow-x-auto rounded-shell bg-card p-1 print:hidden">
      {tabs.map((t) => (
        <RadixTabs.Trigger
          key={t.value}
          value={t.value}
          className={cx(
            'btn-press rounded-ctl px-3.5 py-1.5 text-sm font-medium whitespace-nowrap',
            value === t.value ? 'bg-ink text-alabaster' : 'text-slate-600 hover:bg-ink/[0.05] hover:text-ink',
          )}
        >
          {t.label}
          {t.count !== undefined && <span className={cx('ml-1.5 rounded px-1.5 text-xs tabular-nums', value === t.value ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600')}>{t.count}</span>}
        </RadixTabs.Trigger>
      ))}
      </RadixTabs.List>
    </RadixTabs.Root>
  );
}

/**
 * Pembungkus tabel yang bisa digeser ke samping. Bila tabel lebih lebar dari layar (umumnya di HP),
 * muncul petunjuk "geser" dan bayangan di tepi yang masih punya kolom tersembunyi.
 */
export function TableWrap({ children }) {
  const ref = useRef(null);
  const [edge, setEdge] = useState({ overflow: false, left: false, right: false });

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const next = { overflow: max > 1, left: el.scrollLeft > 1, right: el.scrollLeft < max - 1 };
      setEdge((prev) =>
        prev.overflow === next.overflow && prev.left === next.left && prev.right === next.right ? prev : next,
      );
    };
    update();
    el.addEventListener('scroll', update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => {
      el.removeEventListener('scroll', update);
      ro.disconnect();
    };
  }, []);

  return (
    <div>
      {edge.overflow && (
        <p className="flex items-center gap-1 px-5 pb-2 text-xs text-slate-500 print:hidden" aria-hidden="true">
          Geser tabel untuk melihat kolom lain <ArrowRight className="size-3" />
        </p>
      )}
      <div className="relative">
        {/* `relative` agar teks sr-only (position: absolute) di header ikut terpotong
            area scroll dan tidak melebarkan halaman di layar sempit. */}
        <div
          ref={ref}
          className="relative overflow-x-auto overscroll-x-contain"
          {...(edge.overflow && { tabIndex: 0, role: 'region', 'aria-label': 'Tabel, dapat digeser ke samping' })}
        >
          {children}
        </div>
        <div
          aria-hidden="true"
          className={cx(
            'pointer-events-none absolute inset-y-0 left-0 w-6 bg-gradient-to-r from-ink/10 to-transparent transition-opacity print:hidden',
            edge.left ? 'opacity-100' : 'opacity-0',
          )}
        />
        <div
          aria-hidden="true"
          className={cx(
            'pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-ink/10 to-transparent transition-opacity print:hidden',
            edge.right ? 'opacity-100' : 'opacity-0',
          )}
        />
      </div>
    </div>
  );
}

const NOTICE = {
  info: { cls: 'bg-sky-50 text-sky-900', icon: Info, iconCls: 'text-sky-600' },
  success: { cls: 'bg-emerald-50 text-emerald-900', icon: CircleCheck, iconCls: 'text-emerald-600' },
  warning: { cls: 'bg-amber-50 text-amber-900', icon: TriangleAlert, iconCls: 'text-amber-700' },
  danger: { cls: 'bg-red-50 text-red-900', icon: CircleAlert, iconCls: 'text-red-600' },
};

/** Pemberitahuan sebaris dengan ikon nada; `role="alert"` untuk nada bahaya. */
export function Notice({ tone = 'info', title, className, children }) {
  const t = NOTICE[tone] ?? NOTICE.info;
  const Icon = t.icon;
  return (
    <div
      className={cx('mj-fade-up flex gap-3 rounded-ctl px-4 py-3 text-sm leading-relaxed', t.cls, className)}
      role={tone === 'danger' ? 'alert' : undefined}
    >
      <Icon className={cx('mt-0.5 size-4 shrink-0', t.iconCls)} aria-hidden="true" />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}
