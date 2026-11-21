import {
  ArrowRight,
  ChartColumn,
  ClipboardCheck,
  Hammer,
  Landmark,
  LockKeyhole,
  Package,
  ReceiptText,
  Store,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABEL } from '../config/roles';
import { HOME_PATH } from '../components/RouteGuards';
import { ButtonLink } from '../components/ui';

const MASALAH = [
  { judul: 'Nota tulis tangan', isi: 'Nota dibuat manual sehingga rawan salah hitung, dan stok harus dikurangi terpisah.' },
  { judul: 'Salah kemas', isi: 'Barang yang dikemas tidak selalu sesuai pesanan karena tidak ada daftar cek dari nota.' },
  { judul: 'Piutang tersebar di Excel', isi: 'Tagihan toko tempo dicatat di banyak file, sulit melihat siapa yang perlu ditagih.' },
  { judul: 'Gaji borongan dihitung manual', isi: 'Jumlah patung lolos QC per perajin direkap ulang setiap periode gajian.' },
];

const ALUR = [
  { icon: ReceiptText, judul: 'Nota dibuat', isi: 'Ketik kode patung, detail terisi otomatis. Stok langsung terpotong saat nota disimpan.' },
  { icon: Hammer, judul: 'Kekurangan ke produksi', isi: 'Jika stok tidak cukup, sisa pesanan dicatat sebagai kebutuhan produksi.' },
  { icon: ClipboardCheck, judul: 'Diperiksa QC', isi: 'Hanya patung yang lolos QC yang menambah stok. Yang belum layak kembali diperbaiki.' },
  { icon: Wallet, judul: 'Gaji & kas', isi: 'Patung lolos QC menjadi dasar gaji borongan. Pembayaran tercatat di kas bulanan.' },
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
  { role: 'owner', isi: 'Akses penuh ke semua modul, termasuk keuangan dan dasbor.' },
  { role: 'manajer', isi: 'Akses penuh, setara Owner.' },
  { role: 'inventory', isi: 'Stok, nota penjualan, data toko, dan pengajuan kebutuhan produksi.' },
  { role: 'produksi', isi: 'Melihat stok dan kebutuhan, mencatat batch produksi dan perbaikan.' },
  { role: 'qc', isi: 'Memeriksa antrean QC dan melihat riwayat pemeriksaan.' },
];

function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex size-8 items-center justify-center rounded-md bg-brand-700 text-sm font-bold text-brand-50" aria-hidden="true">
        M
      </div>
      <div className="leading-tight">
        <p className="text-sm font-semibold text-slate-900">Maltajaya</p>
        <p className="text-xs text-slate-500">Sistem Internal</p>
      </div>
    </div>
  );
}

function SectionHeading({ eyebrow, title, children }) {
  return (
    <div className="max-w-2xl">
      <p className="text-xs font-medium tracking-wide text-brand-700 uppercase">{eyebrow}</p>
      <h2 className="mt-1.5 text-2xl font-semibold text-slate-900">{title}</h2>
      {children && <p className="mt-2 text-sm leading-relaxed text-slate-600">{children}</p>}
    </div>
  );
}

