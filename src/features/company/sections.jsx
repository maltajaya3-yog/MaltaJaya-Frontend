import { ArrowRight, ArrowUpRight, Check, Plus, Quote } from 'lucide-react';
import { cx } from '../../lib/cx';
import { MEDIA, COMPANY, TESTIMONIALS, TESTIMONIALS_ARE_SAMPLE, waLink } from '../../config/company';
import { openCatalogChat } from '../../components/CatalogChatWidget';
import { Plate, Reveal, WhatsAppIcon, btn } from './primitives';

const WRAP = 'mx-auto max-w-[84rem] px-4 sm:px-8';
const H2 = 'display text-[clamp(2.3rem,4.6vw,4rem)]';

/* ───────────────────────── Hero ───────────────────────── */

const FACTS = [
  { value: '2.900+', label: 'model patung & salib di katalog' },
  { value: '18 lini', label: 'patung & salib, dari meja doa hingga gua Maria' },
  { value: '±200', label: 'toko rohani mitra di seluruh Indonesia' },
  { value: '7–21 hari', label: 'kerja untuk pesanan cetak' },
];

export function Hero() {
  return (
    <section className="hero-wash relative overflow-hidden pt-28 lg:pt-36" aria-labelledby="hero-title">
      <div className={cx(WRAP, 'grid items-end gap-12 lg:grid-cols-12 lg:gap-10')}>
        <div className="lg:col-span-7 lg:pr-6 lg:pb-16">
          <Reveal>
          </Reveal>
          <Reveal as="h1" id="hero-title" delay={80} className="display text-[clamp(2.9rem,7.4vw,6.4rem)]">
            Dikerjakan dengan sabar, <em>untuk didoakan</em> bertahun-tahun.
          </Reveal>
          <Reveal delay={160}>
            <p className="prose-site mt-8 max-w-xl text-[17px] leading-[1.7] text-ink-soft">
              Maltajaya membuat patung rohani fiberglass dan salib kayu, dari ukuran meja doa hingga patung besar untuk gereja,
              kapel, dan gua Maria. Setiap karya dicetak, dirias, dan diperiksa di Studio Malta, Bantul, sebelum dikirim ke seluruh Indonesia.
            </p>
          </Reveal>
          <Reveal delay={240} className="mt-10 flex flex-wrap items-center gap-3">
            <a href="#jalur" className={btn.primary}>
              Pilih kebutuhan Anda
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
            <a href="#koleksi" className={btn.ghost}>
              Lihat koleksi
            </a>
          </Reveal>
        </div>

        <div className="relative lg:col-span-5">
          <div className="aura pointer-events-none absolute -inset-[12%] -z-10" aria-hidden="true" />
          <Reveal delay={120}>
            <Plate media={MEDIA.hero} priority className="ml-auto aspect-[3/4] w-[86%] sm:w-[70%] lg:w-full" sizes="(min-width:1024px) 40vw, 86vw" />
          </Reveal>
          <Reveal delay={320} className="absolute bottom-[-6%] left-0 hidden w-[42%] sm:left-[8%] sm:block lg:-left-[4%] lg:w-[40%] xl:-left-[16%] xl:w-[46%]">
            <Plate media={MEDIA.heroDetail} shape="soft" figure={false} className="aspect-[4/5] ring-8 ring-alabaster" />
          </Reveal>
        </div>
      </div>

      <div className={cx(WRAP, 'mt-24 lg:mt-28')}>
        <div className="gold-rule h-px" aria-hidden="true" />
        <dl className="grid grid-cols-2 lg:grid-cols-4">
          {FACTS.map((f, i) => (
            <Reveal
              key={f.label}
              delay={i * 70}
              className={cx('py-7 pr-4 lg:py-9', i % 2 === 1 && 'border-l border-line pl-5 lg:pl-8', i >= 2 && 'border-t border-line lg:border-t-0', i === 2 && 'lg:border-l lg:pl-8')}
            >
              <dt className="sr-only">{f.label}</dt>
              <dd>
                <span className="block font-serif text-[clamp(2rem,3.4vw,3rem)] leading-none tracking-tight tabular-nums">{f.value}</span>
                <span className="mt-3 block max-w-[16rem] text-sm leading-snug text-stone">{f.label}</span>
              </dd>
            </Reveal>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* ───────────────────────── Tiga jalur pelanggan ───────────────────────── */

const PATHS = [
  {
    key: 'pribadi',
    kind: 'Beli satuan',
    title: 'Koleksi Devosi Pribadi',
    who: 'Untuk meja doa, hadiah sambut baru, pernikahan, dan kenangan keluarga.',
    points: ['Bisa dipesan mulai satu buah', 'Admin bantu pilih ukuran & warna', 'Dikirim ke seluruh Indonesia'],
    cta: 'Pesan untuk pribadi',
    message: 'Halo Admin Maltajaya, saya ingin memesan patung/salib untuk keperluan pribadi. Model yang saya cari: ',
    chat: 'Patung apa saja yang cocok untuk meja doa keluarga?',
    media: MEDIA.pribadi,
  },
  {
    key: 'toko',
    kind: 'Harga grosir & tempo',
    title: 'Kemitraan Toko Rohani',
    who: 'Untuk toko benda rohani dan koperasi paroki yang butuh pasokan rutin.',
    points: ['Katalog 18 lini patung & salib', 'Cek stok cepat lewat admin atau asisten', 'Tersedia pembayaran tempo'],
    cta: 'Ajukan kemitraan',
    message: 'Halo Admin Maltajaya, saya dari toko rohani dan ingin bermitra. Nama toko & kota: ',
    chat: 'Bagaimana cara memesan patung atau salib untuk toko maupun gereja?',
    media: MEDIA.toko,
  },
  {
    key: 'gereja',
    kind: 'Penawaran proyek',
    title: 'Pengadaan & Custom Gereja',
    who: 'Untuk gereja, kapel, gua Maria, dan sekolah, termasuk model di luar katalog.',
    points: ['Ukuran custom sesuai ruang', 'Model khusus dari foto referensi', 'Penawaran tertulis sebelum dikerjakan'],
    cta: 'Minta penawaran',
    message: 'Halo Admin Maltajaya, kami dari gereja/paroki ingin meminta penawaran. Kebutuhan (model, ukuran, jumlah): ',
    chat: 'Apakah bisa membuat patung custom ukuran besar untuk gua Maria?',
    media: MEDIA.gereja,
  },
];

export function Paths() {
  return (
    <section id="jalur" className="scroll-mt-24 py-28 lg:py-40" aria-labelledby="jalur-title">
      <div className={WRAP}>
        <div className="grid gap-8 lg:grid-cols-12">
          <Reveal className="lg:col-span-6">
            <h2 id="jalur-title" className={H2}>
              Satu studio, <em>tiga cara</em> bekerja sama.
            </h2>
          </Reveal>
          <Reveal delay={100} className="lg:col-span-5 lg:col-start-8 lg:self-end">
            <p className="prose-site text-[17px] leading-[1.7] text-ink-soft">
              Beli satu untuk rumah, isi rak toko, atau minta penawaran proyek gereja. Pilih jalur Anda, admin kami melayani
              langsung dari pemilihan model sampai nota dan pengiriman.
            </p>
          </Reveal>
        </div>

        <ul className="mt-16 grid gap-6 md:grid-cols-2 lg:mt-20 lg:grid-cols-3">
          {PATHS.map((p, i) => (
            <Reveal
              as="li"
              key={p.key}
              delay={i * 90}
              className={cx('shadow-warm flex flex-col rounded-card bg-paper p-2', i === 2 && 'md:col-span-2 lg:col-span-1')}
            >
              <Plate media={p.media} shape="soft" className="aspect-[4/3] w-full" sizes="(min-width:1024px) 30vw, (min-width:768px) 45vw, 100vw" />
              <div className="flex flex-1 flex-col px-4 pt-7 pb-4 sm:px-5">
                <h3 className="font-serif text-[1.9rem] leading-[1.1] tracking-tight">{p.title}</h3>
                <p className="mt-1.5 text-[15px] font-medium text-bronze">{p.kind}</p>
                <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">{p.who}</p>
                <ul className="mt-6 space-y-2.5">
                  {p.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-[15px] text-ink">
                      <Check className="mt-0.5 size-4 shrink-0 text-bronze" aria-hidden="true" />
                      {pt}
                    </li>
                  ))}
                </ul>
                <div className="mt-auto pt-8">
                  <a href={waLink(p.message)} target="_blank" rel="noopener noreferrer" className={cx(btn.primary, 'w-full')}>
                    <WhatsAppIcon className="size-4" />
                    {p.cta}
                    <span className="sr-only">(WhatsApp, tab baru)</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => openCatalogChat(p.chat)}
                    className="mt-3 flex min-h-11 w-full items-center justify-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-ink"
                  >
                    <span className="link-underline">atau tanya asisten dulu</span>
                  </button>
                </div>
              </div>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────── Koleksi ───────────────────────── */

const COLLECTIONS = [
  { name: 'Bunda Maria', detail: 'Fatima, Lourdes, Bunda Jawa, Rosa Mystica, Hati Tersuci, Maria Tangan Terbuka', material: 'Fiberglass & resin' },
  { name: 'Yesus Kristus', detail: 'Hati Kudus, Kerahiman Ilahi, Gembala Baik, Kanak-kanak Yesus', material: 'Fiberglass & resin' },
  { name: 'Keluarga Kudus & Pieta', detail: 'Komposisi keluarga dan Pieta untuk rumah, kapel, maupun gereja', material: 'Fiberglass & resin' },
  { name: 'Santo & Santa', detail: 'Santo Yosef, Antonius, Fransiskus, Santa Theresia, Malaikat Pelindung', material: 'Fiberglass & resin' },
  { name: 'Salib kayu', detail: "Salib dinding, salib meja, Benedict's, dan motif Malta, dengan atau tanpa korpus", material: 'Kayu jati, sono, kayu hitam' },
  { name: 'Relief & perlengkapan', detail: 'Relief Perjamuan Kudus, Jalan Salib, perlengkapan Natal, tempat lilin doa', material: 'Fiberglass & resin' },
];

const FINISHES = [
  { name: 'Klasik', swatch: 'bg-[linear-gradient(135deg,#7a4b2a,#c49a6c_55%,#3d6a8a)]' },
  { name: 'Warna halus', swatch: 'bg-[linear-gradient(135deg,#e8d3c6,#c9d7e3)]' },
  { name: 'Ivory', swatch: 'bg-[#efe6d2]' },
  { name: 'Putih', swatch: 'bg-[#fbfaf7]' },
  { name: 'Mutiara', swatch: 'bg-[radial-gradient(circle_at_30%_30%,#ffffff,#e6e1ea_45%,#cfd6dc)]' },
  { name: 'Biru', swatch: 'bg-[#4f6f97]' },
  { name: 'Emas', swatch: 'bg-[linear-gradient(135deg,#a8791d,#e8c66a_50%,#a8791d)]' },
  { name: 'Perak', swatch: 'bg-[linear-gradient(135deg,#8d9094,#e3e5e7_50%,#8d9094)]' },
  { name: 'Tembaga', swatch: 'bg-[linear-gradient(135deg,#7f4424,#d08a5c_50%,#7f4424)]' },
  { name: 'Batik tulis', swatch: 'swatch-batik' },
];

const WOODS = [
  { name: 'Jati', swatch: 'bg-[linear-gradient(100deg,#9b6a3c,#b98450_40%,#8c5d33_70%,#a87443)]' },
  { name: 'Sono', swatch: 'bg-[linear-gradient(100deg,#4a2a1c,#6b3c27_45%,#3d2217_75%,#5c3322)]' },
  { name: 'Kayu hitam', swatch: 'bg-[linear-gradient(100deg,#1e1814,#3a2e26_45%,#191410)]' },
];

// Foto produk menunggu sesi foto asli Maltajaya; sementara koleksi tampil sebagai kartu teks.
function CollectionCard({ item, index }) {
  return (
    <Reveal as="li" delay={(index % 3) * 80} className="shadow-warm flex flex-col rounded-card bg-alabaster p-7 sm:p-8">
      <h3 className="font-serif text-[1.85rem] leading-tight tracking-tight">{item.name}</h3>
      <p className="mt-3 flex-1 text-[15px] leading-relaxed text-ink-soft">
        {item.detail}. <span className="text-stone">{item.material}.</span>
      </p>
      <button
        type="button"
        onClick={() => openCatalogChat(`Model ${item.name} apa saja yang tersedia, dan ukurannya berapa?`)}
        className="group mt-8 inline-flex min-h-11 items-center gap-2 self-start rounded-chip text-[15px] font-semibold text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
      >
        <span className="link-underline">Tanya stok {item.name.toLowerCase()}</span>
        <ArrowUpRight className="size-4 text-bronze transition-transform duration-500 ease-[var(--ease-out-quint)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
      </button>
    </Reveal>
  );
}

export function Collection() {
  return (
    <section id="koleksi" className="scroll-mt-24 bg-paper py-28 lg:py-40" aria-labelledby="koleksi-title">
      <div className={WRAP}>
        <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-end">
          <Reveal className="max-w-3xl">
            <h2 id="koleksi-title" className={H2}>
              Delapan belas lini, <em>ribuan</em> pilihan ukuran dan warna.
            </h2>
          </Reveal>
          <Reveal delay={100}>
            <button type="button" onClick={() => openCatalogChat()} className="group inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-ink">
              <span className="link-underline">Cek ketersediaan model</span>
              <ArrowUpRight className="size-4 transition-transform duration-500 ease-[var(--ease-out-quint)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </button>
          </Reveal>
        </div>

        <ul className="mt-16 grid gap-6 sm:grid-cols-2 lg:mt-20 lg:grid-cols-3">
          {COLLECTIONS.map((item, i) => (
            <CollectionCard key={item.name} item={item} index={i} />
          ))}
        </ul>

        <div className="mt-28 grid gap-12 border-t border-line pt-14 lg:grid-cols-12">
          <Reveal className="lg:col-span-4">
            <h3 className="font-serif text-[1.9rem] leading-tight tracking-tight">Sentuhan akhir</h3>
            <p className="mt-4 max-w-sm text-[15px] leading-relaxed text-ink-soft">
              Satu model dapat dibuat dalam banyak warna, termasuk motif batik tulis khas Yogyakarta yang dilukis tangan.
            </p>
          </Reveal>
          <div className="space-y-10 lg:col-span-8">
            <Reveal delay={80}>
              <p className="text-[15px] font-medium text-ink">Patung fiberglass</p>
              <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-5">
                {FINISHES.map((f) => (
                  <li key={f.name} className="flex items-center gap-3 text-sm text-ink">
                    <span className={cx('size-8 shrink-0 rounded-chip ring-1 ring-ink/10 ring-inset', f.swatch)} aria-hidden="true" />
                    {f.name}
                  </li>
                ))}
              </ul>
            </Reveal>
            <Reveal delay={140}>
              <p className="text-[15px] font-medium text-ink">Salib kayu</p>
              <ul className="mt-5 grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-5">
                {WOODS.map((w) => (
                  <li key={w.name} className="flex items-center gap-3 text-sm text-ink">
                    <span className={cx('h-8 w-12 shrink-0 rounded-chip ring-1 ring-ink/10 ring-inset', w.swatch)} aria-hidden="true" />
                    {w.name}
                  </li>
                ))}
              </ul>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Panduan ukuran ───────────────────────── */

// Tinggi dalam cm; skala gambar 1 cm = 1,1 unit SVG.
const SCALE = 1.1;
const BASE_Y = 372;
const SIZES = [
  { cm: 15, place: 'Meja kerja & hadiah', x: 70 },
  { cm: 30, place: 'Meja doa', x: 175 },
  { cm: 60, place: 'Sudut doa keluarga', x: 305 },
  { cm: 120, place: 'Kapel & sekolah', x: 470 },
  { cm: 300, place: 'Gua Maria & gereja', x: 860 },
];
const HUMAN = { cm: 170, x: 660 };
const FIGURE_PATH =
  'M50 16c-10 0-17 8-17 18 0 5 1.5 9 4 12.5C27 52 20 66 18 86l-7 104h78l-7-104c-2-20-9-34-19-39.5 2.5-3.5 4-7.5 4-12.5 0-10-7-18-17-18z';

function ScaleFigure({ cm, x }) {
  // Siluet di FIGURE_PATH membentang dari y=16 (puncak kepala) sampai y=190 (alas).
  // Diskalakan agar alas tepat menapak di garis dasar dan puncaknya tepat di tinggi cm.
  const s = (cm * SCALE) / (190 - 16);
  return <path d={FIGURE_PATH} fill="url(#size-gold)" transform={`translate(${x - 50 * s} ${BASE_Y - 190 * s}) scale(${s})`} />;
}

export function SizeGuide() {
  const humanH = HUMAN.cm * SCALE;
  return (
    <section id="ukuran" className="scroll-mt-24 py-28 lg:py-36" aria-labelledby="ukuran-title">
      <div className={cx(WRAP, 'grid gap-12 lg:grid-cols-12 lg:gap-10')}>
        <Reveal className="lg:col-span-4">
          <h2 id="ukuran-title" className="display text-[clamp(2.1rem,4vw,3.4rem)]">
            Dari meja doa <em>hingga</em> gua Maria.
          </h2>
          <p className="prose-site mt-6 max-w-sm text-[15px] leading-[1.75] text-ink-soft">
            Bingung memilih ukuran? Berikut beberapa contoh ukuran dibandingkan dengan tinggi orang dewasa, lengkap dengan
            tempat yang cocok. Butuh ukuran lain, lebih kecil maupun lebih besar? Tanyakan saja ke admin.
          </p>
        </Reveal>
        <Reveal delay={100} className="min-w-0 lg:col-span-8">
          <figure>
            <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
              <svg viewBox="0 0 960 430" className="h-auto w-full min-w-[640px]" role="img" aria-labelledby="ukuran-svg-title">
                <title id="ukuran-svg-title">
                  Perbandingan tinggi patung 15, 30, 60, 120, dan 300 cm dengan orang dewasa 170 cm
                </title>
                <defs>
                  <linearGradient id="size-gold" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0" stopColor="#f1da76" />
                    <stop offset="0.55" stopColor="#d9b450" />
                    <stop offset="1" stopColor="#b88d35" />
                  </linearGradient>
                </defs>
                {/* garis bantu tiap 50 cm */}
                {[50, 100, 150, 200, 250, 300].map((cm) => (
                  <g key={cm}>
                    <line x1="0" x2="960" y1={BASE_Y - cm * SCALE} y2={BASE_Y - cm * SCALE} stroke="#0f2227" strokeOpacity="0.07" />
                    <text x="0" y={BASE_Y - cm * SCALE - 6} fontSize="11" fill="#5c6766" fontFamily="inherit">
                      {cm} cm
                    </text>
                  </g>
                ))}
                {SIZES.map((s) => (
                  <g key={s.cm}>
                    <ScaleFigure cm={s.cm} x={s.x} />
                    <text x={s.x} y={BASE_Y - s.cm * SCALE - 10} textAnchor="middle" fontSize="15" fontWeight="600" fill="#0f2227">
                      {s.cm} cm
                    </text>
                    <text x={s.x} y={BASE_Y + 30} textAnchor="middle" fontSize="12.5" fill="#3f4b4c">
                      {s.place}
                    </text>
                  </g>
                ))}
                {/* orang dewasa sebagai pembanding */}
                <g stroke="#0f2227" strokeOpacity="0.45" strokeDasharray="4 4" fill="none" strokeWidth="1.5">
                  <circle cx={HUMAN.x} cy={BASE_Y - humanH + 13} r="12" />
                  <path
                    d={`M${HUMAN.x - 24} ${BASE_Y} L${HUMAN.x - 22} ${BASE_Y - humanH * 0.52} Q${HUMAN.x - 22} ${BASE_Y - humanH * 0.82} ${HUMAN.x} ${BASE_Y - humanH * 0.84} Q${HUMAN.x + 22} ${BASE_Y - humanH * 0.82} ${HUMAN.x + 22} ${BASE_Y - humanH * 0.52} L${HUMAN.x + 24} ${BASE_Y}`}
                  />
                </g>
                <text x={HUMAN.x} y={BASE_Y - humanH - 10} textAnchor="middle" fontSize="12.5" fill="#5c6766">
                  Orang dewasa ±170 cm
                </text>
                <line x1="0" x2="960" y1={BASE_Y} y2={BASE_Y} stroke="#0f2227" strokeOpacity="0.5" />
              </svg>
            </div>
            <figcaption className="mt-4 text-xs text-stone">Ilustrasi skala. Tersedia juga ukuran di antara contoh-contoh ini.</figcaption>
          </figure>
        </Reveal>
      </div>
    </section>
  );
}

/* ───────────────────────── Cerita pengerjaan ───────────────────────── */

const STEPS = [
  { title: 'Dicetak & dirapikan', body: 'Fiberglass dan resin dicetak dari model induk, lalu sambungan dan permukaannya dihaluskan oleh perajin sebelum masuk meja cat.' },
  { title: 'Dirias dengan tangan', body: 'Wajah, tangan, dan lipatan jubah dicat satu per satu. Warna dapat dipilih dari klasik dan ivory hingga emas atau batik tulis.' },
  { title: 'Diperiksa satu per satu', body: 'Kerapian bentuk, sambungan kayu, kehalusan cat, dan rias wajah diperiksa. Yang belum layak diperbaiki dulu, bukan dikirim.' },
  { title: 'Dikemas untuk perjalanan jauh', body: 'Plastik pelindung dan bubble wrap tebal di bagian rawan seperti tangan, mahkota, dan ujung salib. Patung besar dan kiriman jauh diperkuat rangka peti kayu, dan peti bisa diminta untuk tujuan mana pun.' },
];

const SPECS = [
  { label: 'Bahan patung', value: 'Fiberglass & resin' },
  { label: 'Bahan salib', value: 'Kayu jati, sono, kayu hitam' },
  { label: 'Ukuran', value: 'Bisa custom sesuai kebutuhan' },
  { label: 'Pengerjaan cetak', value: '7–21 hari kerja' },
];

export function Craft() {
  return (
    <section id="pengerjaan" data-surface="dark" className="night-mesh scroll-mt-24 py-28 text-alabaster lg:py-40" aria-labelledby="pengerjaan-title">
      <div className={cx(WRAP, 'grid gap-16 lg:grid-cols-12 lg:gap-10')}>
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-32">
            <Reveal>
              <h2 id="pengerjaan-title" className="display display-dark text-[clamp(2.3rem,4.6vw,4rem)]">
                Dari cetakan sampai peti kayu, <em>melewati tangan</em> yang sama telitinya.
              </h2>
            </Reveal>
            <Reveal delay={120}>
              <dl className="mt-12 grid grid-cols-2 gap-x-8 gap-y-7">
                {SPECS.map((s) => (
                  <div key={s.label}>
                    <dt className="text-sm text-mist">{s.label}</dt>
                    <dd className="mt-1 text-[17px] leading-snug">{s.value}</dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          </div>
        </div>

        <ol className="lg:col-span-6 lg:col-start-7">
          {STEPS.map((s, i) => (
            <Reveal as="li" key={s.title} className="border-t border-night-line py-10 first:border-t-0 first:pt-0 lg:py-14">
              <div className="grid grid-cols-[auto_1fr] gap-x-6 sm:gap-x-10">
                <span className="gold-text font-serif text-[clamp(2.6rem,5vw,4.25rem)] pt-[0.08em] leading-[1.05] tabular-nums" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <h3 className="font-serif text-[clamp(1.5rem,2.4vw,2rem)] leading-tight tracking-tight">{s.title}</h3>
                  <p className="mt-4 max-w-md text-base leading-[1.75] text-mist">{s.body}</p>
                </div>
              </div>
            </Reveal>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ───────────────────────── Testimoni ───────────────────────── */

// Hanya untuk melihat tata letak saat pengembangan. Tidak pernah tampil di build rilis.
export function Testimonials() {
  // Testimoni contoh hanya tampil saat pengembangan; versi rilis menunggu testimoni asli.
  if (TESTIMONIALS.length === 0 || (TESTIMONIALS_ARE_SAMPLE && !import.meta.env.DEV)) return null;
  const items = TESTIMONIALS;
  return (
    <section className="bg-paper py-28 lg:py-36" aria-labelledby="testimoni-title">
      <div className={WRAP}>
        <Reveal className="max-w-3xl">
          <h2 id="testimoni-title" className={H2}>
            Dipercaya paroki <em>dan toko</em> di berbagai kota.
          </h2>
        </Reveal>
        <ul className="mt-16 grid gap-6 md:grid-cols-3">
          {items.map((t, i) => (
            <Reveal as="li" key={t.name} delay={i * 80} className="shadow-warm flex flex-col rounded-card bg-alabaster p-7">
              <Quote className="size-6 text-gold-deep" aria-hidden="true" />
              <blockquote className="mt-5 flex-1 font-serif text-[1.3rem] leading-[1.45] tracking-tight">{t.quote}</blockquote>
              <p className="mt-8 text-[15px]">
                <span className="font-semibold">{t.name}</span>
                <span className="block text-stone">
                  {t.role}, {t.city}
                </span>
              </p>
            </Reveal>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────── Pengiriman & perawatan ───────────────────────── */

const ASSURANCE = [
  {
    title: 'Pengiriman',
    items: [
      'Ekspedisi kargo darat atau laut langganan ke seluruh Indonesia.',
      'Rangka peti kayu bisa diminta untuk tujuan mana pun, dan disarankan untuk patung besar atau kiriman jauh.',
      `Bisa diambil langsung di gudang, ${COMPANY.hours}.`,
    ],
  },
  {
    title: 'Perawatan',
    items: [
      'Letakkan di ruang teduh dan kering, jauh dari terik matahari langsung.',
      'Bersihkan debu dengan kuas halus atau kain kering yang lembut.',
      'Hindari cairan kimia keras agar cat dan rias wajah tetap awet.',
    ],
  },
  {
    title: 'Jika ada kendala',
    items: [
      'Foto atau video kondisi barang saat peti dibuka, beserta nomor nota.',
      'Sampaikan dalam 2 × 24 jam sejak barang diterima.',
      'Setiap laporan diteruskan langsung ke pemilik usaha untuk penggantian atau perbaikan.',
    ],
  },
];

export function Assurance() {
  return (
    <section className="py-28 lg:py-36" aria-labelledby="jaminan-title">
      <div className={WRAP}>
        <Reveal className="max-w-3xl">
          <h2 id="jaminan-title" className="display text-[clamp(2.1rem,4vw,3.4rem)]">
            Sampai dengan utuh, <em>dan tetap indah</em> setelahnya.
          </h2>
        </Reveal>
        <div className="mt-16 grid gap-12 md:grid-cols-3 md:gap-0">
          {ASSURANCE.map((col, i) => (
            <Reveal key={col.title} delay={i * 90} className={cx('md:px-8', i === 0 && 'md:pl-0', i > 0 && 'md:border-l md:border-line')}>
              <h3 className="font-serif text-2xl tracking-tight">{col.title}</h3>
              <ul className="mt-6 space-y-4">
                {col.items.map((t) => (
                  <li key={t} className="flex gap-3 text-[15px] leading-relaxed text-ink-soft">
                    <span className="mt-[0.6em] h-px w-3 shrink-0 bg-bronze" aria-hidden="true" />
                    {t}
                  </li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Custom untuk gereja ───────────────────────── */

const CUSTOM_STEPS = [
  { title: 'Kirim referensi', body: 'Foto model, ukuran ruang, dan warna yang diinginkan.' },
  { title: 'Penawaran tertulis', body: 'Rincian harga, waktu pengerjaan, dan ongkos kirim.' },
  { title: 'Pengerjaan', body: '7–21 hari kerja, lebih lama untuk ukuran besar dan model rumit.' },
  { title: 'Pengiriman', body: 'Dikemas sesuai ukuran dan tujuan, dengan peti kayu bila perlu, lalu dikirim lewat ekspedisi kargo.' },
];

export function Custom() {
  return (
    <section id="custom" className="scroll-mt-24 bg-paper py-28 lg:py-40" aria-labelledby="custom-title">
      <div className={cx(WRAP, 'grid gap-14 lg:grid-cols-12 lg:gap-10')}>
        <div className="lg:col-span-6">
          <Reveal>
            <h2 id="custom-title" className="display max-w-xl text-[clamp(2.4rem,4.6vw,4rem)]">
              Ukuran dan model <em>sesuai kebutuhan</em>, dibuat dari foto referensi Anda.
            </h2>
            <p className="prose-site mt-6 max-w-lg text-[17px] leading-[1.7] text-ink-soft">
              Untuk gereja, kapel, gua Maria, sekolah, hingga toko yang membutuhkan model di luar katalog. Ukuran, warna, dan
              motif batik tulis dapat disesuaikan.
            </p>
          </Reveal>
          <Reveal delay={120} className="mt-10 flex flex-wrap gap-3">
            <a
              href={waLink('Halo Admin Maltajaya, kami ingin meminta penawaran pesanan custom. Model, ukuran, dan lokasi: ')}
              target="_blank"
              rel="noopener noreferrer"
              className={btn.primary}
            >
              Minta penawaran
              <ArrowRight className="size-4" aria-hidden="true" />
              <span className="sr-only">(WhatsApp, tab baru)</span>
            </a>
          </Reveal>
        </div>

        <div className="lg:col-span-5 lg:col-start-8">
          <Reveal>
            <Plate media={MEDIA.custom} className="aspect-[3/4] w-full" sizes="(min-width:1024px) 36vw, 100vw" />
          </Reveal>
          <ol className="mt-12 border-t border-line">
            {CUSTOM_STEPS.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 60} className="grid grid-cols-[2.5rem_1fr] border-b border-line py-5">
                <span className="text-xs text-stone tabular-nums">0{i + 1}</span>
                <div>
                  <h3 className="text-[15px] font-semibold">{s.title}</h3>
                  <p className="mt-1 text-[15px] leading-relaxed text-ink-soft">{s.body}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Tanya jawab ───────────────────────── */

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

export function Faq() {
  return (
    <section id="tanya-jawab" className="scroll-mt-24 py-28 lg:py-40" aria-labelledby="faq-title">
      <div className={cx(WRAP, 'grid gap-12 lg:grid-cols-12 lg:gap-10')}>
        <Reveal className="lg:col-span-4">
          <h2 id="faq-title" className="display text-[clamp(2.1rem,4vw,3.4rem)]">
            Yang sering <em>ditanyakan</em>.
          </h2>
          <p className="mt-6 max-w-xs text-[15px] leading-relaxed text-ink-soft">
            Belum terjawab?{' '}
            <button type="button" onClick={() => openCatalogChat()} className="link-underline font-semibold text-ink">
              Tanya asisten kami
            </button>
            .
          </p>
        </Reveal>
        <div className="border-t border-line lg:col-span-7 lg:col-start-6">
          {FAQ.map((f, i) => (
            <Reveal key={f.q} delay={i * 50}>
              <details className="faq border-b border-line">
                <summary className="flex min-h-16 cursor-pointer rounded-chip items-center justify-between gap-6 py-6 font-serif text-[clamp(1.2rem,2vw,1.5rem)] leading-snug tracking-tight focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink">
                  {f.q}
                  <Plus className="faq-icon size-5 shrink-0 text-bronze" aria-hidden="true" />
                </summary>
                <p className="max-w-2xl pb-7 text-[15px] leading-[1.75] text-ink-soft">{f.a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── Ajakan akhir ───────────────────────── */

export function Closing() {
  return (
    <section className="px-2 pb-2 sm:px-4 sm:pb-4" aria-labelledby="closing-title">
      <div className="gold-mesh relative overflow-hidden rounded-card px-5 py-24 text-alabaster sm:px-10 lg:py-36">
        <img
          src="/brand/maltajaya-mark.webp"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute -right-[6%] -bottom-[16%] w-[min(38rem,70vw)] opacity-[0.1] mix-blend-screen"
        />
        <div className="relative mx-auto max-w-[80rem]">
          <Reveal>
            <h2 id="closing-title" className="display display-dark max-w-4xl text-[clamp(2.5rem,6vw,5.25rem)]">
              Ceritakan kebutuhan Anda. <em>Kami bantu</em> sampai barang tiba.
            </h2>
          </Reveal>
          <Reveal delay={120} className="mt-12 flex flex-wrap gap-3">
            <a
              href={waLink('Halo Admin Maltajaya, saya ingin berkonsultasi tentang pesanan.')}
              target="_blank"
              rel="noopener noreferrer"
              className={btn.primary}
            >
              <WhatsAppIcon className="size-4" />
              Konsultasi lewat WhatsApp
              <span className="sr-only">(tab baru)</span>
            </a>
            <button type="button" onClick={() => openCatalogChat()} className={btn.ghostDark}>
              Tanya asisten 24 jam
            </button>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
