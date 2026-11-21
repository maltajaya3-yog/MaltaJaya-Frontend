// Semua tanggal disimpan sebagai string 'YYYY-MM-DD' (zona waktu lokal)
// supaya tidak bergeser hari karena konversi UTC.

const pad = (n) => String(n).padStart(2, '0');

export function toISO(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export const todayISO = () => toISO(new Date());

export function addDays(iso, n) {
  const d = parseISO(iso);
  d.setDate(d.getDate() + n);
  return toISO(d);
}

/** Selisih hari a - b. */
export function diffDays(a, b) {
  return Math.round((parseISO(a) - parseISO(b)) / 86_400_000);
}

export function isValidISODate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  return toISO(parseISO(value)) === value;
}

export const monthKey = (iso) => iso.slice(0, 7);

export function shiftMonth(key, delta) {
  const [y, m] = key.split('-').map(Number);
  const d = new Date(y, m - 1 + delta, 1);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
}

export function monthLabel(key, style = 'long') {
  const [y, m] = key.split('-').map(Number);
  return new Intl.DateTimeFormat('id-ID', { month: style, year: 'numeric' }).format(new Date(y, m - 1, 1));
}

// Periode gaji 2 mingguan. Jangkar adalah hari Senin; aturan pasti menunggu konfirmasi Manajer.
const PERIOD_ANCHOR = '2026-01-05';
const PERIOD_DAYS = 14;

export function periodOf(iso) {
  const idx = Math.floor(diffDays(iso, PERIOD_ANCHOR) / PERIOD_DAYS);
  const start = addDays(PERIOD_ANCHOR, idx * PERIOD_DAYS);
  return { key: start, start, end: addDays(start, PERIOD_DAYS - 1) };
}

export function periodFromKey(key) {
  return { key, start: key, end: addDays(key, PERIOD_DAYS - 1) };
}
