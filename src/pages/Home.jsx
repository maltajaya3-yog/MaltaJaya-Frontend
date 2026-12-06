import { useEffect } from 'react';
import '@fontsource-variable/newsreader/opsz.css';
import '@fontsource-variable/newsreader/opsz-italic.css';
import '../styles/company.css';
import CatalogChatWidget from '../components/CatalogChatWidget';
import SiteHeader, { NAV } from '../features/company/SiteHeader';
import { Assurance, Closing, Collection, Craft, Custom, Faq, Hero, Paths, SizeGuide, Testimonials } from '../features/company/sections';
import { MaltaLogo } from '../features/company/primitives';
import { COMPANY, waLink } from '../config/company';

const PAGE_TITLE = 'Maltajaya · Patung rohani & salib kayu dari Bantul, Yogyakarta';

function SiteFooter() {
  return (
    <footer className="pt-20 pb-28" aria-labelledby="footer-title">
      <h2 id="footer-title" className="sr-only">
        Informasi Maltajaya
      </h2>
      <div className="mx-auto grid max-w-[84rem] gap-12 px-4 sm:px-8 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <MaltaLogo className="h-9" />
          <p className="mt-6 max-w-sm text-[15px] leading-relaxed text-ink-soft">
            Patung rohani fiberglass dan salib kayu untuk rumah, toko rohani, dan gereja di seluruh Indonesia.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-10 sm:grid-cols-3 lg:col-span-7">
          <div>
            <p className="text-[15px] font-medium text-ink">Jelajahi</p>
            <ul className="mt-5 space-y-3 text-[15px]">
              {NAV.map((n) => (
                <li key={n.href}>
                  <a href={n.href} className="link-underline text-ink-soft hover:text-ink">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-[15px] font-medium text-ink">Kunjungi</p>
            <address className="mt-5 space-y-3 text-[15px] leading-relaxed text-ink-soft not-italic">
              <p>
                {COMPANY.studio}
                <br />
                {COMPANY.region}
              </p>
              <p>{COMPANY.hours}</p>
            </address>
          </div>
          <div>
            <p className="text-[15px] font-medium text-ink">Hubungi</p>
            <ul className="mt-5 space-y-3 text-[15px]">
              <li>
                <a href={waLink()} target="_blank" rel="noopener noreferrer" className="link-underline text-ink-soft hover:text-ink">
                  WhatsApp admin
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
      <div className="mx-auto mt-16 max-w-[84rem] border-t border-line px-4 pt-6 text-[13px] text-stone sm:px-8">
        <p>© {new Date().getFullYear()} Maltajaya. Seluruh hak dilindungi.</p>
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
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-ctl focus:bg-ink focus:px-4 focus:py-2 focus:text-sm focus:text-alabaster"
      >
        Lewati ke konten
      </a>
      <SiteHeader />
      <main id="konten">
        <Hero />
        <Paths />
        <Collection />
        <SizeGuide />
        <Craft />
        <Testimonials />
        <Assurance />
        <Custom />
        <Faq />
        <Closing />
      </main>
      <SiteFooter />
      <CatalogChatWidget />
    </div>
  );
}
