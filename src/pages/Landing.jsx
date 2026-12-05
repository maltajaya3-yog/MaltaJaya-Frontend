import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  ChartColumn,
  ClipboardCheck,
  Crown,
  Download,
  Hammer,
  Landmark,
  LockKeyhole,
  Package,
  Plus,
  ReceiptText,
  ShieldCheck,
  Store,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABEL } from '../config/roles';
import { HOME_PATH } from '../components/RouteGuards';
import BrandLogo from '../components/BrandLogo';
import CatalogChatWidget from '../components/CatalogChatWidget';

const MASALAH = [
  { judul: 'Nota tulis tangan', isi: 'Nota dibuat manual sehingga rawan salah hitung, dan stok harus dikurangi terpisah.' },
  { judul: 'Salah kemas', isi: 'Barang yang dikemas tidak selalu sesuai pesanan karena tidak ada daftar cek dari nota.' },
  { judul: 'Piutang tersebar di Excel', isi: 'Tagihan toko tempo dicatat di banyak file, sulit melihat siapa yang perlu ditagih.' },
  { judul: 'Gaji borongan dihitung manual', isi: 'Jumlah patung lolos QC per perajin direkap ulang setiap periode gajian.' },
];

const ALUR = [
  { judul: 'Nota dibuat', isi: 'Ketik kode patung, detail terisi otomatis. Stok langsung terpotong saat nota disimpan.' },
  { judul: 'Kekurangan ke produksi', isi: 'Jika stok tidak cukup, sisa pesanan dicatat sebagai kebutuhan produksi.' },
  { judul: 'Diperiksa QC', isi: 'Hanya patung yang lolos QC yang menambah stok. Yang belum layak kembali diperbaiki.' },
  { judul: 'Gaji & kas', isi: 'Patung lolos QC menjadi dasar gaji borongan. Pembayaran tercatat di kas bulanan.' },
];

const MODUL = [
  { icon: Package, judul: 'Patung & stok', isi: 'Stok barang jadi beserta riwayat setiap mutasi masuk dan keluar.' },
  { icon: ReceiptText, judul: 'Nota penjualan', isi: 'Nota A4 siap cetak, tunai atau tempo, dengan kolom cek untuk packing.' },
  { icon: Hammer, judul: 'Produksi', isi: 'Kebutuhan produksi, batch per perajin, dan perbaikan hasil QC.' },
  { icon: ClipboardCheck, judul: 'Quality control', isi: 'Antrean pemeriksaan dan riwayat hasil QC.' },
  { icon: Store, judul: 'Piutang toko', isi: 'Buku debit, kredit, dan saldo per toko, mengikuti format yang sudah dipakai.' },
  { icon: Wallet, judul: 'Payroll 2 mingguan', isi: 'Gaji borongan per patung lolos QC dan gaji harian staf.' },
  { icon: Landmark, judul: 'Kas bulanan', isi: 'Saldo awal, pemasukan, pengeluaran, dan saldo akhir setiap bulan.' },
  { icon: ChartColumn, judul: 'Dasbor & risiko piutang', isi: 'Grafik penjualan dan kas, prioritas penagihan, dan skor risiko keterlambatan.' },
];

const PERAN = [
  { role: 'owner_manager', icon: Crown, penuh: true, isi: 'Akses penuh ke semua modul, termasuk keuangan dan dasbor.', akses: ['Semua modul', 'Keuangan & kas', 'Dasbor & risiko'] },
  { role: 'inventory', icon: Package, isi: 'Mengelola stok dan penjualan ke toko.', akses: ['Stok & mutasi', 'Nota penjualan', 'Data toko', 'Ajukan kebutuhan produksi'] },
  { role: 'produksi', icon: Hammer, isi: 'Mengerjakan pesanan yang kurang stok.', akses: ['Lihat stok & kebutuhan', 'Catat batch produksi', 'Perbaikan hasil QC'] },
  { role: 'qc', icon: ClipboardCheck, isi: 'Memastikan hanya patung layak yang masuk stok.', akses: ['Antrean QC', 'Riwayat pemeriksaan'] },
];

function SectionHeading({ eyebrow, title, children }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-medium tracking-wide text-brand-700 uppercase">{eyebrow}</p>
      <h2 className="mt-1.5 text-2xl font-semibold text-slate-900">{title}</h2>
      {children && <p className="mt-2 text-sm leading-relaxed text-slate-600">{children}</p>}
    </div>
  );
}

