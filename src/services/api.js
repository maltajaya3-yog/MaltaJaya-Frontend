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
import { todayISO, diffDays } from '../lib/date';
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
import { karyawanApi } from './modules/karyawan';
import { mutasiApi, patungApi } from './modules/stok';
import { currentNo, nextId, sisaNota } from './domain';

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

// Field harga dibuang dari respons untuk peran tanpa izin `harga.view` (padanan field-stripping
// `selling_price` & `piecework_rate` di backend), jadi datanya memang tidak sampai ke browser.
const PRICE_FIELDS = new Set(['harga', 'tarifBorongan', 'tarif']);

function stripPrices(value) {
  if (Array.isArray(value)) return value.map(stripPrices);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).filter(([k]) => !PRICE_FIELDS.has(k)).map(([k, v]) => [k, stripPrices(v)]));
  }
  return value;
}

async function call(permission, handler, opts) {
  const result = await callRaw(permission, handler, opts);
  const user = currentUser();
  return user && !can(user.role, 'harga.view') ? stripPrices(result) : result;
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

  ai: {
    // POST /api/v1/ai/risiko  -> backend meneruskan ke FastAPI /predict
    score() {
      return call(
        'analisis.view',
        (d, { oleh, today }) => {
          const hasil = d.toko
            .map((t) => {
              const notas = d.nota.filter((n) => n.tokoId === t.id && n.metode === 'tempo');
              if (notas.length === 0) return null;
              const terbuka = notas.filter((n) => sisaNota(n) > 0);
              const lunas = notas.filter((n) => sisaNota(n) === 0);
              const telat = lunas.map((n) => {
                const last = d.pembayaran.filter((p) => p.notaId === n.id).map((p) => p.tanggal).sort().pop();
                return last ? diffDays(last, n.jatuhTempo) : 0;
              });
              const rataTelat = telat.length ? telat.reduce((s, x) => s + x, 0) / telat.length : 0;
              const umurTertua = terbuka.length ? Math.max(0, ...terbuka.map((n) => diffDays(today, n.jatuhTempo))) : 0;
              const sisa = terbuka.reduce((s, n) => s + sisaNota(n), 0);
              const lewat = terbuka.filter((n) => n.jatuhTempo < today).reduce((s, n) => s + sisaNota(n), 0);
              const rasioLewat = sisa ? lewat / sisa : 0;
              const z = -2.4 + 0.05 * Math.max(0, rataTelat) + 0.035 * umurTertua + 1.4 * rasioLewat + 0.1 * terbuka.length;
              const skor = Math.round((1 / (1 + Math.exp(-z))) * 100) / 100;
              return {
                tokoId: t.id,
                toko: t.nama,
                kota: t.kota,
                skor,
                label: skor >= 0.6 ? 'Tinggi' : skor >= 0.35 ? 'Sedang' : 'Rendah',
                fitur: { rataTelat: Math.round(rataTelat), umurTertua, rasioLewat: Math.round(rasioLewat * 100) / 100, notaTerbuka: terbuka.length, sisa },
              };
            })
            .filter(Boolean)
            .sort((a, b) => b.skor - a.skor);

          const run = {
            id: nextId(d, 'risk'),
            no: currentNo(d, 'risk', 'RR'),
            waktu: new Date().toISOString(),
            oleh,
            model: 'simulasi-heuristik-v0',
            hasil,
          };
          d.riskRuns.push(run);
          return run;
        },
        { write: true },
      );
    },

    // GET /api/v1/ai/risiko
    runs() {
      return call('analisis.view', (d) => d.riskRuns.slice().reverse());
    },

    // POST /api/v1/ai/ringkasan  -> backend mengirim DATA AGREGAT (tanpa nama toko) ke API LLM
    summarize(runId) {
      return call(
        'analisis.view',
        (d, { oleh }) => {
          const run = d.riskRuns.find((r) => r.id === runId);
          if (!run) throw new ApiError(404, 'Hasil skor risiko tidak ditemukan. Hitung skor terlebih dahulu.');
          const grup = (label) => run.hasil.filter((h) => h.label === label);
          const tinggi = grup('Tinggi');
          const sedang = grup('Sedang');
          const rendah = grup('Rendah');
          const jumlah = (arr) => arr.reduce((s, h) => s + h.fitur.sisa, 0);
          const fmt = (n) => new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(n);
          const total = jumlah(run.hasil);
          const porsiTinggi = total ? Math.round((jumlah(tinggi) / total) * 100) : 0;

          const paragraf = [
            `Dari ${run.hasil.length} toko dengan riwayat penjualan tempo, ${tinggi.length} toko masuk kategori risiko tinggi, ${sedang.length} sedang, dan ${rendah.length} rendah. Total sisa piutang yang dinilai sebesar ${fmt(total)}.`,
            tinggi.length
              ? `Toko berisiko tinggi menanggung ${fmt(jumlah(tinggi))} atau sekitar ${porsiTinggi}% dari sisa piutang. Rata-rata keterlambatan bayar di kelompok ini ${Math.round(tinggi.reduce((s, h) => s + h.fitur.rataTelat, 0) / tinggi.length)} hari setelah jatuh tempo.`
              : 'Tidak ada toko yang masuk kategori risiko tinggi pada perhitungan ini.',
            tinggi.length
              ? `Saran: dahulukan penagihan ke kelompok risiko tinggi (lihat urutan di tabel), lalu kirim pengingat ke kelompok sedang sebelum jatuh tempo berikutnya. Pertimbangkan pembatasan penjualan tempo baru untuk toko yang masih memiliki nota lewat jatuh tempo lebih dari 30 hari.`
              : 'Saran: pertahankan pola penagihan saat ini dan pantau toko kategori sedang menjelang jatuh tempo.',
          ];

          const ringkasan = {
            id: nextId(d, 'ringkasan'),
            no: currentNo(d, 'ringkasan', 'RS'),
            runId,
            waktu: new Date().toISOString(),
            oleh,
            sumber: 'templat-fallback',
            teks: paragraf.join('\n\n'),
          };
          d.ringkasan.push(ringkasan);
          return ringkasan;
        },
        { write: true },
      );
    },

    // GET /api/v1/ai/ringkasan
    summaries() {
      return call('analisis.view', (d) => d.ringkasan.slice().reverse());
    },
  },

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
