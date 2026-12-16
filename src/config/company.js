/**
 * Data publik perusahaan untuk situs "/" dan widget chat.
 * Nomor WhatsApp dibaca dari VITE_COMPANY_WHATSAPP_NUMBER (format 62xxx, tanpa "+").
 * Nilai bawaan adalah nomor contoh yang sama dengan MaltaJaya-AI/.env.example, wajib diganti sebelum rilis.
 */
export const COMPANY = {
  name: 'Maltajaya',
  studio: 'Studio Malta',
  region: 'Bantul, Daerah Istimewa Yogyakarta',
  hours: 'Senin–Sabtu, 08.00–16.00 WIB',
  whatsapp: import.meta.env.VITE_COMPANY_WHATSAPP_NUMBER || '6281200000000',
};

export function waLink(message) {
  const base = `https://wa.me/${COMPANY.whatsapp}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

/**
 * Foto situs, disimpan di public/media/ (lihat public/media/README.md untuk sumber & lisensi).
 * Saat ini memakai foto stok Unsplash (lisensi gratis, boleh komersial) untuk suasana umum.
 * Foto produk & proses produksi sengaja tidak memakai stok: menunggu sesi foto asli di Maltajaya.
 */
const m = (file, alt, width, height) => ({ src: `/media/${file}`, alt, width, height });

export const MEDIA = {
  hero: m('hero.jpg', 'Patung Bunda Maria di dalam ruang gereja bercahaya hangat', 1198, 1800),
  heroDetail: m('hero-detail.jpg', 'Detail rosario kayu dan salib dilihat dari dekat', 1800, 1200),
  pribadi: m('jalur-pribadi.jpg', 'Rosario kayu di atas Alkitab yang terbuka untuk doa pribadi', 1400, 723),
  toko: m('jalur-toko.jpg', 'Perlengkapan benda rohani dan medali yang tertata rapi', 1400, 788),
  gereja: m('jalur-gereja.jpg', 'Patung Bunda Maria di relung batu taman doa', 933, 1400),
  custom: m('custom-besar.jpg', 'Ruang dalam gereja dengan langit-langit tinggi dan altar', 1200, 1800),
};

/**
 * Testimoni dari paroki / toko mitra (wajib atas izin yang bersangkutan).
 * Isi di bawah adalah CONTOH (nama & kutipan rekaan, kota asli) untuk melihat tampilan.
 * Selama TESTIMONIALS_ARE_SAMPLE = true, bagian ini hanya tampil di mode pengembangan,
 * tidak di versi rilis, supaya tidak ada testimoni palsu yang tayang ke publik.
 * Ganti dengan testimoni asli, lalu ubah flag menjadi false.
 */
export const TESTIMONIALS_ARE_SAMPLE = true;

export const TESTIMONIALS = [
  {
    quote: 'Patung Bunda Maria untuk gua paroki tiba utuh walau dikirim sampai Flores. Rias wajahnya halus, umat langsung jatuh hati.',
    name: 'Yohanes Bata',
    role: 'Dewan Pastoral Paroki',
    city: 'Ende',
  },
  {
    quote: 'Model Fatima dan salib kayu jati paling cepat laku di toko kami. Tanya stok ke admin juga dijawab cepat.',
    name: 'Theresia Lestari',
    role: 'Pemilik toko rohani',
    city: 'Semarang',
  },
  {
    quote: 'Kami memesan patung Hati Kudus untuk kapel sekolah. Hasilnya sesuai foto referensi yang kami kirim, warnanya pun pas.',
    name: 'Sr. Maria Goretti',
    role: 'Kepala sekolah Katolik',
    city: 'Malang',
  },
];
