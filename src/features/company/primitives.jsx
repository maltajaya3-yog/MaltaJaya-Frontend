import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { cx } from '../../lib/cx';

/** Wordmark resmi Maltajaya. `tone="ink"` (hitam, default) untuk latar terang, `tone="gold"` untuk latar gelap. */
export function MaltaLogo({ className, to = '/', tone = 'ink' }) {
  return (
    <Link to={to} className={cx('btn-press inline-flex shrink-0 items-center rounded-chip', className)} aria-label="Maltajaya, ke halaman utama">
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

/** Elemen muncul halus saat masuk layar. */
export function Reveal({ as: Tag = 'div', delay = 0, className, children, ...rest }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) {
      el.setAttribute('data-in', '');
      return undefined;
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          el.setAttribute('data-in', '');
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  useEffect(() => {
    if (ref.current && delay) ref.current.style.setProperty('--reveal-delay', `${delay}ms`);
  }, [delay]);
  return (
    <Tag ref={ref} className={cx('reveal', className)} {...rest}>
      {children}
    </Tag>
  );
}

/** Siluet figur berkerudung, dipakai di plat pengganti foto. */
function NicheFigure({ dark }) {
  return (
    <svg viewBox="0 0 100 210" className="absolute inset-x-0 bottom-[6%] mx-auto h-[72%] w-auto" aria-hidden="true">
      <defs>
        <linearGradient id={dark ? 'fig-d' : 'fig-l'} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={dark ? '#e2c07a' : '#fffaf0'} stopOpacity={dark ? 0.32 : 0.75} />
          <stop offset="1" stopColor={dark ? '#e2c07a' : '#fffaf0'} stopOpacity={dark ? 0.06 : 0.12} />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${dark ? 'fig-d' : 'fig-l'})`}
        d="M50 16c-10 0-17 8-17 18 0 5 1.5 9 4 12.5C27 52 20 66 18 86l-7 104h78l-7-104c-2-20-9-34-19-39.5 2.5-3.5 4-7.5 4-12.5 0-10-7-18-17-18z"
      />
      <rect x="6" y="192" width="88" height="8" rx="1" fill={dark ? '#e2c07a' : '#fffaf0'} opacity={dark ? 0.14 : 0.35} />
    </svg>
  );
}

/**
 * Bingkai foto. Bila `media.src` kosong, tampil plat bernada hangat dengan siluet patung
 * sebagai penanda posisi foto asli.
 */
export function Plate({ media, shape = 'niche', dark = false, className, figure = true, sizes, priority = false }) {
  const shapeClass = shape === 'niche' ? 'rounded-card' : 'rounded-[16px]';
  // Foto dicari di public/media/. Bila belum ada (atau gagal dimuat), tampil plat pengganti.
  const [failed, setFailed] = useState(false);
  const showPhoto = Boolean(media?.src) && !failed;
  return (
    <figure className={cx('group relative isolate overflow-hidden', shapeClass, className)}>
      {/* Plat selalu ada di bawah, jadi tidak ada area kosong selama foto dimuat. */}
      <div
        className={cx('plate-zoom grain absolute inset-0', dark ? 'plate-dark' : 'plate')}
        role={showPhoto ? undefined : 'img'}
        aria-label={showPhoto ? undefined : media?.alt}
        aria-hidden={showPhoto ? true : undefined}
      >
        {figure && <NicheFigure dark={dark} />}
      </div>
      {showPhoto && (
        <img
          src={media.src}
          alt={media.alt}
          sizes={sizes}
          loading={priority ? 'eager' : 'lazy'}
          fetchPriority={priority ? 'high' : undefined}
          decoding="async"
          onError={() => setFailed(true)}
          className="plate-zoom absolute inset-0 size-full object-cover"
        />
      )}
      {media?.caption && (
        <figcaption
          className={cx(
            'absolute bottom-3 left-3 z-10 rounded-chip px-2.5 py-1 text-xs backdrop-blur-sm',
            dark ? 'bg-black/35 text-alabaster' : 'bg-paper/80 text-ink-soft',
          )}
        >
          {media.caption}
        </figcaption>
      )}
    </figure>
  );
}


const BTN_BASE =
  'btn-press inline-flex min-h-12 items-center justify-center gap-2.5 rounded-ctl px-6 text-[15px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-3';

export const btn = {
  /** Aksi utama: isian gradasi emas, teks teal gelap (kontras 5,4:1 di titik tergelap). */
  primary: cx(BTN_BASE, 'gold-fill text-ink shadow-[0_10px_30px_-12px_rgb(184_141_53/0.7),inset_0_1px_0_rgb(255_255_255/0.45)] focus-visible:outline-gold-deep'),
  dark: cx(BTN_BASE, 'bg-ink text-alabaster hover:bg-night-2 focus-visible:outline-ink'),
  ghost: cx(BTN_BASE, 'border border-ink/20 text-ink hover:border-ink/45 hover:bg-ink/[0.03] focus-visible:outline-ink'),
  ghostDark: cx(BTN_BASE, 'border border-alabaster/25 text-alabaster hover:border-gold-soft/60 hover:bg-white/[0.04] focus-visible:outline-gold-soft'),
};

/** Ikon WhatsApp sederhana (lucide tidak menyediakan logo merek). */
export function WhatsAppIcon({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" fill="currentColor">
      <path d="M12 2.2A9.8 9.8 0 0 0 3.6 17l-1.3 4.8 4.9-1.3A9.8 9.8 0 1 0 12 2.2Zm0 17.8a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 20Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8.9c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 4.9 4.9 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6a2.6 2.6 0 0 0 1.7-1.2 2.1 2.1 0 0 0 .2-1.2c-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}
