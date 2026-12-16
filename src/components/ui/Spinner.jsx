import { cx } from '../../lib/cx';

/** Pemutar kecil: lingkaran tipis dengan busur berputar. Warna busur mengikuti `currentColor`. */
export function Spinner({ className, label }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={cx('mj-spinner shrink-0', className)}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      fill="none"
    >
      <circle cx="12" cy="12" r="9.5" stroke="currentColor" strokeOpacity="0.18" strokeWidth="2" />
      <circle
        className="mj-spinner__arc"
        cx="12"
        cy="12"
        r="9.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Balok kerangka isi saat data sedang dimuat. */
export function Skeleton({ className }) {
  return <span className={cx('mj-skeleton block rounded-ctl', className)} aria-hidden="true" />;
}
