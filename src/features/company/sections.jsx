import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUpRight, Plus } from 'lucide-react';
import { cx } from '../../lib/cx';
import { COMPANY, MEDIA, TESTIMONIALS, TESTIMONIALS_ARE_SAMPLE, waLink } from '../../config/company';
import { openCatalogChat } from '../../components/CatalogChatWidget';
import { Plate, WhatsAppIcon, btn } from './primitives';

const WRAP = 'mx-auto max-w-[86rem] px-5 sm:px-8 lg:px-12';
const H2 = 'display text-[clamp(2.2rem,4.4vw,4rem)] text-ink';

/* ───────────────────────── 1. Hero ───────────────────────── */

const HERO_FACTS = [
  { to: 2900, suffix: '+', label: 'model patung & salib dalam katalog' },
  { to: 18, label: 'lini koleksi, dari Maria sampai relief' },
  { to: 200, prefix: '±', label: 'toko rohani mitra di Indonesia' },
];

const formatId = new Intl.NumberFormat('id-ID');

/** Angka yang menghitung naik saat pertama kali terlihat, seperti statistik di situs korporat. */
function CountUp({ to, prefix = '', suffix = '', duration = 3200 }) {
  const ref = useRef(null);
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [value, setValue] = useState(reduced ? to : 0);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return undefined;
    let frame = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now) => {
          const t = Math.min(1, (now - start) / duration);
          const eased = 1 - Math.pow(1 - t, 3);
          setValue(Math.round(to * eased));
          if (t < 1) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [to, duration, reduced]);

  return (
    <span ref={ref}>
      <span aria-hidden="true">
        {prefix}
        {formatId.format(value)}
        {suffix}
      </span>
      <span className="sr-only">
        {prefix}
        {formatId.format(to)}
        {suffix}
      </span>
    </span>
  );
}

/** Label bagian: garis rambut di atas, nama bagian di kiri dan nomor urut di kanan. */
function SectionLabel({ index, children, dark = false }) {
  return (
    <div
      className={cx(
        'flex items-baseline justify-between gap-6 border-t pt-4 text-[13px] tracking-[0.01em]',
        dark ? 'border-alabaster/15 text-mist' : 'border-ink/15 text-stone',
      )}
    >
      <span>{children}</span>
      <span className="tabular-nums">{index}</span>
    </div>
  );
}