/** Cuplikan tampilan nota → stok. Angkanya ilustrasi, bukan data operasional. */
function PreviewNota() {
  const rows = [
    { kode: 'P-002', nama: 'Patung Bunda Maria 60 cm', qty: 3, sebelum: 18 },
    { kode: 'S-002', nama: 'Salib Dinding kayu 50 cm', qty: 5, sebelum: 30 },
  ];
  return (
    <div className="card overflow-hidden shadow-sm" aria-hidden="true">
      <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
        <p className="text-xs font-medium text-slate-700">Nota baru · Toko contoh</p>
        <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[11px] font-medium text-amber-800">Tempo 30 hari</span>
      </div>
      <table className="w-full text-xs">
        <thead>
          <tr className="text-left text-slate-500">
            <th className="px-4 pt-3 pb-1.5 font-medium">Kode</th>
            <th className="px-2 pt-3 pb-1.5 font-medium">Barang</th>
            <th className="px-2 pt-3 pb-1.5 text-right font-medium">Qty</th>
            <th className="px-4 pt-3 pb-1.5 text-right font-medium">Stok</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.kode} className="border-t border-slate-100">
              <td className="px-4 py-2 font-mono text-slate-700">{r.kode}</td>
              <td className="px-2 py-2 text-slate-800">{r.nama}</td>
              <td className="px-2 py-2 text-right tabular-nums">{r.qty}</td>
              <td className="px-4 py-2 text-right whitespace-nowrap tabular-nums">
                <span className="text-slate-400 line-through">{r.sebelum}</span>{' '}
                <span className="font-medium text-slate-900">{r.sebelum - r.qty}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center gap-2 border-t border-slate-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
        <span className="size-1.5 rounded-full bg-emerald-600" />
        Nota tersimpan, stok terpotong, mutasi tercatat.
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

      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Brand />
          <nav aria-label="Navigasi halaman" className="hidden items-center gap-6 text-sm text-slate-600 md:flex">
            <a href="#alur" className="hover:text-slate-900">Alur kerja</a>
            <a href="#modul" className="hover:text-slate-900">Modul</a>
            <a href="#peran" className="hover:text-slate-900">Hak akses</a>
          </nav>
          <ButtonLink to={cta.to} size="sm">
            {user ? 'Dashboard' : 'Masuk'}
          </ButtonLink>
        </div>
      </header>

      <main id="konten">
        {/* Hero */}
        <section className="border-b border-slate-200 bg-white">
          <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:py-20">
            <div>
              <p className="text-sm font-medium text-brand-700">Kerajinan patung & salib · Bantul, Yogyakarta</p>
              <h1 className="mt-3 text-3xl leading-tight font-semibold text-slate-900 sm:text-4xl">
                Stok, nota, produksi, dan keuangan Maltajaya dalam satu sistem.
              </h1>
              <p className="mt-4 max-w-xl text-base leading-relaxed text-slate-600">
                Sistem operasional dan administrasi internal untuk tim Maltajaya. Setiap nota memotong stok secara otomatis,
                hasil produksi tercatat sampai lolos QC, dan piutang toko, gaji, serta kas bisa dipantau tanpa merekap ulang.
              </p>
              <div className="mt-7 flex flex-wrap items-center gap-3">
                <ButtonLink to={cta.to} className="h-10 px-4">
                  {cta.label}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </ButtonLink>
                <a href="#alur" className="text-sm font-medium text-slate-700 underline-offset-4 hover:text-slate-900 hover:underline">
                  Lihat alur kerja
                </a>
              </div>
            </div>
            <PreviewNota />
          </div>
        </section>

        {/* Masalah yang diselesaikan */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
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
              {ALUR.map(({ icon: Icon, judul, isi }, i) => (
                <li key={judul} className="relative rounded-lg border border-slate-200 bg-slate-50 p-5">
                  <div className="flex items-center gap-2">
                    <span className="flex size-6 items-center justify-center rounded-full bg-brand-700 text-xs font-semibold text-white">{i + 1}</span>
                    <Icon className="size-4 text-brand-700" aria-hidden="true" />
                  </div>
                  <h3 className="mt-3 text-sm font-semibold text-slate-900">{judul}</h3>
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
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1fr_1.4fr]">
            <div>
              <SectionHeading eyebrow="Hak akses" title="Setiap peran hanya melihat yang ia kerjakan">
                Menu dan aksi menyesuaikan peran akun. Data keuangan hanya terbuka untuk Owner dan Manajer.
              </SectionHeading>
              <div className="mt-6 flex gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <LockKeyhole className="mt-0.5 size-4 shrink-0 text-slate-500" aria-hidden="true" />
                <p className="text-sm leading-relaxed text-slate-600">
                  Akun dibuat oleh pengelola. Tidak ada pendaftaran mandiri, dan halaman ini bukan katalog publik.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto rounded-lg border border-slate-200">
              <table className="tbl">
                <thead>
                  <tr>
                    <th scope="col">Peran</th>
                    <th scope="col">Akses</th>
                  </tr>
                </thead>
                <tbody>
                  {PERAN.map((p) => (
                    <tr key={p.role}>
                      <td className="font-medium whitespace-nowrap text-slate-900">{ROLE_LABEL[p.role]}</td>
                      <td className="text-slate-600">{p.isi}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* Ajakan masuk */}
        <section className="bg-brand-800">
          <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-5 px-4 py-12 sm:px-6 md:flex-row md:items-center">
            <div>
              <h2 className="text-xl font-semibold text-white">Sudah punya akun?</h2>
              <p className="mt-1 text-sm text-brand-100">Masuk dengan akun yang diberikan pengelola untuk mulai bekerja.</p>
            </div>
            <ButtonLink to={cta.to} variant="secondary" className="h-10 border-transparent px-4">
              {cta.label}
              <ArrowRight className="size-4" aria-hidden="true" />
            </ButtonLink>
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:justify-between sm:px-6">
          <p>Maltajaya · Sistem Operasional & Administrasi Internal</p>
          <p>Prototype Capstone Asah 2026 · tim A26-CS197 · berisi data sintetis</p>
        </div>
      </footer>
    </div>
  );
}
