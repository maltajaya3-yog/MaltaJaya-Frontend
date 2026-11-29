// Validasi sisi klien hanya untuk kenyamanan pengguna.
// Backend Express (Joi) tetap wajib memvalidasi ulang semua input.

const CONTROL_CHARS = /[\u0000-\u001F\u007F]/g;

export function cleanText(value, max = 200) {
  return String(value ?? '')
    .replace(CONTROL_CHARS, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

export function toInt(value) {
  if (value === '' || value === null || value === undefined) return null;
  const n = Number(value);
  return Number.isSafeInteger(n) ? n : null;
}

export function isIntInRange(value, min, max) {
  const n = toInt(value);
  return n !== null && n >= min && n <= max;
}

export const KODE_PATTERN = /^[A-Z0-9][A-Z0-9 ./-]{0,49}$/;
export const PHONE_PATTERN = /^\+?[0-9\s-]{8,16}$/;

export const MAX_RUPIAH = 1_000_000_000;
