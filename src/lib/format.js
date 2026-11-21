import { parseISO } from './date';

const rupiahFmt = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});
const angkaFmt = new Intl.NumberFormat('id-ID');
const tanggalFmt = new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
const tanggalPanjangFmt = new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
const waktuFmt = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});

export const rupiah = (n) => rupiahFmt.format(Number(n) || 0);
export const angka = (n) => angkaFmt.format(Number(n) || 0);
export const persen = (x, digits = 0) => `${(x * 100).toFixed(digits)}%`;
export const tanggal = (iso) => (iso ? tanggalFmt.format(parseISO(iso)) : '–');
export const tanggalPanjang = (iso) => (iso ? tanggalPanjangFmt.format(parseISO(iso)) : '–');
export const waktu = (isoTimestamp) => (isoTimestamp ? waktuFmt.format(new Date(isoTimestamp)) : '–');

const SATUAN = ['', 'satu', 'dua', 'tiga', 'empat', 'lima', 'enam', 'tujuh', 'delapan', 'sembilan', 'sepuluh', 'sebelas'];

function eja(n) {
  if (n < 12) return SATUAN[n];
  if (n < 20) return `${eja(n - 10)} belas`;
  if (n < 100) return `${eja(Math.floor(n / 10))} puluh ${eja(n % 10)}`;
  if (n < 200) return `seratus ${eja(n - 100)}`;
  if (n < 1000) return `${eja(Math.floor(n / 100))} ratus ${eja(n % 100)}`;
  if (n < 2000) return `seribu ${eja(n - 1000)}`;
  if (n < 1e6) return `${eja(Math.floor(n / 1000))} ribu ${eja(n % 1000)}`;
  if (n < 1e9) return `${eja(Math.floor(n / 1e6))} juta ${eja(n % 1e6)}`;
  if (n < 1e12) return `${eja(Math.floor(n / 1e9))} miliar ${eja(n % 1e9)}`;
  return `${eja(Math.floor(n / 1e12))} triliun ${eja(n % 1e12)}`;
}

/** Angka ke teks rupiah, mis. 175000 -> "Seratus tujuh puluh lima ribu rupiah". */
export function terbilang(n) {
  const v = Math.floor(Math.abs(Number(n) || 0));
  if (v === 0) return 'Nol rupiah';
  const s = eja(v).replace(/\s+/g, ' ').trim();
  return `${s.charAt(0).toUpperCase()}${s.slice(1)} rupiah`;
}
