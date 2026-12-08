import { useEffect, useId, useState } from 'react';
import { ArrowUpRight, LogIn, Menu, X } from 'lucide-react';
import { Link } from 'react-router-dom';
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
 * Navigasi: menyatu dengan halaman di posisi atas, lalu berubah menjadi "pil" melayang
 * (lebih sempit, kaca buram, bayangan) begitu halaman digulir.
 */
export default function SiteHeader() {
  const [floating, setFloating] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();

  useEffect(() => {
    const onScroll = () => setFloating(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setMenuOpen(false);
    document.addEventListener('keydown', onKey);
    document.documentElement.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.documentElement.style.overflow = '';
    };
  }, [menuOpen]);

  const pill = floating || menuOpen;

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-3 sm:px-5">
      <div
        className={cx(
          'nav-shell pointer-events-auto mx-auto flex items-center justify-between gap-6',
          pill
            ? 'shadow-float mt-3 h-14 max-w-[60rem] rounded-shell bg-paper/80 pr-2 pl-5 backdrop-blur-xl backdrop-saturate-150 sm:pl-6 lg:h-[3.75rem]'
            : 'mt-0 h-16 max-w-[84rem] rounded-shell px-1 sm:px-3 lg:h-20',
        )}
      >
        <MaltaLogo className={cx('nav-logo', pill ? 'h-6' : 'h-7 lg:h-8')} />

        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 text-[14px] text-ink-soft lg:flex">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="rounded-[10px] px-3 py-2 transition-colors duration-300 hover:bg-gold-soft/25 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink">
              {n.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5">
          <Link
            to="/sistem"
            title="Portal internal karyawan"
            aria-label="Portal internal karyawan"
            className="btn-press hidden size-10 items-center justify-center rounded-ctl text-ink-soft transition-colors duration-300 hover:bg-gold-soft/25 hover:text-ink focus-visible:outline-2 focus-visible:outline-ink sm:inline-flex"
          >
            <LogIn className="size-[18px]" aria-hidden="true" />
          </Link>
          <a
            href={waLink(CONTACT_MESSAGE)}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-press gold-fill hidden min-h-10 items-center gap-2 rounded-ctl px-5 text-sm font-semibold text-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-deep sm:inline-flex"
          >
            <WhatsAppIcon className="size-4" />
            Hubungi admin
          </a>
          <button
            type="button"
            className="btn-press inline-flex size-11 items-center justify-center rounded-ctl text-ink hover:bg-ink/5 focus-visible:outline-2 focus-visible:outline-ink lg:hidden"
            aria-expanded={menuOpen}
            aria-controls={menuId}
            aria-label={menuOpen ? 'Tutup menu' : 'Buka menu'}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div
        id={menuId}
        hidden={!menuOpen}
        className="pointer-events-auto mx-auto mt-2 max-h-[calc(100dvh-5.5rem)] max-w-[60rem] overflow-y-auto shadow-float rounded-card bg-paper/95 px-5 pt-2 pb-6 backdrop-blur-xl lg:hidden"
      >
        <nav aria-label="Navigasi utama (seluler)">
          <ul className="divide-y divide-line">
            {NAV.map((n, i) => (
              <li key={n.href}>
                <a
                  href={n.href}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between py-4 font-serif text-[1.75rem] leading-none tracking-tight text-ink"
                >
                  <span>
                    <span className="mr-3 align-middle font-sans text-xs text-stone tabular-nums">0{i + 1}</span>
                    {n.label}
                  </span>
                  <ArrowUpRight className="size-5 text-bronze" aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <a
          href={waLink(CONTACT_MESSAGE)}
          target="_blank"
          rel="noopener noreferrer"
          className="btn-press gold-fill mt-5 flex min-h-12 items-center justify-center gap-2 rounded-ctl text-[15px] font-semibold text-ink"
        >
          <WhatsAppIcon className="size-4" />
          Hubungi admin lewat WhatsApp
        </a>
        <Link
          to="/sistem"
          onClick={() => setMenuOpen(false)}
          className="mt-3 flex min-h-11 items-center justify-center gap-2 rounded-ctl text-sm text-ink-soft hover:bg-ink/5"
        >
          <LogIn className="size-4" aria-hidden="true" />
          Portal internal karyawan
        </Link>
      </div>
    </header>
  );
}
