import { useState } from 'react';
import { Link } from 'react-router-dom';
import { cx } from '../../lib/cx';

/** Wordmark resmi Maltajaya. `tone="ink"` (hitam, default) untuk latar terang, `tone="gold"` untuk latar gelap. */
export function MaltaLogo({ className, to = '/', tone = 'ink' }) {
  return (
    <Link
      to={to}
      className={cx(
        'btn-press inline-flex shrink-0 items-center rounded-chip focus-visible:outline-2 focus-visible:outline-offset-3',
        tone === 'gold' ? 'focus-visible:outline-gold-soft' : 'focus-visible:outline-ink',
        className,
      )}
      aria-label="Maltajaya, ke halaman utama"
    >
      <img
        src={tone === 'gold' ? '/brand/maltajaya-logo-1000.webp' : '/brand/maltajaya-logo-ink-1000.webp'}
        alt=""
        width="1000"
        height="217"
        className="h-full w-auto"
        decoding="async"
      />
    </Link>
  );
}

/**
 * Bingkai foto tanpa caption maupun ornamen siluet vektor.
 * Prioritas pemuatan mengikuti pedoman LCP: `fetchPriority="high"` hanya untuk foto hero utama,
 * dan `loading="lazy"` (tanpa atribut fetchpriority) untuk foto di bawah lipatan layar.
 */
export function Plate({ media, dark = false, className, sizes, priority = false }) {
  const [failed, setFailed] = useState(false);
  const showPhoto = Boolean(media?.src) && !failed;
  return (
    <div
      className={cx(
        'group relative isolate overflow-hidden rounded-shell',
        dark ? 'plate-fallback-dark' : 'plate-fallback',
        className,
      )}
      role={showPhoto ? undefined : 'img'}
      aria-label={showPhoto ? undefined : media?.alt}
    >
      {showPhoto && (
        <img
          src={media.src}
          alt={media.alt}
          width={media.width || 1200}
          height={media.height || 900}
          sizes={sizes}
          loading={priority ? undefined : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          onError={() => setFailed(true)}
          className="photo-zoom absolute inset-0 size-full object-cover"
        />
      )}
    </div>
  );
}

const BTN_BASE =
  'btn-press inline-flex min-h-12 items-center justify-center gap-2.5 rounded-ctl px-6 text-[14px] font-medium tracking-[0.005em] focus-visible:outline-2 focus-visible:outline-offset-3';

export const btn = {
  /** Aksi utama di latar terang: tinta cemara padat. */
  primary: cx(BTN_BASE, 'bg-ink text-alabaster hover:bg-night-2 focus-visible:outline-ink'),
  /** Aksi utama di latar gelap: kuningan hangat padat. */
  primaryOnDark: cx(BTN_BASE, 'bg-gold text-ink hover:bg-gold-soft focus-visible:outline-gold-soft'),
  /** Aksi sekunder di latar terang: garis rambut tipis. */
  secondary: cx(BTN_BASE, 'border border-ink/25 text-ink hover:border-ink hover:bg-ink hover:text-alabaster focus-visible:outline-ink'),
  /** Aksi sekunder di latar gelap. */
  secondaryOnDark: cx(BTN_BASE, 'border border-alabaster/30 text-alabaster hover:border-alabaster hover:bg-alabaster hover:text-ink focus-visible:outline-gold-soft'),
  /** Tautan teks bergaris bawah dengan panah. */
  text: 'inline-flex min-h-11 items-center gap-1.5 rounded-chip text-[14px] font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
};

/** Ikon WhatsApp satu warna yang konsisten dengan ketebalan ikon antarmuka. */
export function WhatsAppIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.3 4.8 4.9-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.8a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 20Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}