/** Cuplikan dashboard di dalam bingkai browser. Angkanya ilustrasi, bukan data operasional. */
const STAT_PREVIEW = [
  { label: 'Total stok', value: '1.284', unit: 'pcs', note: '+12%', noteText: 'dari bulan lalu', icon: Package, tone: 'bg-brand-100 text-brand-700' },
  { label: 'Stok menipis', value: '7', unit: 'kode', note: '+2', noteText: 'dari kemarin', icon: AlertTriangle, tone: 'bg-amber-100 text-amber-600', warn: true },
  { label: 'Nota bulan ini', value: '64', unit: 'nota', note: '+8%', noteText: 'dari minggu lalu', icon: ReceiptText, tone: 'bg-emerald-100 text-emerald-600' },
  { label: 'Piutang berjalan', value: 'Rp48,2 jt', note: '-5%', noteText: 'dari bulan lalu', icon: Wallet, tone: 'bg-violet-100 text-violet-600' },
];

const AKTIVITAS_PREVIEW = [
  { icon: ReceiptText, tone: 'bg-brand-50 text-brand-700', judul: 'Nota NJ-0412 disimpan', isi: 'Toko contoh · 3 Patung Bunda Maria 60 cm', waktu: '5 menit lalu' },
  { icon: ClipboardCheck, tone: 'bg-emerald-50 text-emerald-600', judul: 'Batch B-118 lolos QC', isi: '12 Salib dinding 50 cm masuk stok', waktu: '32 menit lalu' },
  { icon: Hammer, tone: 'bg-amber-50 text-amber-600', judul: 'Kebutuhan produksi baru', isi: '8 Patung Hati Kudus 40 cm', waktu: '1 jam lalu' },
];

