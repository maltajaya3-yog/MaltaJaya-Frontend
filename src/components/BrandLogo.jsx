import { Link } from 'react-router-dom';
import { cx } from '../lib/cx';

const LOGO = {
  navy: '/brand/logo-navy.png',
  gold: '/brand/logo-gold.png',
  black: '/brand/logo-black.png',
  white: '/brand/logo-white.png',
};

/**
 * Logo resmi Maltajaya (wordmark "Maltajaya" sesuai Logo Guideline).
 * variant: navy (bawaan, serasi dengan tema aplikasi), gold (warna asli guideline), black (latar terang satu warna), white (latar gelap satu warna).
 */
export function BrandWordmark({ variant = 'navy', className }) {
  return <img src={LOGO[variant] ?? LOGO.navy} alt="Maltajaya" width={1200} height={260} className={cx('h-8 w-auto select-none', className)} draggable={false} />;
}

/** Logo yang bisa diklik ke halaman depan. Dipakai di halaman depan dan login. */
export default function BrandLogo({ to = '/', variant, className }) {
  return (
    <Link to={to} className={cx('inline-flex items-center', className)} aria-label="Maltajaya, ke halaman depan">
      <BrandWordmark variant={variant} />
    </Link>
  );
}
