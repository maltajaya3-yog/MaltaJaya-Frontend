# Maltajaya — Frontend (prototype)

Prototype antarmuka **Sistem Manajemen Operasional dan Administrasi Internal Maltajaya**
(Capstone Asah 2026, tim A26-CS197). Dibangun dengan Vite + React + React Router + Tailwind CSS.

> Repositori ini berisi data contoh sintetis. Tabel di bawah menunjukkan modul yang terhubung ke backend dan modul yang memakai data simulasi di browser.

## Deployment Capstone

- Aplikasi demonstrasi: [maltajaya-capstone.vercel.app](https://maltajaya-capstone.vercel.app/login).
- Backend Capstone: `https://maltajaya-capstone-api.vercel.app/api/v1`.
- `VITE_DS_DASHBOARD_URL=https://maltajaya-capstone-ds.streamlit.app`. Widget chat katalog memanggil `${VITE_API_BASE_URL}/public/chat` di backend, jadi tidak perlu alamat layanan AI di frontend.
- Ikuti [Panduan Deployment Capstone](https://github.com/maltajaya3-yog/MaltaJaya-Backend/blob/main/docs/deployment-capstone.md) untuk commit rilis, environment variables, Blob private, data sintetis, dan pengujian. Gunakan akun demo yang dibagikan secara internal.

## Mulai Review Fullstack

Baseline perapian adalah Frontend `eaebb18` dan Backend `15fdbf8`. Pakai pasangan commit pada kedua PR review atau versi `main` yang mencakup keduanya.

1. Siapkan **Node.js 22.12+**, npm, dan Docker. Ikuti setup database uji di [repo Backend](https://github.com/maltajaya3-yog/MaltaJaya-Backend) untuk migrasi sampai `016` dan seed empat akun.
2. Salin `.env.example` ke `.env.local`, lalu pastikan `VITE_API_BASE_URL` mengarah ke Backend. Misalnya `http://localhost:5000/api/v1`.
3. Jalankan `npm ci` dan `npm run dev`. Buka [halaman login](http://localhost:5173/login) dan gunakan akun yang dibuat oleh seed Backend.
4. Ikuti [Panduan Review Fullstack](https://github.com/maltajaya3-yog/MaltaJaya-Backend/blob/main/docs/review-fullstack.md) untuk alur, hasil yang diharapkan, dan cakupan uji.

Kop nota memakai detail sintetis secara bawaan. Variabel `VITE_INVOICE_CONTACT`, `VITE_INVOICE_BANK`, dan `VITE_INVOICE_ADDRESS` bersifat publik sehingga nilainya harus layak ditampilkan kepada pengguna.

## Menjalankan

```bash
npm ci
npm run dev        # http://localhost:5173
npm run build      # build produksi ke dist/
npm run preview    # menjalankan hasil build (dengan header CSP)
npx eslint src     # lint
```

**Login memakai backend sungguhan.** Jalankan dulu repo `MaltaJaya-Backend` (lihat README-nya), lalu salin
`.env.example` ke `.env.local` bila URL API berbeda dari `http://localhost:5000/api/v1`.
Login memakai **email + password** yang dibuat oleh `npm run seed:users` di backend.
Semua ID data (juga di URL seperti `/nota/:id`) berupa UUID acak, bukan angka berurutan.

| Modul | Sumber data |
|---|---|
| Login / logout | Backend (`src/services/modules/auth.js`) |
| Kelola akun (Owner & Manajer) | Backend (`src/services/modules/akun.js`) |
| Patung & stok, foto produk, riwayat mutasi | Backend (`src/services/modules/stok.js`) |
| Nota, kebutuhan dan batch Produksi, inspeksi QC dan rework | Backend Express dan PostgreSQL |
| Daftar piutang, buku piutang, dan pembayaran per nota | Backend Express dan PostgreSQL |
| Kas bulanan dan transaksi manual | Backend Express dan PostgreSQL |
| Master Karyawan, absensi harian, draf payroll, dan pencatatan pembayarannya | Backend Express dan PostgreSQL |
| Dasbor Analisis, Risiko AI, dan tab Simulasi Payroll | Simulasi di browser (`src/services/api.js`) |

## Struktur kode

```
src/
  pages/                 satu file per halaman (route); sebaiknya tipis, hanya merakit komponen
  features/<modul>/      komponen milik satu modul (mis. features/stok: form, kartu, tabel, dialog)
  components/ui/         komponen umum (Button, Modal, Field, ImagePicker, ...)
  services/
    api.js               titik masuk `api.*` untuk semua halaman (+ modul yang masih mock)
    modules/<modul>.js   modul yang sudah memanggil backend; penerjemah data backend ↔ FE ada di sini
    http.js              klien Axios (token, format error)
  lib/notify.js          notifikasi (Toastify) — dipakai juga oleh useToast()
  styles/toast.css       tampilan notifikasi
  config/roles.js        izin per role (harus selaras dengan src/roles.js di backend)
```

### Komponen UI dan Radix UI

`components/ui/` mengikuti pola shadcn/ui: komponen disimpan di repo sendiri dan ditata dengan Tailwind, bukan
diimpor dari pustaka bergaya jadi. Perilaku yang sulit dibuat dengan benar memakai primitif **Radix UI** yang
*headless* (tanpa tampilan bawaan), sehingga tampilan tetap mengikuti sistem desain Maltajaya:

| Komponen | Primitif Radix | Yang didapat |
|---|---|---|
| `Modal` (termasuk dialog konfirmasi) | `@radix-ui/react-dialog` | Fokus terkunci di dalam dialog, Esc dan klik latar, kunci scroll, dialog bertumpuk, aria |
| Drawer menu mobile (`AppLayout`) | `@radix-ui/react-dialog` | Sama seperti di atas, fokus kembali ke tombol menu |
| `Tabs` | `@radix-ui/react-tabs` | Navigasi panah kiri/kanan, Home/End, atribut aria tab |

Memindahkan modul mock ke backend: buat `services/modules/<modul>.js` (lihat `stok.js`), daftarkan di objek `api`
di `services/api.js`, lalu hapus versi mock-nya. Halaman tidak perlu diubah selama bentuk datanya sama.

| Peran           | Akses                                                     |
|-----------------|-----------------------------------------------------------|
| Owner & Manajer | Semua modul                                               |
| Inventory       | Stok, riwayat mutasi, nota, toko, pengajuan kebutuhan produksi |
| Produksi        | Lihat stok (tanpa harga), kebutuhan produksi, catat batch, perbaikan |
| Quality Control | Antrean dan riwayat QC (tanpa harga)                      |

Halaman depan publik ada di `/` (pengenalan sistem + tombol masuk). Setelah login, pengguna diarahkan ke dashboard `/beranda`.
Semua halaman lain wajib login.

Data disimpan di `sessionStorage` (hilang saat tab ditutup). Hapus data situs untuk kembali ke data awal.

## Alur yang sudah berjalan

1. **Nota → stok**: ketik kode patung, detail terisi otomatis; menyimpan nota memotong stok dan mencatat mutasi keluar.
   Jika stok kurang, nota memuat jumlah yang tersedia dan kekurangannya menjadi *kebutuhan produksi*. Nota bisa dicetak A4 (dengan kolom cek packing).
2. **Produksi → QC → stok**: batch produksi masuk antrean QC; yang lolos menambah stok, yang belum layak kembali ke produksi.
3. **Piutang**: nota tempo muncul pada daftar saldo dan buku piutang dari PostgreSQL. Pembayaran per nota mencatat kredit piutang dan pemasukan kas dalam satu transaksi.
4. **Payroll 2 mingguan**: Manager dapat memilih karyawan dari master, mencatat dan mengoreksi absensi, membuat draf dari absensi dan unit yang lolos QC, serta mencatat satu pengeluaran payroll di Kas Bulanan. Absensi terkunci setelah periode dibayar. Tab Simulasi memakai data contoh.
5. **Kas bulanan**: saldo awal, pemasukan, pengeluaran, dan saldo akhir dari PostgreSQL. Penjualan tunai serta pembayaran piutang masuk otomatis. Kategori Operasional dan Paket COD tersedia untuk pencatatan manual.
6. **Dasbor & risiko AI**: grafik penjualan/kas/umur piutang, prioritas penagihan, skor risiko per toko dan ringkasan naratif (keduanya masih **simulasi**, lihat di bawah).

## Struktur

```
src/
  config/roles.js        Peran & hak akses (sumber yang sama untuk menu dan mock API)
  services/
    api.js               MOCK API — padanan endpoint Express /api/v1 (lihat komentar tiap fungsi)
    domain.js            Aturan bisnis (pindah ke backend saat Express siap)
    mockDb.js            Generator data sintetis
    session.js           Penyimpanan sesi
  context/               AuthContext (login, sesi, hak akses), ToastContext (notifikasi)
  hooks/                 useResource (muat data), useDebounced
  components/            UI dasar, layout, grafik, guard route
  pages/                 Satu file per halaman
```

## Menyambungkan ke backend Express

Komponen hanya memanggil `api.*` dari `src/services/api.js`. Saat backend siap:

1. Buat instance Axios dengan `baseURL: import.meta.env.VITE_API_BASE_URL` dan `withCredentials: true`.
2. Ganti isi tiap fungsi `api.*` dengan request ke endpoint yang tertulis di komentarnya. Bentuk respons sudah mengikuti yang dipakai halaman.
3. Pindahkan logika `domain.js` ke service Express dan jalankan dalam transaksi database (PostgreSQL), terutama pemotongan stok dan pembayaran.
4. Hapus `mockDb.js`, akun demo di `api.js`, dan daftar akun di halaman login.
5. Tambahkan origin API ke `connect-src` pada CSP di `vite.config.js` dan `vercel.json`.

Skor risiko (`api.ai.score`) nantinya diteruskan backend ke FastAPI; ringkasan (`api.ai.summarize`) ke API model generatif dengan **data agregat tanpa nama toko**.

## Catatan keamanan

Yang sudah diterapkan di FE:

- Hak akses per peran di menu **dan** di route; mock API juga menolak aksi di luar wewenang (meniru server).
  Peran diambil dari token yang dikenali "server", jadi mengubah data sesi di browser tidak membuka akses.
- Validasi input di form dan validasi ulang di lapisan API; batas panjang teks dan rentang angka.
- Tidak ada `dangerouslySetInnerHTML`; semua teks di-escape oleh React.
- Redirect setelah login hanya ke path internal (mencegah open redirect).
- Pesan login gagal tidak membedakan username/password; kunci sementara setelah 5 kali gagal.
- Sesi kedaluwarsa otomatis (8 jam) dan disimpan di `sessionStorage`, tanpa password.
- Header keamanan dan CSP ketat untuk build (`vite preview` dan `vercel.json`), tanpa source map produksi.
- `.env` diabaikan Git; tidak ada secret di kode.

Yang **wajib** dikerjakan di backend (FE tidak bisa menjamin ini):

- Password di-hash dengan bcrypt; akun demo tidak boleh ikut ke produksi.
- JWT di cookie `httpOnly` + `Secure` + `SameSite`, plus proteksi CSRF bila memakai cookie.
- Validasi Joi dan pengecekan peran di setiap endpoint; rate limiting login di server.
- CORS hanya untuk origin frontend; HTTPS.