export function Hero() {
  return (
    <>
      {/* Foto memenuhi layar, teks langsung di atasnya. */}
      <section
        data-surface="dark"
        className="relative isolate flex min-h-[100svh] flex-col justify-end overflow-hidden bg-night text-alabaster"
        aria-labelledby="hero-title"
      >
        <img
          src={MEDIA.hero.src}
          alt={MEDIA.hero.alt}
          width={MEDIA.hero.width}
          height={MEDIA.hero.height}
          fetchPriority="high"
          decoding="async"
          className="hero-media absolute inset-0 -z-10 size-full object-cover object-[50%_30%]"
        />
        <div
          className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(10_24_27/0.55)_0%,rgb(10_24_27/0.1)_30%,rgb(10_24_27/0.35)_55%,rgb(10_24_27/0.92)_100%)]"
          aria-hidden="true"
        />

        <div className={cx(WRAP, 'w-full pt-40 pb-28 lg:pb-32')}>
          <h1
            id="hero-title"
            className="hero-enter display-hero max-w-[16ch] text-[clamp(2.8rem,7.2vw,7rem)] text-alabaster"
          >
            Patung rohani dan salib kayu dari Studio Malta.
          </h1>
          <div
            style={{ '--enter-delay': '140ms' }}
            className="hero-enter mt-10 grid gap-8 border-t border-alabaster/20 pt-7 lg:mt-14 lg:grid-cols-12 lg:items-start"
          >
            <p className="text-[16px] leading-[1.65] text-alabaster/80 lg:col-span-5">
              Setiap patung fiberglass dan salib kayu dicetak, dirias tangan, dan diperiksa satu per satu di Bantul sebelum
              dikirim ke rumah, toko benda rohani, kapel, dan gereja di seluruh Indonesia.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap lg:col-span-6 lg:col-start-7 lg:justify-end">
              <a
                href={waLink('Halo Admin Maltajaya, saya ingin menanyakan ketersediaan dan pemesanan patung/salib.')}
                target="_blank"
                rel="noopener noreferrer"
                className={btn.primaryOnDark}
              >
                <WhatsAppIcon className="size-4" />
                <span>Pesan lewat WhatsApp</span>
                <span className="sr-only">(membuka tab baru)</span>
              </a>
              <a href="#koleksi" className={btn.secondaryOnDark}>
                <span>Lihat koleksi</span>
                <ArrowDown className="size-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Angka studio: baris besar bergaris rambut, menghitung naik saat terlihat. */}
      <section data-surface="dark" className="surface-night py-16 lg:py-24" aria-label="Maltajaya dalam angka">
        <div className={cx(WRAP, 'grid gap-12 lg:grid-cols-12')}>
          <p className="max-w-sm text-[16px] leading-[1.65] text-mist lg:col-span-3">
            Melayani pesanan satuan untuk rumah hingga pasokan rutin toko rohani dan pengadaan gereja.
          </p>
          <dl className="lg:col-span-8 lg:col-start-5">
            {HERO_FACTS.map((f) => (
              <div
                key={f.label}
                className="grid grid-cols-[1fr_auto] items-end gap-6 border-t border-alabaster/15 py-4 last:border-b sm:grid-cols-[1fr_14rem] lg:py-6"
              >
                <dt className="order-2 pb-1.5 text-[13px] leading-snug text-mist">{f.label}</dt>
                <dd className="display order-1 text-[clamp(2.4rem,6vw,5.25rem)] leading-[0.9] text-alabaster tabular-nums">
                  <CountUp to={f.to} prefix={f.prefix} suffix={f.suffix} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </>
  );
}

/* ───────────────────────── 2. Tiga jalur layanan ───────────────────────── */

const PATHS = [
  {
    key: 'pribadi',
    scope: 'Pembelian satuan',
    title: 'Koleksi Devosi Pribadi',
    who: 'Untuk meja doa rumah, hadiah komuni atau krisma, pemberkatan pernikahan, dan kenangan keluarga.',
    points: [
      'Dapat dipesan mulai satu buah',
      'Admin membantu memilih ukuran dan warna rias',
      'Dikirim ke seluruh Indonesia',
    ],
    cta: 'Pesan untuk pribadi',
    message: 'Halo Admin Maltajaya, saya ingin memesan patung/salib untuk keperluan pribadi. Model yang saya cari: ',
    chat: 'Patung apa saja yang cocok untuk meja doa keluarga?',
    media: MEDIA.pribadi,
  },
  {
    key: 'toko',
    scope: 'Grosir & pembayaran tempo',
    title: 'Kemitraan Toko Rohani',
    who: 'Untuk toko benda rohani dan koperasi paroki yang membutuhkan pasokan rutin sepanjang tahun liturgi.',
    points: [
      'Akses penuh ke 18 lini patung dan salib kayu',
      'Cek stok cepat lewat admin atau asisten katalog',
      'Tersedia fasilitas pembayaran tempo',
    ],
    cta: 'Ajukan kemitraan toko',
    message: 'Halo Admin Maltajaya, saya dari toko rohani dan ingin bermitra. Nama toko & kota: ',
    chat: 'Bagaimana cara memesan patung atau salib untuk toko maupun gereja?',
    media: MEDIA.toko,
  },
  {
    key: 'gereja',
    scope: 'Penawaran proyek',
    title: 'Pengadaan & Custom Gereja',
    who: 'Untuk gereja, kapel, gua Maria, biara, dan sekolah, termasuk pembuatan model khusus di luar katalog.',
    points: [
      'Ukuran custom menyesuaikan proporsi ruang',
      'Pembuatan model khusus dari foto referensi',
      'Penawaran tertulis sebelum pengerjaan dimulai',
    ],
    cta: 'Minta penawaran gereja',
    message: 'Halo Admin Maltajaya, kami dari gereja/paroki ingin meminta penawaran. Kebutuhan (model, ukuran, jumlah): ',
    chat: 'Apakah bisa membuat patung custom ukuran besar untuk gua Maria?',
    media: MEDIA.gereja,
  },
];

export function Paths() {
  return (
    <section id="jalur" className="scroll-mt-20 py-24 lg:py-36" aria-labelledby="jalur-title">
      <div className={WRAP}>
        <SectionLabel index="01">Layanan</SectionLabel>
        <div className="mt-10 grid gap-8 lg:mt-14 lg:grid-cols-12">
          <h2 id="jalur-title" className={cx(H2, 'lg:col-span-8')}>
            Tiga jalur pemesanan untuk rumah, toko, dan gereja.
          </h2>
          <p className="prose-site self-end text-[16px] leading-[1.65] text-ink-soft lg:col-span-4">
            Admin penjualan Studio Malta mendampingi mulai dari pemilihan model, pembuatan nota, hingga pengiriman.
          </p>
        </div>

        <ol className="mt-16 lg:mt-24">
          {PATHS.map((p, i) => (
            <li
              key={p.key}
              className="reveal-item grid gap-8 border-t border-ink/15 py-10 lg:grid-cols-12 lg:gap-10 lg:py-14"
            >
              <div className="lg:col-span-4">
                <p className="text-[13px] text-stone tabular-nums">0{i + 1}</p>
                <h3 className="display mt-3 text-[clamp(1.75rem,2.4vw,2.35rem)] text-ink">{p.title}</h3>
                <p className="mt-3 text-[13px] font-medium tracking-[0.08em] text-bronze uppercase">{p.scope}</p>
              </div>

              <div className="lg:col-span-4">
                <p className="text-[16px] leading-[1.65] text-ink-soft">{p.who}</p>
                <ul className="mt-6 space-y-2.5">
                  {p.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-3 text-[15px] text-ink">
                      <span className="mt-[0.7em] h-px w-4 shrink-0 bg-bronze" aria-hidden="true" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                  <a href={waLink(p.message)} target="_blank" rel="noopener noreferrer" className={btn.primary}>
                    <WhatsAppIcon className="size-4" />
                    <span>{p.cta}</span>
                    <span className="sr-only">(WhatsApp, tab baru)</span>
                  </a>
                  <button type="button" onClick={() => openCatalogChat(p.chat)} className={btn.text}>
                    <span className="link-underline">Tanya asisten dulu</span>
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="lg:col-span-4">
                <Plate media={p.media} className="aspect-[4/3] w-full" sizes="(min-width: 1024px) 30vw, 94vw" />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ───────────────────────── 3. Koleksi & Meja Sampel Material ───────────────────────── */

const COLLECTIONS = [
  {
    name: 'Patung Bunda Maria',
    detail: 'Fatima, Lourdes, Bunda Jawa, Rosa Mystica, Hati Tersuci, Bunda Karmel, dan Maria Tangan Terbuka.',
    material: 'Fiberglass & resin',
    query: 'Model Patung Bunda Maria apa saja yang tersedia saat ini?',
  },
  {
    name: 'Patung Yesus Kristus',
    detail: 'Hati Kudus Yesus, Kerahiman Ilahi, Gembala Baik, Yesus Memberkati, Ecce Homo, dan Kanak-kanak Yesus.',
    material: 'Fiberglass & resin',
    query: 'Ada Patung Yesus model dan ukuran apa saja yang siap kirim?',
  },
  {
    name: 'Keluarga Kudus & Pieta',
    detail: 'Komposisi Keluarga Kudus berdiri atau duduk, Keluarga Yesus Belajar, serta Pieta meja maupun kapel.',
    material: 'Fiberglass & resin',
    query: 'Apakah Patung Keluarga Kudus dan Pieta tersedia?',
  },
  {
    name: 'Santo, Santa & Malaikat',
    detail: 'Santo Yosef, Yosef Tidur, Antonius, Fransiskus, Santa Theresia, Mikael, Gabriel, dan Malaikat Pelindung.',
    material: 'Fiberglass & resin',
    query: 'Patung Santo dan Santa apa saja yang tersedia di stok?',
  },
  {
    name: 'Salib Kayu Dinding & Meja',
    detail: "Salib dinding, salib duduk altar, seri Benedict's medali, dan motif Malta — Katolik berkorpus maupun polos Kristen.",
    material: 'Kayu jati, sono, kayu hitam',
    query: 'Koleksi salib kayu yang tersedia ada apa saja?',
  },
  {
    name: 'Relief, Natal & Tempat Lilin',
    detail: 'Relief Perjamuan Kudus, set 14 stasi Jalan Salib, set kandang Natal, serta tempat lilin doa.',
    material: 'Fiberglass & resin',
    query: 'Apakah tersedia set Jalan Salib, kandang Natal, atau tempat lilin doa?',
  },
];

const SPECIMENS = [
  {
    id: 'klasik',
    group: 'Warna patung fiberglass',
    name: 'Klasik polikrom',
    swatch: 'bg-[linear-gradient(135deg,#7a4b2a,#c49a6c_52%,#355e7d)]',
    note: 'Rias warna penuh tradisional pada wajah, jubah, dan alas patung. Paling banyak dipilih untuk ruang doa keluarga dan gereja paroki.',
    usage: 'Meja doa rumah, kapel, dan gereja',
  },
  {
    id: 'batik',
    group: 'Warna patung fiberglass',
    name: 'Batik tulis Yogyakarta',
    swatch: 'swatch-batik',
    note: 'Motif batik khas Yogyakarta yang dilukis langsung dengan tangan pada jubah patung Bunda Maria, Yesus, maupun Keluarga Kudus.',
    usage: 'Koleksi khas Nusantara & cendera mata paroki',
  },
  {
    id: 'ivory',
    group: 'Warna patung fiberglass',
    name: 'Ivory gading',
    swatch: 'bg-[#ebe0c9]',
    note: 'Nada krem gading satu rona dengan bayangan lipatan lembut yang menonjolkan pahatan wajah tanpa banyak warna kontras.',
    usage: 'Interior minimalis, kapel modern, dan hadiah pernikahan',
  },
  {
    id: 'mutiara',
    group: 'Warna patung fiberglass',
    name: 'Putih mutiara',
    swatch: 'bg-[radial-gradient(circle_at_30%_30%,#ffffff,#e8e4ec_50%,#cfd6dc)]',
    note: 'Lapisan putih bersih dengan kilau halus mutiara ketika terkena cahaya lilin atau lampu ruang doa.',
    usage: 'Meja doa, altar samping, dan hadiah komuni',
  },
  {
    id: 'halus',
    group: 'Warna patung fiberglass',
    name: 'Warna halus pastel',
    swatch: 'bg-[linear-gradient(135deg,#ead6c9,#cad7e2)]',
    note: 'Sapu warna lembut bernuansa pastel sehingga ekspresi wajah terlihat teduh dari jarak dekat.',
    usage: 'Kamar doa pribadi dan ruang keluarga',
  },
  {
    id: 'putih',
    group: 'Warna patung fiberglass',
    name: 'Putih polos',
    swatch: 'bg-[#faf9f5]',
    note: 'Tampilan monokrom menyerupai pualam putih bersih, serasi untuk relung dinding berwarna gelap maupun batu alam.',
    usage: 'Relung gua Maria dan dinding batu',
  },
  {
    id: 'biru',
    group: 'Warna patung fiberglass',
    name: 'Biru Marian',
    swatch: 'bg-[#46678f]',
    note: 'Aksen jubah biru langit dan putih khas seri Maria Lourdes, Maria Tangan Terbuka, dan Fatima.',
    usage: 'Gua Maria dan sudut devosi Marian',
  },
  {
    id: 'emas',
    group: 'Warna patung fiberglass',
    name: 'Emas liturgi',
    swatch: 'bg-[#c59633]',
    note: 'Sapuan warna emas hangat untuk menonjolkan detail mahkota, relief Perjamuan Kudus, atau patung ruang altar.',
    usage: 'Relief dinding dan ruang liturgi',
  },
  {
    id: 'perak',
    group: 'Warna patung fiberglass',
    name: 'Perak',
    swatch: 'bg-[#adb2b8]',
    note: 'Lapisan metalik perak sejuk yang banyak dipadukan pada korpus salib maupun relief kontemporer.',
    usage: 'Korpus salib dan relief ruang makan',
  },
  {
    id: 'tembaga',
    group: 'Warna patung fiberglass',
    name: 'Tembaga antik',
    swatch: 'bg-[#945430]',
    note: 'Rona perunggu kemerahan bernuansa klasik yang kontras kuat di atas dinding terang maupun kayu.',
    usage: 'Set stasi Jalan Salib dan relief',
  },
  {
    id: 'jati',
    group: 'Bahan kayu salib',
    name: 'Kayu jati',
    swatch: 'bg-[#9e6c3d]',
    note: 'Serat kayu cokelat keemasan alami yang padat dan tahan perubahan cuaca lembap, baik untuk salib gantung maupun salib altar.',
    usage: 'Salib dinding rumah, sakristi, dan altar',
  },
  {
    id: 'sono',
    group: 'Bahan kayu salib',
    name: 'Kayu sono (sonokeling)',
    swatch: 'bg-[#4f2e1f]',
    note: 'Kayu keras berserat cokelat tua kehitaman alami sehingga korpus warna klasik, perak, atau emas tampil sangat kontras.',
    usage: "Salib Benedict's dan salib meja duduk",
  },
  {
    id: 'hitam',
    group: 'Bahan kayu salib',
    name: 'Kayu hitam',
    swatch: 'bg-[#211a16]',
    note: 'Penampang kayu gelap pekat dengan kesan hening dan khidmat untuk ruang doa maupun kapel.',
    usage: 'Salib dinding Katolik maupun polos Kristen',
  },
];

export function Collection() {
  const [selectedId, setSelectedId] = useState('klasik');
  const activeSpecimen = SPECIMENS.find((item) => item.id === selectedId) || SPECIMENS[0];
  const fiberglassFinishes = SPECIMENS.filter((item) => item.group === 'Warna patung fiberglass');
  const crossWoods = SPECIMENS.filter((item) => item.group === 'Bahan kayu salib');

  const chip = (item, wide = false) => {
    const active = item.id === activeSpecimen.id;
    return (
      <button
        key={item.id}
        type="button"
        aria-pressed={active}
        onClick={() => setSelectedId(item.id)}
        className={cx(
          'btn-press inline-flex min-h-10 items-center gap-2.5 rounded-ctl border px-3.5 text-[14px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
          active ? 'border-ink bg-ink text-alabaster' : 'border-ink/15 text-ink hover:border-ink/45',
        )}
      >
        <span
          className={cx(
            wide ? 'h-3.5 w-5' : 'size-3.5',
            'shrink-0 rounded-full ring-1 ring-inset',
            active ? 'ring-white/35' : 'ring-ink/15',
            item.swatch,
          )}
          aria-hidden="true"
        />
        <span>{item.name}</span>
      </button>
    );
  };

  return (
    <section id="koleksi" className="scroll-mt-20 bg-paper py-24 lg:py-36" aria-labelledby="koleksi-title">
      <div className={WRAP}>
        <SectionLabel index="02">Koleksi</SectionLabel>
        <div className="mt-10 grid gap-8 lg:mt-14 lg:grid-cols-12">
          <h2 id="koleksi-title" className={cx(H2, 'lg:col-span-8')}>
            Delapan belas lini katalog, dari meja doa sampai ruang gereja.
          </h2>
          <div className="self-end lg:col-span-4">
            <button
              type="button"
              onClick={() => openCatalogChat('Ada patung dan salib apa saja yang ready sekarang?')}
              className={btn.secondary}
            >
              <span>Lihat stok siap kirim</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Indeks katalog: baris bernomor bergaris rambut, seluruh baris bisa diklik. */}
        <ul className="mt-16 border-b border-ink/15 lg:mt-24">
          {COLLECTIONS.map((item, i) => (
            <li key={item.name} className="reveal-item border-t border-ink/15">
              <button
                type="button"
                onClick={() => openCatalogChat(item.query)}
                className="index-row group grid w-full gap-3 py-7 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink sm:grid-cols-12 sm:items-baseline sm:gap-6 lg:py-9"
              >
                <span className="text-[13px] text-stone tabular-nums sm:col-span-1">{String(i + 1).padStart(2, '0')}</span>
                <span className="display text-[clamp(1.6rem,2.6vw,2.4rem)] text-ink sm:col-span-5">{item.name}</span>
                <span className="text-[15px] leading-relaxed text-ink-soft sm:col-span-5">
                  <span className="mb-1 block text-[12px] font-medium tracking-[0.08em] text-bronze uppercase">
                    {item.material}
                  </span>
                  {item.detail}
                </span>
                <span className="hidden justify-end sm:col-span-1 sm:flex">
                  <span className="index-arrow inline-flex size-10 items-center justify-center rounded-full border border-ink/20 text-ink">
                    <ArrowUpRight className="size-4" aria-hidden="true" />
                  </span>
                </span>
                <span className="sr-only">Tanya stok {item.name} lewat asisten</span>
              </button>
            </li>
          ))}
        </ul>

        {/* Meja sampel: pilihan di kiri, contoh besar di kanan, tanpa kotak kartu. */}
        <div className="mt-24 grid gap-12 lg:mt-32 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h3 className="display text-[clamp(1.75rem,2.6vw,2.5rem)] text-ink">Meja sampel rias warna dan jenis kayu</h3>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-ink-soft">
              Pilih warna patung atau bahan kayu salib untuk melihat karakter pengerjaan dan peruntukannya.
            </p>

            <p className="mt-10 text-[13px] text-stone">Rias patung fiberglass</p>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Pilihan warna patung fiberglass">
              {fiberglassFinishes.map((item) => chip(item))}
            </div>

            <p className="mt-8 text-[13px] text-stone">Bahan kayu salib</p>
            <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Pilihan jenis kayu salib">
              {crossWoods.map((item) => chip(item, true))}
            </div>
          </div>

          <div key={activeSpecimen.id} className="specimen-swap lg:col-span-5 lg:col-start-8">
            <div className={cx('aspect-[5/3] w-full rounded-shell', activeSpecimen.swatch)} aria-hidden="true" />
            <p className="mt-6 text-[12px] font-medium tracking-[0.08em] text-bronze uppercase">{activeSpecimen.group}</p>
            <h4 className="display mt-2 text-[2rem] text-ink">{activeSpecimen.name}</h4>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{activeSpecimen.note}</p>
            <dl className="mt-6 grid grid-cols-[9rem_1fr] gap-4 border-t border-ink/15 pt-4 text-[14px]">
              <dt className="text-stone">Umum dipakai untuk</dt>
              <dd className="text-ink">{activeSpecimen.usage}</dd>
            </dl>
            <button
              type="button"
              onClick={() => openCatalogChat(`Koleksi dengan varian ${activeSpecimen.name} ada apa saja yang tersedia?`)}
              className={cx(btn.text, 'mt-6')}
            >
              <span className="link-underline">Tanya stok varian {activeSpecimen.name.toLowerCase()}</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 4. Panduan Ukuran (Diagram Elevasi Arsitektural) ───────────────────────── */

const SCALE = 1.04;

/* Batang berujung relung: hanya sudut atas yang melengkung, dan jari-jarinya
   mengikuti tinggi batang supaya ukuran kecil tidak berubah jadi elips. */
function archPath(x, y, w, h) {
  const r = Math.min(BAR_RADIUS, h * 0.45);
  const bottom = y + h;
  return `M${x},${bottom} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${bottom} Z`;
}
const BASE_Y = 374;
const SIZES = [
  {
    cm: 15,
    place: 'Meja kerja & hadiah',
    note: 'Ringkas diletakkan di meja belajar, rak buku, atau bingkisan kenangan tanpa memakan ruang.',
    x: 150,
    w: 60,
  },
  {
    cm: 30,
    place: 'Meja doa rumah',
    note: 'Ukuran paling populer untuk altar meja doa kamar dan ruang keluarga bersama sepasang lilin.',
    x: 325,
    w: 60,
  },
  {
    cm: 60,
    place: 'Sudut doa keluarga',
    note: 'Tampil jelas di atas nakas atau relung dinding ruang doa rumah dan koperasi paroki.',
    x: 500,
    w: 60,
  },
  {
    cm: 120,
    place: 'Kapel & sekolah',
    note: 'Proporsional untuk ruang doa sekolah, susteran, kapel stasi, atau panti paroki di atas alas.',
    x: 675,
    w: 60,
  },
  {
    cm: 300,
    place: 'Gua Maria & gereja',
    note: 'Skala monumental untuk taman doa terbuka, gua Maria paroki, dan ruang utama gereja.',
    x: 850,
    w: 60,
  },
];
const HUMAN_REF = { cm: 170 };
const BAR_RADIUS = 14;
const PLINTH_H = 6;

export function SizeGuide() {
  const [selectedCm, setSelectedCm] = useState(60);
  const activeSize = SIZES.find((item) => item.cm === selectedCm) || SIZES[2];
  const humanY = BASE_Y - HUMAN_REF.cm * SCALE;

  return (
    <section id="ukuran" className="scroll-mt-20 bg-paper pb-24 lg:pb-36" aria-labelledby="ukuran-title">
      <div className={WRAP}>
        <SectionLabel index="03">Panduan ukuran</SectionLabel>
      </div>
      <div className={cx(WRAP, 'mt-10 grid gap-10 lg:mt-14 lg:grid-cols-12 lg:items-stretch lg:gap-12')}>
        <div className="flex flex-col justify-between lg:col-span-4">
          <div>
            <h2 id="ukuran-title" className="display text-[clamp(2rem,3vw,2.75rem)] text-ink">
              Perbandingan ukuran tinggi terhadap ruang.
            </h2>
            <p className="prose-site mt-4 text-[15px] leading-[1.7] text-ink-soft">
              Pilih contoh ukuran untuk membandingkan proporsinya terhadap tinggi rata-rata orang dewasa (170 cm). Ukuran
              lain di luar contoh ini tetap dapat dipesan sesuai kebutuhan ruang Anda.
            </p>

            <div className="mt-6 flex flex-wrap gap-1.5" role="group" aria-label="Pilih contoh tinggi patung">
              {SIZES.map((s) => {
                const active = s.cm === activeSize.cm;
                return (
                  <button
                    key={s.cm}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedCm(s.cm)}
                    className={cx(
                      'btn-press min-h-11 rounded-ctl border px-3 text-[13px] font-semibold tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
                      active
                        ? 'border-ink bg-ink text-alabaster'
                        : 'border-ink/15 text-ink hover:border-ink/45',
                    )}
                  >
                    {s.cm} cm
                  </button>
                );
              })}
            </div>
          </div>

          <div key={activeSize.cm} className="specimen-swap mt-8 border-t border-ink/15 pt-5">
            <p className="text-[12px] font-medium tracking-[0.08em] text-bronze uppercase tabular-nums">Contoh tinggi {activeSize.cm} cm</p>
            <h3 className="display mt-2 text-[1.6rem] text-ink">{activeSize.place}</h3>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{activeSize.note}</p>
            <button
              type="button"
              onClick={() => openCatalogChat(`Patung ukuran ${activeSize.cm} cm apa saja yang tersedia saat ini?`)}
              className={cx(btn.text, 'mt-4')}
            >
              <span className="link-underline">Cek stok ukuran {activeSize.cm} cm</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="flex min-w-0 lg:col-span-8">
          <div className="flex w-full items-center overflow-x-auto">
            <svg
              viewBox="0 30 940 386"
              className="h-auto w-full min-w-[600px]"
              role="img"
              aria-labelledby="ukuran-svg-title"
            >
              <title id="ukuran-svg-title">
                Diagram skala elevasi tinggi 15, 30, 60, 120, dan 300 cm dibandingkan garis tinggi orang dewasa 170 cm
              </title>

              {/* Garis ukur horizontal tiap 50 cm */}
              {[50, 100, 150, 200, 250, 300].map((cm) => {
                const y = BASE_Y - cm * SCALE;
                return (
                  <g key={cm}>
                    <line x1="64" x2="910" y1={y} y2={y} stroke="#0f2227" strokeOpacity="0.08" strokeWidth="1" />
                    <text x="10" y={y + 4} fontSize="11" fill="#576362" className="tabular-nums">
                      {cm} cm
                    </text>
                  </g>
                );
              })}

              {/* Garis datum pembanding tinggi orang dewasa 170 cm */}
              <line
                x1="64"
                x2="910"
                y1={humanY}
                y2={humanY}
                stroke="#7d590d"
                strokeDasharray="4 4"
                strokeOpacity="0.7"
                strokeWidth="1"
              />
              <text x="70" y={humanY - 9} textAnchor="start" fontSize="11.5" fontWeight="500" fill="#7d590d">
                Tinggi dewasa ±170 cm
              </text>

              {/* Kolom elevasi ortografis tiap ukuran */}
              {SIZES.map((s) => {
                const h = s.cm * SCALE;
                const topY = BASE_Y - h;
                const active = s.cm === activeSize.cm;
                return (
                  <g
                    key={s.cm}
                    onClick={() => setSelectedCm(s.cm)}
                    className="cursor-pointer"
                  >
                    {/* Batang elevasi arsitektural berujung lengkung relung */}
                    <path
                      d={archPath(s.x - s.w / 2, topY, s.w, h - PLINTH_H)}
                      fill={active ? '#0f2227' : '#cfa649'}
                      fillOpacity={active ? '1' : '0.38'}
                      className="transition-[fill,fill-opacity] duration-300"
                    />
                    {/* Alas pedestal */}
                    <rect
                      x={s.x - s.w / 2 - 6}
                      y={BASE_Y - PLINTH_H}
                      width={s.w + 12}
                      height={PLINTH_H}
                      rx="2"
                      fill={active ? '#7d590d' : '#0f2227'}
                      fillOpacity={active ? '1' : '0.22'}
                    />
                    <text
                      x={s.x}
                      y={topY - 10}
                      textAnchor="middle"
                      fontSize="13"
                      fontWeight="500"
                      fill={active ? '#0f2227' : '#576362'}
                    >
                      {s.cm} cm
                    </text>
                    <text
                      x={s.x}
                      y={BASE_Y + 24}
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight="500"
                      fill={active ? '#0f2227' : '#576362'}
                    >
                      {s.place}
                    </text>
                  </g>
                );
              })}

              {/* Garis lantai dasar */}
              <line x1="64" x2="910" y1={BASE_Y} y2={BASE_Y} stroke="#0f2227" strokeOpacity="0.5" strokeWidth="1" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 5. Cerita Pengerjaan (Latar Cemara Gelap Padat) ───────────────────────── */

const STEPS = [
  {
    step: 'Tahap 1',
    title: 'Dicetak & dirapikan',
    body: 'Fiberglass dan resin dicetak dari model induk, lalu sambungan serta permukaannya dihaluskan perajin sebelum masuk meja cat.',
  },
  {
    step: 'Tahap 2',
    title: 'Dirias dengan tangan',
    body: 'Wajah, tangan, dan lipatan jubah dicat satu per satu. Warna dapat dipilih mulai klasik dan ivory hingga emas atau batik tulis.',
  },
  {
    step: 'Tahap 3',
    title: 'Diperiksa satu per satu',
    body: 'Kerapian bentuk, sambungan kayu, kehalusan cat, dan rias wajah diperiksa. Yang belum layak diperbaiki lebih dulu di studio.',
  },
  {
    step: 'Tahap 4',
    title: 'Dikemas untuk perjalanan jauh',
    body: 'Plastik pelindung dan bubble wrap tebal melindungi bagian rawan. Rangka peti kayu bisa diminta untuk tujuan mana pun, dan disarankan untuk patung besar atau kiriman jauh.',
  },
];

const SPECS = [
  { label: 'Bahan patung', value: 'Fiberglass & resin' },
  { label: 'Bahan salib', value: 'Kayu jati, sono, kayu hitam' },
  { label: 'Ukuran', value: 'Sesuai katalog atau custom ruang' },
  { label: 'Waktu cetak', value: '7–21 hari kerja' },
];

export function Craft() {
  return (
    <section
      id="pengerjaan"
      data-surface="dark"
      className="surface-night scroll-mt-20 py-24 lg:py-36"
      aria-labelledby="pengerjaan-title"
    >
      <div className={WRAP}>
        <SectionLabel index="04" dark>
          Pengerjaan
        </SectionLabel>
        <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-12">
          <h2
            id="pengerjaan-title"
            className="display text-[clamp(2.2rem,4.4vw,4rem)] text-alabaster lg:col-span-8"
          >
            Dicetak, dirias, dan diperiksa di satu atap di Bantul.
          </h2>
          <div className="lg:col-span-4 lg:self-end">
            <Plate media={MEDIA.heroDetail} dark className="aspect-[4/3] w-full" sizes="(min-width: 1024px) 28vw, 94vw" />
          </div>
        </div>

        {/* Angka besar bergaris rambut, seperti tabel spesifikasi. */}
        <dl className="mt-16 grid sm:grid-cols-2 lg:mt-24 lg:grid-cols-4">
          {SPECS.map((s) => (
            <div key={s.label} className="border-t border-alabaster/15 py-6 sm:pr-8">
              <dt className="text-[13px] text-mist">{s.label}</dt>
              <dd className="display mt-3 text-[clamp(1.5rem,2.2vw,2rem)] text-alabaster">{s.value}</dd>
            </div>
          ))}
        </dl>

        <ol className="mt-16 grid gap-x-8 sm:grid-cols-2 lg:mt-24 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="border-t border-alabaster/15 pt-6 pb-10">
              <span className="text-[13px] text-gold-soft tabular-nums">0{i + 1}</span>
              <h3 className="mt-6 text-[19px] font-medium tracking-[-0.01em] text-alabaster">{s.title}</h3>
              <p className="mt-3 text-[15px] leading-[1.65] text-mist">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ───────────────────────── 6. Pengadaan Gereja & Custom ───────────────────────── */

const CUSTOM_STEPS = [
  { title: 'Kirim referensi & ukuran ruang', body: 'Sampaikan foto referensi model, perkiraan ukuran tempat, serta warna atau motif yang diinginkan.' },
  { title: 'Terima penawaran tertulis', body: 'Admin menyusun rincian harga, perkiraan lama pengerjaan, dan hitungan ongkos kirim kargo.' },
  { title: 'Pengerjaan di Studio Malta', body: 'Sekitar 7–21 hari kerja untuk cetakan reguler, dan menyesuaikan kerumitan untuk ukuran besar atau model baru.' },
  { title: 'Pengemasan & pengiriman kargo', body: 'Dikemas berlapis sesuai ukuran dan tujuan, dilengkapi rangka peti kayu bila diperlukan.' },
];

export function Custom() {
  return (
    <section id="custom" className="scroll-mt-20 bg-paper" aria-labelledby="custom-title">
      {/* Belahan penuh: foto menempel ke tepi kiri layar, teks di kanan. */}
      <div className="grid lg:grid-cols-2">
        <div className="relative min-h-[60svh] overflow-hidden lg:min-h-full">
          <img
            src={MEDIA.custom.src}
            alt={MEDIA.custom.alt}
            width={MEDIA.custom.width}
            height={MEDIA.custom.height}
            loading="lazy"
            decoding="async"
            className="photo-zoom absolute inset-0 size-full object-cover"
          />
        </div>

        <div className="px-5 py-24 sm:px-8 lg:px-16 lg:py-36">
          <SectionLabel index="05">Gereja &amp; custom</SectionLabel>
          <h2 id="custom-title" className={cx(H2, 'mt-10 lg:mt-14')}>
            Pengadaan gereja dan pesanan custom dari foto referensi.
          </h2>
          <p className="prose-site mt-6 text-[16px] leading-[1.65] text-ink-soft">
            Untuk panitia pembangunan gereja, kapel, gua Maria, sekolah, maupun toko yang membutuhkan ukuran dan model
            khusus di luar katalog. Proporsi patung, kayu salib, hingga motif batik tulis disesuaikan dengan ruangnya.
          </p>

          <ol className="mt-12 border-b border-ink/15">
            {CUSTOM_STEPS.map((s, i) => (
              <li key={s.title} className="grid grid-cols-[3rem_1fr] border-t border-ink/15 py-5">
                <span className="text-[13px] text-stone tabular-nums">0{i + 1}</span>
                <div>
                  <h3 className="text-[16px] font-medium text-ink">{s.title}</h3>
                  <p className="mt-1.5 text-[15px] leading-relaxed text-ink-soft">{s.body}</p>
                </div>
              </li>
            ))}
          </ol>

          <div className="mt-10 flex flex-wrap items-center gap-x-5 gap-y-3">
            <a
              href={waLink('Halo Admin Maltajaya, kami ingin meminta penawaran pesanan custom. Model, ukuran, dan lokasi: ')}
              target="_blank"
              rel="noopener noreferrer"
              className={btn.primary}
            >
              <WhatsAppIcon className="size-4" />
              <span>Minta penawaran proyek</span>
              <span className="sr-only">(WhatsApp, tab baru)</span>
            </a>
            <button
              type="button"
              onClick={() => openCatalogChat('Apakah bisa memesan patung atau salib custom ukuran dan warna khusus?')}
              className={btn.text}
            >
              <span className="link-underline">Tanya ketentuan custom</span>
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 7. Testimoni (Hanya Mode Pengembangan) ───────────────────────── */

export function Testimonials() {
  if (TESTIMONIALS.length === 0 || (TESTIMONIALS_ARE_SAMPLE && !import.meta.env.DEV)) return null;
  return (
    <section className="py-24 lg:py-36" aria-labelledby="testimoni-title">
      <div className={WRAP}>
        <SectionLabel index="06">Catatan mitra</SectionLabel>
        <h2 id="testimoni-title" className={cx(H2, 'mt-10 max-w-3xl lg:mt-14')}>
          Dari paroki, sekolah, dan toko mitra.
        </h2>
        <ul className="mt-16 grid gap-x-10 md:grid-cols-3 lg:mt-20">
          {TESTIMONIALS.map((t) => (
            <li key={t.name} className="flex flex-col justify-between border-t border-ink/15 pt-6 pb-10">
              <blockquote className="text-[19px] leading-[1.5] font-light tracking-[-0.01em] text-ink">“{t.quote}”</blockquote>
              <p className="mt-8 text-[14px]">
                <span className="font-medium text-ink">{t.name}</span>
                <span className="block text-stone">
                  {t.role}, {t.city}
                </span>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────── 8. Pengiriman, Perawatan, & Tanya Jawab ───────────────────────── */

const ASSURANCE = [
  {
    title: 'Pengiriman & peti kayu',
    items: [
      'Dikirim lewat ekspedisi kargo darat atau laut langganan ke seluruh Indonesia.',
      'Rangka peti kayu bisa diminta untuk tujuan mana pun, dan disarankan untuk patung besar atau kiriman jauh.',
      `Pesanan dapat pula diambil langsung di studio, ${COMPANY.hours}.`,
    ],
  },
  {
    title: 'Perawatan di ruang doa',
    items: [
      'Letakkan di ruang teduh dan kering, tidak terpapar terik matahari langsung terus-menerus.',
      'Bersihkan debu secara berkala dengan kuas halus atau kain kering yang lembut.',
      'Hindari cairan pembersih berbahan kimia keras agar cat dan rias wajah tetap awet.',
    ],
  },
  {
    title: 'Jika ada kendala kiriman',
    items: [
      'Siapkan foto atau video kondisi barang saat peti dibuka beserta nomor nota.',
      'Sampaikan maksimal dalam 2 × 24 jam sejak barang diterima.',
      'Laporan diteruskan langsung ke pemilik usaha untuk penanganan perbaikan atau penggantian.',
    ],
  },
];

const FAQ = [
  {
    q: 'Bagaimana cara memesan?',
    a: 'Sampaikan nama patung atau salib, ukuran, dan jumlah lewat WhatsApp atau asisten di halaman ini. Admin penjualan akan mengonfirmasi harga, ongkos kirim, dan cara pembayaran, lalu membuatkan nota sebelum barang dikemas.',
  },
  {
    q: 'Apakah bisa memesan satu buah saja?',
    a: 'Bisa. Pesanan satuan untuk rumah atau hadiah tetap kami layani. Admin akan mengonfirmasi harga dan ongkos kirim sebelum pesanan diproses.',
  },
  {
    q: 'Berapa lama jika barang belum tersedia?',
    a: 'Pesanan cetak memerlukan sekitar 7 sampai 21 hari kerja, menyesuaikan jumlah dan tingkat kerumitan. Anda juga dapat meminta barang yang sudah siap dikirim lebih dulu dan sisanya menyusul.',
  },
  {
    q: 'Apakah toko bisa membayar tempo?',
    a: 'Bisa. Pembayaran tempo tersedia untuk toko rohani, dengan jangka waktu sesuai kesepakatan bersama admin.',
  },
  {
    q: 'Apakah aman dikirim ke luar pulau?',
    a: 'Ya. Bagian rawan dilapisi bubble wrap tebal. Rangka peti kayu bisa diminta untuk tujuan mana pun, dan sangat disarankan untuk patung besar, jumlah banyak, atau kiriman ke luar Pulau Jawa.',
  },
  {
    q: 'Bagaimana jika barang rusak saat diterima?',
    a: 'Kirimkan foto atau video kondisi barang saat peti dibuka beserta nomor nota, paling lambat 2 × 24 jam setelah diterima. Laporan diteruskan langsung ke pemilik usaha untuk dibantu penggantian atau perbaikannya.',
  },
];

export function FaqAndAssurance() {
  return (
    <section id="tanya-jawab" className="scroll-mt-20 py-24 lg:py-36" aria-labelledby="faq-title">
      <div className={WRAP}>
        <SectionLabel index="07">Pengiriman &amp; perawatan</SectionLabel>
        <div className="mt-10 grid gap-x-10 md:grid-cols-3 lg:mt-14">
          {ASSURANCE.map((col) => (
            <div key={col.title} className="pb-10">
              <h3 className="text-[19px] font-medium tracking-[-0.01em] text-ink">{col.title}</h3>
              <ul className="mt-5 space-y-3">
                {col.items.map((t) => (
                  <li key={t} className="flex gap-3 text-[15px] leading-relaxed text-ink-soft">
                    <span className="mt-[0.7em] h-px w-3 shrink-0 bg-bronze" aria-hidden="true" />
                    <span>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-16 lg:mt-24">
          <SectionLabel index="08">Tanya jawab</SectionLabel>
          <div className="mt-10 grid gap-10 lg:mt-14 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h2 id="faq-title" className={H2}>
                Pertanyaan yang sering diajukan.
              </h2>
              <p className="mt-5 max-w-xs text-[15px] leading-relaxed text-ink-soft">
                Ingin menanyakan ukuran atau seri tertentu?{' '}
                <button
                  type="button"
                  onClick={() => openCatalogChat()}
                  className="link-underline rounded-chip font-medium text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
                >
                  Tanya asisten katalog
                </button>
                .
              </p>
            </div>

            <div className="border-b border-ink/15 lg:col-span-7 lg:col-start-6">
              {FAQ.map((f) => (
                <details key={f.q} name="maltajaya-faq" className="faq border-t border-ink/15">
                  <summary className="flex min-h-14 cursor-pointer items-center justify-between gap-6 rounded-chip py-6 text-[clamp(1.1rem,1.6vw,1.35rem)] font-light tracking-[-0.015em] text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
                    <span>{f.q}</span>
                    <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-ink/20">
                      <Plus className="faq-icon size-4 text-ink" aria-hidden="true" />
                    </span>
                  </summary>
                  <p className="max-w-2xl pb-7 text-[15px] leading-[1.72] text-ink-soft">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
