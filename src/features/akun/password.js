// Aturan password akun (sama dengan validasi backend di users.schemas.js).

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export function checkPassword(pw) {
  if (pw.length < PASSWORD_MIN) return `Password minimal ${PASSWORD_MIN} karakter.`;
  if (pw.length > PASSWORD_MAX) return `Password maksimal ${PASSWORD_MAX} karakter.`;
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Password harus mengandung huruf dan angka.';
  return null;
}

// Tanpa karakter yang mirip (0/O, 1/l/I) agar mudah dibacakan ke karyawan.
const ALPHABET = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/** Password acak 12 karakter (kriptografis), dijamin berisi huruf dan angka. */
export function generatePassword(length = 12) {
  const bytes = new Uint32Array(length);
  for (;;) {
    crypto.getRandomValues(bytes);
    const pw = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
    if (!checkPassword(pw)) return pw;
  }
}
