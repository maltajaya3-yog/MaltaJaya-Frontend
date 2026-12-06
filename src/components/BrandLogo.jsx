import { Link } from 'react-router-dom';
import { cx } from '../lib/cx';

/** Logo Maltajaya (ikon "M" + wordmark). Dipakai di halaman depan dan login. */
export default function BrandLogo({ to = '/sistem', className }) {
  return (
    <Link to={to} className={cx('inline-flex items-center gap-2.5', className)} aria-label="Maltajaya, ke halaman sistem internal">
      <span className="flex size-10 items-center justify-center rounded-xl bg-brand-700 text-brand-50 shadow-sm" aria-hidden="true">
        <svg viewBox="0 0 32 32" className="size-6">
          <path d="M8 23V9l8 9 8-9v14" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="text-xl font-extrabold tracking-tight text-slate-900">
        MALTA<span className="font-semibold text-brand-700">JAYA</span>
      </span>
    </Link>
  );
}
