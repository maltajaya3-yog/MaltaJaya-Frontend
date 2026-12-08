import { Link } from 'react-router-dom';
import { cx } from '../lib/cx';

const LOGO = {
  ink: '/brand/maltajaya-logo-ink-1000.webp',
  gold: '/brand/maltajaya-logo-1000.webp',
};

/**
 * Logo resmi Maltajaya (wordmark "Maltajaya" sesuai Logo Guideline, aset dari situs perusahaan).
 * variant: ink (bawaan, hitam untuk latar terang) atau gold (gradasi emas).
 */
export function BrandWordmark({ variant = 'ink', className }) {
  return <img src={LOGO[variant] ?? LOGO.ink} alt="Maltajaya" width={1000} height={217} className={cx('h-8 w-auto select-none', className)} draggable={false} />;
}

/** Logo yang bisa diklik. Dipakai di halaman sistem (/sistem) dan login. */
export default function BrandLogo({ to = '/', variant, className }) {
  return (
    <Link to={to} className={cx('inline-flex items-center', className)} aria-label="Maltajaya, ke halaman depan">
      <BrandWordmark variant={variant} />
    </Link>
  );
}
