import { useEffect, useId, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { cx } from '../../lib/cx';
import { waLink } from '../../config/company';
import { MaltaLogo, WhatsAppIcon } from './primitives';

export const NAV = [
  { href: '#jalur', label: 'Layanan' },
  { href: '#koleksi', label: 'Koleksi' },
  { href: '#pengerjaan', label: 'Pengerjaan' },
  { href: '#custom', label: 'Gereja & custom' },
  { href: '#tanya-jawab', label: 'Tanya jawab' },
];

const CONTACT_MESSAGE = 'Halo Admin Maltajaya, saya ingin bertanya tentang produk Maltajaya.';

/**
 * Kepala situs terbelah: logo dan kontak menempel di pojok atas (sejajar margin konten),
 * sedangkan navigasi bagian halaman melayang di bawah layar.
 */
export default function SiteHeader() {
  const [onDark, setOnDark] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeHash, setActiveHash] = useState('');
  const menuId = useId();

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      // Warna logo & kontak mengikuti bidang yang sedang berada di bawah pojok atas layar.
      const probe = 36;
      const dark = [...document.querySelectorAll('[data-surface="dark"]')].some((el) => {
        const r = el.getBoundingClientRect();
        return r.top <= probe && r.bottom >= probe;
      });
      setOnDark(dark);

      let current = '';
      for (const item of NAV) {
        const el = document.querySelector(item.href);
        if (el && el.getBoundingClientRect().top <= window.innerHeight * 0.4) current = item.href;
      }
      setActiveHash(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <>
      {/* Pojok atas: hanya logo dan kontak, tanpa latar, sejajar margin teks di bawahnya. */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40">
        {/* Di layar kecil, gradasi tipis menjaga logo tetap terbaca di atas teks yang lewat di belakangnya. */}
        <div
          className={cx(
            'absolute inset-x-0 top-0 h-24 bg-linear-to-b to-transparent transition-colors duration-300 lg:hidden',
            onDark ? 'from-night/90' : 'from-alabaster/95',
          )}
          aria-hidden="true"
        />
        <div className="relative mx-auto flex h-20 max-w-[86rem] items-center justify-between px-5 sm:px-8 lg:h-24 lg:px-12">
          <MaltaLogo tone={onDark ? 'gold' : 'ink'} className="pointer-events-auto h-7 lg:h-8" />
          <a
            href={waLink(CONTACT_MESSAGE)}
            target="_blank"
            rel="noopener noreferrer"
            className={cx(
              'btn-press pointer-events-auto inline-flex min-h-11 items-center gap-2 rounded-ctl border px-4 text-sm font-medium backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2',
              onDark
                ? 'border-alabaster/30 bg-night/20 text-alabaster hover:border-alabaster hover:bg-alabaster hover:text-ink focus-visible:outline-gold-soft'
                : 'border-ink/20 bg-alabaster/60 text-ink hover:border-ink hover:bg-ink hover:text-alabaster focus-visible:outline-ink',
            )}
          >
            <WhatsAppIcon className="size-4" />
            <span>Hubungi admin</span>
            <span className="sr-only">(WhatsApp, tab baru)</span>
          </a>
        </div>
      </header>

      {/* Navigasi bawah melayang. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 flex flex-col items-center px-4 sm:bottom-6">
        <div
          id={menuId}
          hidden={!menuOpen}
          className="drawer-up nav-floating pointer-events-auto mb-2 w-full max-w-sm rounded-card bg-paper/95 p-3 backdrop-blur-xl lg:hidden"
        >
          <nav aria-label="Navigasi seluler">
            <ul>
              {NAV.map((n) => {
                const isActive = activeHash === n.href;
                return (
                  <li key={n.href}>
                    <a
                      href={n.href}
                      aria-current={isActive ? 'location' : undefined}
                      onClick={() => setMenuOpen(false)}
                      className={cx(
                        'flex min-h-12 items-center justify-between rounded-ctl px-3 text-[1.35rem] font-light tracking-[-0.03em] text-ink',
                        isActive && 'bg-ink/[0.06]',
                      )}
                    >
                      <span>{n.label}</span>
                      {isActive && <span className="size-1.5 rounded-full bg-bronze" aria-hidden="true" />}
                    </a>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>

        <nav
          aria-label="Navigasi utama"
          className="nav-frost pointer-events-auto flex items-center gap-0.5 rounded-shell p-1.5"
        >
          <div className="hidden items-center gap-0.5 lg:flex">
            {NAV.map((n) => {
              const isActive = activeHash === n.href;
              return (
                <a
                  key={n.href}
                  href={n.href}
                  aria-current={isActive ? 'location' : undefined}
                  className={cx(
                    'btn-press inline-flex min-h-11 items-center rounded-ctl px-4 text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
                    isActive ? 'bg-ink text-alabaster' : 'text-ink hover:bg-ink/[0.08]',
                  )}
                >
                  {n.label}
                </a>
              );
            })}
          </div>
          <button
            type="button"
            className="btn-press inline-flex min-h-11 items-center gap-2 rounded-ctl px-4 text-sm font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink lg:hidden"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="size-[18px]" aria-hidden="true" /> : <Menu className="size-[18px]" aria-hidden="true" />}
            <span>{menuOpen ? 'Tutup' : 'Menu'}</span>
          </button>
        </nav>
      </div>
    </>
  );
}