function DashboardPreview() {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-[0_30px_80px_-20px_rgb(27_45_94/0.3)]" aria-hidden="true">
      <div className="relative flex items-center border-b border-slate-200 bg-slate-50 px-4 py-3">
        <div className="flex gap-1.5">
          <span className="size-3 rounded-full bg-red-400" />
          <span className="size-3 rounded-full bg-amber-400" />
          <span className="size-3 rounded-full bg-emerald-400" />
        </div>
        <div className="absolute left-1/2 -translate-x-1/2 rounded-md border border-slate-200 bg-white px-4 py-1 text-xs text-slate-500">
          maltajaya.app/beranda
        </div>
      </div>

      <div className="bg-slate-50/60 p-4 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-3 text-left">
          <div>
            <p className="text-lg font-semibold text-slate-900 sm:text-xl">Ringkasan Beranda</p>
            <p className="text-sm text-slate-500">Selamat datang kembali, Owner</p>
          </div>
          <div className="hidden gap-2 sm:flex">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700">
              <Download className="size-3.5" /> Ekspor
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-medium text-white">
              <Plus className="size-3.5" /> Nota baru
            </span>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {STAT_PREVIEW.map(({ label, value, unit, note, noteText, icon: Icon, tone, warn }) => (
            <div key={label} className="rounded-xl border border-slate-200/80 bg-white p-4 text-left">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className={`mt-1 text-xl font-semibold whitespace-nowrap tabular-nums sm:text-2xl ${warn ? 'text-amber-600' : 'text-slate-900'}`}>
                    {value}
                    {unit && <span className="ml-1 text-xs font-normal text-slate-400">{unit}</span>}
                  </p>
                </div>
                <span className={`hidden size-9 shrink-0 items-center justify-center rounded-lg sm:flex ${tone}`}>
                  <Icon className="size-4" />
                </span>
              </div>
              <p className="mt-3 text-xs text-slate-500">
                <span className={warn ? 'text-amber-600' : 'text-emerald-600'}>{note}</span> {noteText}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4 rounded-xl border border-slate-200/80 bg-white p-4 text-left">
          <p className="text-sm font-semibold text-slate-900">Aktivitas terbaru</p>
          <ul className="mt-3 divide-y divide-slate-100">
            {AKTIVITAS_PREVIEW.map(({ icon: Icon, tone, judul, isi, waktu }) => (
              <li key={judul} className="flex items-center gap-3 py-2.5">
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${tone}`}>
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-slate-800">{judul}</p>
                  <p className="truncate text-xs text-slate-500">{isi}</p>
                </div>
                <span className="hidden text-xs whitespace-nowrap text-slate-400 sm:block">{waktu}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const { user } = useAuth();
  const cta = user
    ? { to: HOME_PATH, label: 'Buka dashboard' }
    : { to: '/login', label: 'Masuk ke sistem' };

  return (
    <div className="min-h-dvh bg-slate-50">
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        Lewati ke konten
      </a>

      <header className="sticky top-0 z-30 border-b border-white/60 bg-white/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <BrandLogo />
          <nav aria-label="Navigasi halaman" className="hidden items-center gap-8 text-sm text-slate-600 md:flex">
            <a href="#latar" className="hover:text-slate-900">Latar belakang</a>
            <a href="#alur" className="hover:text-slate-900">Alur kerja</a>
            <a href="#modul" className="hover:text-slate-900">Modul</a>
            <a href="#peran" className="hover:text-slate-900">Hak akses</a>
          </nav>
          <Link
            to={cta.to}
            className="inline-flex h-10 items-center rounded-lg bg-slate-900 px-4 text-sm font-medium text-white transition-colors hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            {user ? 'Dashboard' : 'Masuk'}
          </Link>
        </div>
      </header>

      <main id="konten">
        {/* Hero */}
        <section className="hero-bg -mt-16 border-b border-slate-200 pt-16">
          <div className="mx-auto max-w-6xl px-4 pt-16 pb-16 text-center sm:px-6 lg:pt-20 lg:pb-24">
            <p className="inline-flex items-center rounded-full bg-brand-100/80 px-3.5 py-1.5 text-xs font-medium text-brand-800 sm:text-sm">
              Kerajinan patung &amp; salib · Bantul, Yogyakarta
            </p>
            <h1 className="mx-auto mt-6 max-w-4xl text-4xl leading-[1.08] font-semibold tracking-tight text-slate-900 sm:text-5xl lg:text-7xl">
              Operasional Lebih Rapi
              <br />
              untuk <span className="text-brand-600">Maltajaya</span>
            </h1>
            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Stok, nota, produksi, QC, piutang, gaji, dan kas dalam satu sistem. Setiap nota memotong stok otomatis, tanpa merekap ulang.
            </p>
            <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
              <Link
                to={cta.to}
                className="inline-flex h-12 items-center gap-2 rounded-lg bg-brand-700 px-6 text-base font-medium text-white shadow-lg shadow-brand-700/30 transition-colors hover:bg-brand-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-700"
              >
                {cta.label}
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
              <a
                href="#alur"
                className="inline-flex h-12 items-center rounded-lg border border-slate-300 bg-white/70 px-6 text-base font-medium text-slate-800 transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400"
              >
                Lihat alur kerja
              </a>
            </div>

            <div className="mx-auto mt-16 max-w-5xl">
              <DashboardPreview />
            </div>
          </div>
        </section>

        {/* Masalah yang diselesaikan */}
        <section id="latar" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-14 sm:px-6">
          <SectionHeading eyebrow="Latar belakang" title="Pekerjaan yang selama ini dicatat manual">
            Sistem ini disusun dari hasil wawancara dengan pengelola usaha, untuk menggantikan pencatatan yang paling sering menimbulkan selisih.
          </SectionHeading>
          <ul className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {MASALAH.map((m) => (
              <li key={m.judul} className="card p-5">
                <h3 className="text-sm font-semibold text-slate-900">{m.judul}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{m.isi}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Alur kerja */}
        <section id="alur" className="scroll-mt-16 border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
            <SectionHeading eyebrow="Alur kerja" title="Dari nota sampai gajian, datanya tersambung">
              Satu kejadian cukup dicatat sekali. Modul lain membaca data yang sama, sehingga stok, produksi, dan keuangan tidak saling berbeda.
            </SectionHeading>
            <ol className="mt-8 grid gap-4 md:grid-cols-4">
              {ALUR.map(({ judul, isi }, i) => (
                <li key={judul} className="relative rounded-lg border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-center gap-2">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-700 text-xs font-semibold text-white">{i + 1}</span>
                    <h3 className="text-sm font-semibold text-slate-900">{judul}</h3>
                  </div>
                  <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{isi}</p>
                  {i < ALUR.length - 1 && (
                    <ArrowRight
                      className="absolute top-1/2 -right-3.5 z-10 hidden size-5 -translate-y-1/2 rounded-full bg-white p-0.5 text-slate-400 md:block"
                      aria-hidden="true"
                    />
                  )}
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Modul */}
        <section id="modul" className="mx-auto max-w-6xl scroll-mt-16 px-4 py-14 sm:px-6">
          <SectionHeading eyebrow="Modul" title="Yang tersedia di dalam sistem" />
          <ul className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
            {MODUL.map(({ icon: Icon, judul, isi }) => (
              <li key={judul} className="flex gap-3">
                <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-700">
                  <Icon className="size-4.5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">{judul}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-600">{isi}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        {/* Hak akses */}
        <section id="peran" className="scroll-mt-16 border-t border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:py-20">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <SectionHeading eyebrow="Hak akses" title="Setiap peran hanya melihat yang ia kerjakan">
                Menu dan aksi menyesuaikan peran akun. Data keuangan hanya terbuka untuk Owner dan Manajer.
              </SectionHeading>
              <div className="flex max-w-sm items-start gap-3 rounded-xl border border-brand-100 bg-brand-50/70 p-4">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white text-brand-700 shadow-sm">
                  <LockKeyhole className="size-4" aria-hidden="true" />
                </span>
                <p className="text-sm leading-relaxed text-slate-600">
                  Akun dibuat oleh pengelola. Tidak ada pendaftaran mandiri, dan halaman ini bukan katalog publik.
                </p>
              </div>
            </div>

            <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PERAN.map(({ role, icon: Icon, penuh, isi, akses }) => (
                <li
                  key={role}
                  className={`flex flex-col rounded-2xl border p-5 transition-shadow hover:shadow-md ${
                    penuh ? 'border-brand-200 bg-linear-to-b from-brand-50 to-white' : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`flex size-10 items-center justify-center rounded-xl ${
                        penuh ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      <Icon className="size-5" aria-hidden="true" />
                    </span>
                    {penuh && (
                      <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-medium text-brand-800">Akses penuh</span>
                    )}
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-slate-900">{ROLE_LABEL[role]}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-slate-500">{isi}</p>
                  <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4">
                    {akses.map((a) => (
                      <li key={a} className="flex items-start gap-2 text-sm text-slate-700">
                        <Check className="mt-0.5 size-4 shrink-0 text-emerald-600" aria-hidden="true" />
                        {a}
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* Ajakan masuk */}
        <section className="bg-white">
          <div className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:pb-20">
            <div className="relative overflow-hidden rounded-3xl bg-linear-to-br from-brand-700 via-brand-800 to-brand-900 px-6 py-14 text-center shadow-[0_30px_80px_-30px_rgb(27_45_94/0.6)] sm:px-12">
              <div className="pointer-events-none absolute -top-24 -left-16 size-72 rounded-full bg-white/10" aria-hidden="true" />
              <div className="pointer-events-none absolute -right-20 -bottom-28 size-80 rounded-full bg-brand-400/20" aria-hidden="true" />
              <div className="pointer-events-none absolute top-10 right-1/4 size-24 rounded-full bg-emerald-300/10" aria-hidden="true" />

              <div className="relative">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-100 ring-1 ring-white/15">
                  <ShieldCheck className="size-3.5" aria-hidden="true" />
                  Khusus tim internal Maltajaya
                </span>
                <h2 className="mx-auto mt-5 max-w-2xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">Sudah punya akun?</h2>
                <p className="mx-auto mt-3 max-w-xl text-base text-brand-100">
                  Masuk dengan akun yang diberikan pengelola untuk mulai mencatat nota, produksi, dan keuangan hari ini.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    to={cta.to}
                    className="inline-flex h-12 items-center gap-2 rounded-lg bg-white px-6 text-base font-medium text-brand-800 shadow-lg shadow-black/10 transition-colors hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    {cta.label}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </Link>
                  <a
                    href="#modul"
                    className="inline-flex h-12 items-center rounded-lg px-6 text-base font-medium text-white ring-1 ring-white/30 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Lihat modul
                  </a>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-slate-50">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.6fr_1fr_1fr]">
          <div>
            <BrandLogo />
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-500">
              Sistem operasional dan administrasi internal untuk usaha kerajinan patung &amp; salib di Bantul, Yogyakarta.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Jelajahi</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li><a href="#latar" className="hover:text-slate-900">Latar belakang</a></li>
              <li><a href="#alur" className="hover:text-slate-900">Alur kerja</a></li>
              <li><a href="#modul" className="hover:text-slate-900">Modul</a></li>
              <li><a href="#peran" className="hover:text-slate-900">Hak akses</a></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900">Sistem</p>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li><Link to={cta.to} className="hover:text-slate-900">{user ? 'Buka dashboard' : 'Masuk'}</Link></li>
              <li>Akun dari pengelola</li>
              <li>Data prototype sintetis</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-slate-200">
          <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-5 text-xs text-slate-500 sm:flex-row sm:justify-between sm:px-6">
            <p>© 2026 Maltajaya · Sistem Operasional &amp; Administrasi Internal</p>
            <p>Prototype Capstone Asah 2026 · tim A26-CS197</p>
          </div>
        </div>
      </footer>

      <CatalogChatWidget />
    </div>
  );
}
