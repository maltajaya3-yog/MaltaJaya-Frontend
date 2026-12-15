import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import '@fontsource-variable/inter-tight/wght.css';
import '../styles/company.css';
import CatalogChatWidget, { openCatalogChat } from '../components/CatalogChatWidget';
import SiteHeader, { NAV } from '../features/company/SiteHeader';
import { Collection, Craft, Custom, FaqAndAssurance, Hero, Paths, SizeGuide, Testimonials } from '../features/company/sections';
import { MaltaLogo, WhatsAppIcon, btn } from '../features/company/primitives';
import { COMPANY, waLink } from '../config/company';

const PAGE_TITLE = 'Maltajaya · Patung rohani & salib kayu dari Bantul, Yogyakarta';

function SiteFooter() {
  return (
    <footer
      id="site-footer"
      data-surface="dark"
      className="surface-night pt-20 pb-24 lg:pt-24"
      aria-labelledby="closing-title"
    >
      <div className="mx-auto max-w-[86rem] px-5 sm:px-8 lg:px-12">
        {/* Bagian penutup dan footer menyatu dalam satu bidang penuh (tanpa banner kotak mengambang). */}
        <div className="grid gap-10 pb-20 lg:grid-cols-12 lg:items-end lg:pb-28">
          <div className="lg:col-span-9">
            <p className="text-[13px] text-mist">Konsultasi pesanan</p>
            <h2 id="closing-title" className="display mt-6 text-[clamp(3rem,8vw,7.5rem)] leading-[0.95] text-alabaster">
              Ada yang bisa kami bantu?{' '}
              <a
                href={waLink('Halo Admin Maltajaya, saya ingin berkonsultasi tentang pesanan.')}
                target="_blank"
                rel="noopener noreferrer"
                className="text-gold-soft underline decoration-1 underline-offset-[0.14em] transition-colors hover:text-gold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-gold-soft"
              >
                Mari bicara.
                <span className="sr-only"> (WhatsApp, tab baru)</span>
              </a>
            </h2>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:col-span-3 lg:flex-col lg:items-end">
            <a
              href={waLink('Halo Admin Maltajaya, saya ingin berkonsultasi tentang pesanan.')}
              target="_blank"
              rel="noopener noreferrer"
              className={btn.primaryOnDark}
            >
              <WhatsAppIcon className="size-4" />
              <span>Hubungi WhatsApp admin</span>
              <span className="sr-only">(membuka tab baru)</span>
            </a>
            <button type="button" onClick={() => openCatalogChat()} className={btn.secondaryOnDark}>
              <span>Tanya asisten katalog</span>
            </button>
          </div>
        </div>

        <div className="grid gap-10 border-t border-alabaster/15 pt-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <MaltaLogo tone="gold" className="h-8" />
            <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-mist">
              Pembuat patung rohani fiberglass dan salib kayu untuk rumah tangga, toko benda rohani, kapel, serta gereja
              di seluruh Indonesia.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-7">
            <div>
              <p className="text-[13px] text-mist">Bagian halaman</p>
              <ul className="mt-4 space-y-2.5 text-[15px]">
                {NAV.map((n) => (
                  <li key={n.href}>
                    <a
                      href={n.href}
                      className="inline-flex min-h-8 items-center text-mist transition-colors hover:text-alabaster focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft"
                    >
                      {n.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-[13px] text-mist">Studio &amp; gudang</p>
              <address className="mt-4 space-y-2.5 text-[15px] leading-relaxed text-mist not-italic">
                <p>
                  {COMPANY.studio}
                  <br />
                  {COMPANY.region}
                </p>
                <p>{COMPANY.hours}</p>
              </address>
            </div>

            <div>
              <p className="text-[13px] text-mist">Pemesanan</p>
              <ul className="mt-4 space-y-2.5 text-[15px]">
                <li>
                  <a
                    href={waLink('Halo Admin Maltajaya, saya ingin bertanya tentang katalog produk.')}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-8 items-center text-mist underline decoration-gold/50 underline-offset-4 transition-colors hover:text-alabaster hover:decoration-gold-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft"
                  >
                    WhatsApp admin penjualan
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => openCatalogChat()}
                    className="inline-flex min-h-8 items-center text-left text-mist underline decoration-gold/50 underline-offset-4 transition-colors hover:text-alabaster hover:decoration-gold-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft"
                  >
                    Buka asisten stok 24 jam
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t border-alabaster/15 pt-6 text-xs text-mist sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Maltajaya · {COMPANY.studio}, Bantul.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <p>Foto suasana melalui Unsplash.</p>
            <Link
              to="/login"
              className="inline-flex min-h-8 items-center transition-colors hover:text-alabaster focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold-soft"
            >
              Portal staf
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function Home() {
  useEffect(() => {
    const prev = document.title;
    document.title = PAGE_TITLE;
    return () => {
      document.title = prev;
    };
  }, []);

  return (
    <div className="site min-h-dvh">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-ctl focus:bg-ink focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-alabaster focus:outline-2 focus:outline-offset-2 focus:outline-gold"
      >
        Lewati ke konten utama
      </a>
      <SiteHeader />
      <main id="konten">
        <Hero />
        <Paths />
        <Collection />
        <SizeGuide />
        <Craft />
        <Custom />
        <Testimonials />
        <FaqAndAssurance />
      </main>
      <SiteFooter />
      <CatalogChatWidget />
    </div>
  );
}
