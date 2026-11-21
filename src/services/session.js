// Sesi disimpan di sessionStorage (hilang saat tab ditutup) dan hanya berisi
// token + profil ringkas, tanpa password.
// Rencana produksi: JWT di cookie httpOnly + Secure + SameSite yang di-set oleh Express,
// sehingga token tidak bisa dibaca JavaScript sama sekali.

import { ROLES } from '../config/roles';

const KEY = 'mj_session';
const VALID_ROLES = new Set(Object.values(ROLES));

function isValidSession(s) {
  return (
    s &&
    typeof s === 'object' &&
    typeof s.token === 'string' &&
    typeof s.expiresAt === 'number' &&
    s.user &&
    typeof s.user.id === 'string' &&
    typeof s.user.nama === 'string' &&
    VALID_ROLES.has(s.user.role)
  );
}

export function readSession() {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw);
    if (!isValidSession(s) || s.expiresAt <= Date.now()) {
      sessionStorage.removeItem(KEY);
      return null;
    }
    return s;
  } catch {
    return null;
  }
}

export function writeSession(session) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // abaikan; sesi tetap ada di state React
  }
}

export function clearSession() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // abaikan
  }
}
