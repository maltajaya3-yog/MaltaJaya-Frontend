// Titik masuk API untuk seluruh halaman: `import { api } from '../services/api'`.
//
// - Modul backend ada di ./modules (auth, stok, pelanggan, nota, produksi, QC, piutang, kas, payroll, dan analisis).
// - Modul lain di file ini masih MOCK yang meniru backend `/api/v1` (setiap fungsi diberi
//   komentar endpoint rencananya). Saat endpoint siap, pindahkan ke ./modules/<nama>.js
//   lalu daftarkan di objek `api` di bawah; komponen React tidak perlu diubah.
//
// Mock sengaja meniru perilaku server: cek sesi, cek hak akses per peran,
// validasi ulang input, dan perubahan data atomik (semua atau tidak sama sekali).

import { can } from '../config/roles';
import { todayISO } from '../lib/date';
import { ApiError } from './errors';
import { clearDb, createSeed, loadDb, saveDb } from './mockDb';
import { readSession } from './session';
import { setHttpUnauthorizedHandler } from './http';
import { akunApi } from './modules/akun';
import { authApi } from './modules/auth';
import { notaApi, tokoApi } from './modules/nota';
import { produksiApi, qcApi } from './modules/productionQc';
import { piutangApi } from './modules/piutang';
import { kasApi } from './modules/kas';
import { payrollPeriodsApi } from './modules/payrollPeriods';
import { attendanceApi } from './modules/attendance';
import { analisisApi } from './modules/analisis';
import { aiApi } from './modules/ai';
import { karyawanApi } from './modules/karyawan';
import { mutasiApi, patungApi } from './modules/stok';
import { arsipApi } from './modules/arsip';

export { ApiError };

/* ------------------------------------------------------------------ */
/* Infrastruktur mock                                                  */
/* ------------------------------------------------------------------ */

let db = loadDb();
let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
  setHttpUnauthorizedHandler(fn);
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const latency = () => wait(250 + Math.random() * 250);

/**
 * Pengguna untuk modul mock. Profil & role berasal dari backend (login dan GET /auth/me),
 * lalu disimpan di sesi. Endpoint backend sungguhan tetap memverifikasi token sendiri.
 */
function currentUser() {
  const s = readSession();
  return s && s.expiresAt > Date.now() ? s.user : null;
}

// Field harga dibuang dari respons untuk peran tanpa izin (padanan field-stripping `selling_price`
// & `piecework_rate` di backend), jadi datanya memang tidak sampai ke browser.
// Harga jual butuh `hargaJual.view`; tarif borongan butuh `harga.view`.
const RATE_FIELDS = ['tarifBorongan', 'tarif'];

function stripPrices(value, fields) {
  if (Array.isArray(value)) return value.map((v) => stripPrices(v, fields));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([k]) => !fields.has(k)).map(([k, v]) => [k, stripPrices(v, fields)]));
  }
  return value;
}

async function call(permission, handler, opts) {
  const result = await callRaw(permission, handler, opts);
  const user = currentUser();
  if (!user) return result;
  const fields = new Set([...(can(user.role, 'harga.view') ? [] : RATE_FIELDS), ...(can(user.role, 'hargaJual.view') ? [] : ['harga'])]);
  return fields.size ? stripPrices(result, fields) : result;
}

async function callRaw(permission, handler, { write = false } = {}) {
  await latency();
  const user = currentUser();
  if (!user) {
    unauthorizedHandler?.();
    throw new ApiError(401, 'Sesi berakhir. Silakan masuk kembali.');
  }
  if (permission && !can(user.role, permission)) {
    throw new ApiError(403, 'Anda tidak memiliki akses untuk aksi ini.');
  }
  const ctx = { user, oleh: user.nama, today: todayISO() };
  if (!write) return structuredClone(handler(db, ctx));

  // Atomik: kerjakan di salinan, simpan hanya jika berhasil.
  const draft = structuredClone(db);
  const result = handler(draft, ctx);
  db = draft;
  saveDb(db);
  return structuredClone(result);
}

/* ------------------------------------------------------------------ */
/* Endpoint                                                            */
/* ------------------------------------------------------------------ */

export const api = {
  auth: authApi,
  akun: akunApi,
  patung: patungApi,
  mutasi: mutasiApi,

  toko: tokoApi,
  nota: notaApi,

  produksi: produksiApi,

  qc: qcApi,

  piutang: piutangApi,
  kas: kasApi,
  payrollPeriods: payrollPeriodsApi,
  attendance: attendanceApi,
  karyawan: karyawanApi,

  analisis: analisisApi,

  ai: aiApi,

  arsip: arsipApi,

  demo: {
    // Khusus prototype: kembalikan data sintetis ke kondisi awal.
    reset() {
      return call(
        'keuangan.edit',
        () => {
          clearDb();
          db = createSeed();
          saveDb(db);
          return true;
        },
      );
    },
  },
};
