// MOCK API — meniru backend Express `/api/v1` yang belum dibuat.
// Setiap fungsi diberi komentar endpoint rencananya. Saat backend siap, ganti isi
// fungsi dengan pemanggilan Axios; komponen React tidak perlu diubah.
//
// Mock ini sengaja meniru perilaku server: cek token, cek hak akses per peran,
// validasi ulang input, dan perubahan data atomik (semua atau tidak sama sekali).

import { can, ROLES } from '../config/roles';
import { addDays, isValidISODate, monthKey, periodOf, shiftMonth, todayISO, diffDays } from '../lib/date';
import { cleanText, KODE_PATTERN, MAX_RUPIAH, PHONE_PATTERN } from '../lib/validate';
import { ApiError } from './errors';
import { clearDb, createSeed, loadDb, saveDb } from './mockDb';
import { readSession } from './session';
import {
  addKas,
  applyStock,
  boronganRows,
  createBatch,
  createKebutuhan,
  createNota,
  finishRepair,
  inspectBatch,
  namaPembeli,
  nextId,
  payBorongan,
  payTetap,
  piutangPerToko,
  recordPayment,
  sisaNota,
  statusBatch,
  statusNota,
} from './domain';

export { ApiError };

/* ------------------------------------------------------------------ */
/* Infrastruktur mock                                                  */
/* ------------------------------------------------------------------ */

// Akun demo — HANYA untuk prototype. Di backend, password disimpan sebagai hash bcrypt.
const DEMO_PASSWORD = 'maltajaya123';
const USERS = [
  { id: 'U01', username: 'owner', nama: 'Owner', role: ROLES.OWNER },
  { id: 'U02', username: 'manajer', nama: 'Pak Mahmudi', role: ROLES.MANAJER },
  { id: 'U03', username: 'inventory', nama: 'Rina (Inventory)', role: ROLES.INVENTORY },
  { id: 'U04', username: 'produksi', nama: 'Staf Produksi', role: ROLES.PRODUKSI },
  { id: 'U05', username: 'qc', nama: 'Staf QC', role: ROLES.QC },
];
export const DEMO_ACCOUNTS = USERS.map(({ username, role }) => ({ username, role, password: DEMO_PASSWORD }));

const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const LOCK_MS = 60 * 1000;
const TOKEN_KEY = 'mj_mock_tokens';

let db = loadDb();
const attempts = new Map();
let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

function loadTokens() {
  try {
    return new Map(Object.entries(JSON.parse(sessionStorage.getItem(TOKEN_KEY) || '{}')));
  } catch {
    return new Map();
  }
}
const tokens = loadTokens();
function persistTokens() {
  try {
    sessionStorage.setItem(TOKEN_KEY, JSON.stringify(Object.fromEntries(tokens)));
  } catch {
    // abaikan
  }
}

function randomToken() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const latency = () => wait(250 + Math.random() * 250);

/** Identitas diambil dari token yang disimpan "server", bukan dari data profil di browser. */
function currentUser() {
  const s = readSession();
  const rec = s ? tokens.get(s.token) : null;
  if (!rec || rec.expiresAt <= Date.now()) return null;
  return USERS.find((u) => u.id === rec.userId) ?? null;
}

async function call(permission, handler, { write = false } = {}) {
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
/* Validasi (padanan skema Joi di backend)                             */
/* ------------------------------------------------------------------ */

function fail(message, field) {
  throw new ApiError(422, message, field ? { field } : undefined);
}

function reqInt(value, label, min, max) {
  const n = Number(value);
  if (!Number.isSafeInteger(n) || n < min || n > max) fail(`${label} harus bilangan bulat ${min}–${max}.`);
  return n;
}

function reqDate(value, label, { notFuture = true, today } = {}) {
  if (!isValidISODate(value)) fail(`${label} tidak valid.`);
  if (notFuture && value > today) fail(`${label} tidak boleh di masa depan.`);
  return value;
}

function reqText(value, label, max, { required = true } = {}) {
  const v = cleanText(value, max);
  if (required && !v) fail(`${label} wajib diisi.`);
  return v;
}

/* ------------------------------------------------------------------ */
/* Endpoint                                                            */
/* ------------------------------------------------------------------ */

export const api = {
  auth: {
    // POST /api/v1/auth/login
    async login(username, password) {
      await latency();
      const uname = cleanText(username, 50).toLowerCase();
      const now = Date.now();
      const a = attempts.get(uname) ?? { count: 0, lockedUntil: 0 };
      if (a.lockedUntil > now) {
        const sec = Math.ceil((a.lockedUntil - now) / 1000);
        throw new ApiError(429, `Terlalu banyak percobaan. Coba lagi dalam ${sec} detik.`);
      }
      const user = USERS.find((u) => u.username === uname);
      if (!user || typeof password !== 'string' || password !== DEMO_PASSWORD) {
        a.count += 1;
        if (a.count >= MAX_ATTEMPTS) {
          a.count = 0;
          a.lockedUntil = now + LOCK_MS;
        }
        attempts.set(uname, a);
        // Pesan sengaja umum supaya tidak membocorkan username mana yang terdaftar.
        throw new ApiError(401, 'Username atau password salah.');
      }
      attempts.delete(uname);
      const token = randomToken();
      const expiresAt = now + SESSION_TTL_MS;
      tokens.set(token, { userId: user.id, expiresAt });
      persistTokens();
      return { token, expiresAt, user: { id: user.id, nama: user.nama, role: user.role } };
    },

    // POST /api/v1/auth/logout
    async logout() {
      const s = readSession();
      if (s) {
        tokens.delete(s.token);
        persistTokens();
      }
    },

    // GET /api/v1/auth/me
    me() {
      return call(null, (_db, { user }) => ({ id: user.id, nama: user.nama, role: user.role }));
    },
  },

  patung: {
    // GET /api/v1/patung
    list() {
      return call('stok.view', (d) => d.patung);
    },

    // GET /api/v1/patung/:kode  (dipakai form nota untuk isi detail otomatis)
    get(kode) {
      return call('stok.view', (d) => {
        const p = d.patung.find((x) => x.kode === String(kode).toUpperCase());
        if (!p) throw new ApiError(404, 'Kode patung tidak ditemukan.');
        return p;
      });
    },

    // POST /api/v1/patung
    create(input) {
      return call(
        'stok.edit',
        (d, { oleh, today }) => {
          const kode = cleanText(input.kode, 10).toUpperCase();
          if (!KODE_PATTERN.test(kode)) fail('Format kode tidak valid. Contoh: P-010 atau S-004.', 'kode');
          if (d.patung.some((p) => p.kode === kode)) fail('Kode patung sudah dipakai.', 'kode');
          const p = {
            kode,
            nama: reqText(input.nama, 'Nama', 80),
            bahan: input.bahan === 'Kayu' ? 'Kayu' : 'Fiberglass',
            ukuran: reqText(input.ukuran, 'Ukuran', 20),
            harga: reqInt(input.harga, 'Harga jual', 1000, MAX_RUPIAH),
            tarifBorongan: reqInt(input.tarifBorongan, 'Tarif borongan', 0, MAX_RUPIAH),
            stok: 0,
          };
          d.patung.push(p);
          const stokAwal = reqInt(input.stokAwal ?? 0, 'Stok awal', 0, 100_000);
          if (stokAwal > 0) {
            applyStock(d, { kode, delta: stokAwal, jenis: 'masuk', tanggal: today, keterangan: 'Stok awal', oleh });
          }
          return p;
        },
        { write: true },
      );
    },

    // PATCH /api/v1/patung/:kode  (stok tidak bisa diubah dari sini)
    update(kode, input) {
      return call(
        'stok.edit',
        (d) => {
          const p = d.patung.find((x) => x.kode === kode);
          if (!p) throw new ApiError(404, 'Patung tidak ditemukan.');
          p.nama = reqText(input.nama, 'Nama', 80);
          p.bahan = input.bahan === 'Kayu' ? 'Kayu' : 'Fiberglass';
          p.ukuran = reqText(input.ukuran, 'Ukuran', 20);
          p.harga = reqInt(input.harga, 'Harga jual', 1000, MAX_RUPIAH);
          p.tarifBorongan = reqInt(input.tarifBorongan, 'Tarif borongan', 0, MAX_RUPIAH);
          return p;
        },
        { write: true },
      );
    },

    // POST /api/v1/patung/:kode/penyesuaian  (hasil stok opname)
    adjust(kode, { stokFisik, alasan }) {
      return call(
        'stok.edit',
        (d, { oleh, today }) => {
          const p = d.patung.find((x) => x.kode === kode);
          if (!p) throw new ApiError(404, 'Patung tidak ditemukan.');
          const fisik = reqInt(stokFisik, 'Stok fisik', 0, 100_000);
          const ket = reqText(alasan, 'Alasan', 120);
          const delta = fisik - p.stok;
          if (delta === 0) fail('Stok fisik sama dengan stok sistem. Tidak ada yang perlu disesuaikan.');
          applyStock(d, { kode, delta, jenis: 'penyesuaian', tanggal: today, keterangan: `Stok opname: ${ket}`, oleh });
          return p;
        },
        { write: true },
      );
    },
  },

  mutasi: {
    // GET /api/v1/mutasi?kode=&jenis=
    list({ kode = '', jenis = '' } = {}) {
      return call('stok.view', (d) =>
        d.mutasi
          .filter((m) => (!kode || m.kode === kode) && (!jenis || m.jenis === jenis))
          .slice()
          .reverse()
          .slice(0, 300)
          .map((m) => ({ ...m, nama: d.patung.find((p) => p.kode === m.kode)?.nama ?? m.kode })),
      );
    },
  },

  toko: {
    // GET /api/v1/toko
    list() {
      return call('nota.view', (d) => d.toko);
    },

    // POST /api/v1/toko
    create(input) {
      return call(
        'toko.create',
        (d) => {
          const nama = reqText(input.nama, 'Nama toko', 80);
          if (d.toko.some((t) => t.nama.toLowerCase() === nama.toLowerCase())) fail('Nama toko sudah terdaftar.', 'nama');
          const telepon = cleanText(input.telepon, 20);
          if (telepon && !PHONE_PATTERN.test(telepon)) fail('Nomor telepon tidak valid.', 'telepon');
          const t = { id: nextId(d, 'toko', 'T', 3), nama, kota: reqText(input.kota, 'Kota', 40), telepon };
          // Pastikan id tidak bentrok dengan toko seed
          while (d.toko.some((x) => x.id === t.id)) t.id = nextId(d, 'toko', 'T', 3);
          d.toko.push(t);
          return t;
        },
        { write: true },
      );
    },
  },

  nota: {
    // GET /api/v1/nota?q=&status=
    list({ q = '', status = '' } = {}) {
      return call('nota.view', (d, { today }) => {
        const query = cleanText(q, 60).toLowerCase();
        return d.nota
          .map((n) => ({
            ...n,
            pembeli: namaPembeli(d, n),
            status: statusNota(n, today),
            sisa: sisaNota(n),
            jumlahItem: n.items.reduce((s, i) => s + i.qty, 0),
          }))
          .filter((n) => (!query || n.no.toLowerCase().includes(query) || n.pembeli.toLowerCase().includes(query)) && (!status || n.status === status))
          .reverse();
      });
    },

    // GET /api/v1/nota/:id
    get(id) {
      return call('nota.view', (d, { today }) => {
        const n = d.nota.find((x) => x.id === id);
        if (!n) throw new ApiError(404, 'Nota tidak ditemukan.');
        const toko = n.tokoId ? d.toko.find((t) => t.id === n.tokoId) : null;
        return {
          ...n,
          toko,
          pembeli: namaPembeli(d, n),
          status: statusNota(n, today),
          sisa: sisaNota(n),
          pembayaran: d.pembayaran.filter((p) => p.notaId === id),
        };
      });
    },

    // POST /api/v1/nota
    create(input) {
      return call(
        'nota.create',
        (d, { oleh, today }) => {
          const tanggal = reqDate(input.tanggal, 'Tanggal nota', { today });
          const metode = input.metode === 'tempo' ? 'tempo' : 'tunai';
          let tokoId = null;
          let pelanggan = null;
          if (input.tokoId) {
            tokoId = String(input.tokoId);
            if (!d.toko.some((t) => t.id === tokoId)) fail('Toko tidak ditemukan.', 'tokoId');
          } else {
            pelanggan = reqText(input.pelanggan, 'Nama pelanggan', 80);
            if (metode === 'tempo') fail('Penjualan tempo hanya untuk toko rekanan terdaftar.', 'metode');
          }
          if (!Array.isArray(input.items) || input.items.length === 0) fail('Tambahkan minimal satu barang.');
          if (input.items.length > 50) fail('Maksimal 50 baris barang per nota.');
          const items = input.items.map((it, i) => {
            const kode = cleanText(it.kode, 10).toUpperCase();
            if (!KODE_PATTERN.test(kode)) fail(`Kode barang baris ${i + 1} tidak valid.`);
            return { kode, qty: reqInt(it.qty, `Jumlah baris ${i + 1}`, 1, 10_000) };
          });
          return createNota(d, {
            tanggal,
            tokoId,
            pelanggan,
            items,
            metode,
            tempoHari: metode === 'tempo' ? reqInt(input.tempoHari ?? 60, 'Tempo', 7, 180) : null,
            catatan: cleanText(input.catatan, 200),
            kekuranganKeProduksi: input.kekuranganKeProduksi === true,
            oleh,
          });
        },
        { write: true },
      );
    },
  },

  produksi: {
    // GET /api/v1/kebutuhan-produksi
    kebutuhan() {
      return call('produksi.view', (d) =>
        d.kebutuhan
          .map((k) => ({ ...k, nama: d.patung.find((p) => p.kode === k.kode)?.nama, ukuran: d.patung.find((p) => p.kode === k.kode)?.ukuran }))
          .reverse(),
      );
    },

    // POST /api/v1/kebutuhan-produksi
    createKebutuhan(input) {
      return call(
        'kebutuhan.create',
        (d, { oleh, today }) => {
          const kode = cleanText(input.kode, 10).toUpperCase();
          if (!d.patung.some((p) => p.kode === kode)) fail('Kode patung tidak ditemukan.', 'kode');
          return createKebutuhan(d, { tanggal: today, kode, qty: reqInt(input.qty, 'Jumlah', 1, 10_000), sumber: 'manual', ref: cleanText(input.catatan, 120) || null, oleh });
        },
        { write: true },
      );
    },

    // GET /api/v1/produksi
    batches() {
      return call('produksi.view', (d) =>
        d.batch
          .map((b) => {
            const p = d.patung.find((x) => x.kode === b.kode);
            return { ...b, nama: p?.nama, ukuran: p?.ukuran, perajin: d.pekerja.find((w) => w.id === b.perajinId)?.nama, status: statusBatch(b) };
          })
          .reverse(),
      );
    },

    // GET /api/v1/pekerja?tipe=borongan
    perajin() {
      return call('produksi.view', (d) => d.pekerja.filter((p) => p.tipe === 'borongan'));
    },

    // POST /api/v1/produksi
    createBatch(input) {
      return call(
        'batch.create',
        (d, { oleh, today }) =>
          createBatch(d, {
            tanggal: today,
            kode: cleanText(input.kode, 10).toUpperCase(),
            perajinId: String(input.perajinId ?? ''),
            qty: reqInt(input.qty, 'Jumlah', 1, 1000),
            kebutuhanId: input.kebutuhanId ? String(input.kebutuhanId) : null,
            oleh,
          }),
        { write: true },
      );
    },

    // POST /api/v1/produksi/:id/perbaikan-selesai
    finishRepair(batchId, qty) {
      return call('batch.repair', (d) => finishRepair(d, { batchId, qty: reqInt(qty, 'Jumlah', 1, 1000) }), { write: true });
    },
  },

  qc: {
    // GET /api/v1/qc/antrean
    antrean() {
      return call('qc.view', (d) =>
        d.batch
          .filter((b) => b.menungguQc > 0)
          .map((b) => ({ ...b, nama: d.patung.find((p) => p.kode === b.kode)?.nama, ukuran: d.patung.find((p) => p.kode === b.kode)?.ukuran, perajin: d.pekerja.find((w) => w.id === b.perajinId)?.nama })),
      );
    },

    // GET /api/v1/qc
    riwayat() {
      return call('qc.view', (d) =>
        d.qcLog
          .slice(-150)
          .reverse()
          .map((l) => ({ ...l, nama: d.patung.find((p) => p.kode === l.kode)?.nama, perajin: d.pekerja.find((w) => w.id === l.perajinId)?.nama })),
      );
    },

    // POST /api/v1/qc
    inspect(input) {
      return call(
        'qc.inspect',
        (d, { oleh, today }) =>
          inspectBatch(d, {
            batchId: String(input.batchId ?? ''),
            lolos: reqInt(input.lolos, 'Jumlah lolos', 0, 1000),
            perbaikan: reqInt(input.perbaikan, 'Jumlah perlu perbaikan', 0, 1000),
            tanggal: today,
            catatan: cleanText(input.catatan, 200),
            oleh,
          }),
        { write: true },
      );
    },
  },

  piutang: {
    // GET /api/v1/piutang
    summary() {
      return call('keuangan.view', (d, { today }) => piutangPerToko(d, today));
    },

    // GET /api/v1/piutang/:tokoId  -> buku besar format debit/kredit seperti file Excel UMKM
    ledger(tokoId) {
      return call('keuangan.view', (d, { today }) => {
        const toko = d.toko.find((t) => t.id === tokoId);
        if (!toko) throw new ApiError(404, 'Toko tidak ditemukan.');
        const notas = d.nota.filter((n) => n.tokoId === tokoId && n.metode === 'tempo');
        const rows = [
          ...notas.map((n) => ({ tanggal: n.tanggal, uraian: `Nota ${n.no}`, jatuhTempo: n.jatuhTempo, debit: n.total, kredit: 0, ref: n.id, urut: 0 })),
          ...d.pembayaran
            .filter((p) => p.tokoId === tokoId)
            .map((p) => ({ tanggal: p.tanggal, uraian: `Pembayaran ${d.nota.find((n) => n.id === p.notaId)?.no ?? ''}${p.catatan ? ` · ${p.catatan}` : ''}`, debit: 0, kredit: p.jumlah, ref: p.notaId, urut: 1 })),
        ].sort((a, b) => (a.tanggal === b.tanggal ? a.urut - b.urut : a.tanggal < b.tanggal ? -1 : 1));
        let saldo = 0;
        const buku = rows.map(({ urut: _urut, ...r }) => {
          saldo += r.debit - r.kredit;
          return { ...r, saldo };
        });
        return {
          toko,
          buku,
          notaTerbuka: notas
            .filter((n) => sisaNota(n) > 0)
            .map((n) => ({ id: n.id, no: n.no, tanggal: n.tanggal, jatuhTempo: n.jatuhTempo, total: n.total, sisa: sisaNota(n), status: statusNota(n, today) })),
        };
      });
    },

    // POST /api/v1/piutang/pembayaran
    bayar(input) {
      return call(
        'keuangan.edit',
        (d, { oleh, today }) =>
          recordPayment(d, {
            notaId: String(input.notaId ?? ''),
            jumlah: reqInt(input.jumlah, 'Jumlah bayar', 1, MAX_RUPIAH),
            tanggal: reqDate(input.tanggal, 'Tanggal bayar', { today }),
            catatan: cleanText(input.catatan, 120),
            oleh,
          }),
        { write: true },
      );
    },
  },

  payroll: {
    // GET /api/v1/payroll/periode
    periods() {
      return call('keuangan.view', (_d, { today }) => {
        const current = periodOf(today);
        return Array.from({ length: 6 }, (_, i) => {
          const p = periodOf(addDays(current.start, -14 * i));
          return { ...p, berjalan: i === 0 };
        });
      });
    },

    // GET /api/v1/payroll/borongan?periode=
    borongan(periodeKey) {
      return call('keuangan.view', (d) => boronganRows(d, periodeKey));
    },

    // GET /api/v1/payroll/tetap?periode=
    tetap(periodeKey) {
      return call('keuangan.view', (d) =>
        d.pekerja
          .filter((p) => p.tipe === 'tetap')
          .map((p) => ({ pekerja: p, dibayar: d.payroll.find((x) => x.tipe === 'tetap' && x.periodeKey === periodeKey && x.pekerjaId === p.id) ?? null })),
      );
    },

    // POST /api/v1/payroll/borongan
    bayarBorongan({ periodeKey, pekerjaId }) {
      return call(
        'keuangan.edit',
        (d, { oleh, today }) => {
          if (periodOf(periodeKey).end >= today) fail('Periode belum berakhir. Gaji dibayar setelah periode selesai.');
          return payBorongan(d, { periodeKey, pekerjaId: String(pekerjaId), tanggal: today, oleh });
        },
        { write: true },
      );
    },

    // POST /api/v1/payroll/tetap
    bayarTetap({ periodeKey, pekerjaId, hariKerja }) {
      return call(
        'keuangan.edit',
        (d, { oleh, today }) => {
          if (periodOf(periodeKey).end >= today) fail('Periode belum berakhir. Gaji dibayar setelah periode selesai.');
          return payTetap(d, { periodeKey, pekerjaId: String(pekerjaId), hariKerja: reqInt(hariKerja, 'Hari kerja', 0, 14), tanggal: today, oleh });
        },
        { write: true },
      );
    },

    // PATCH /api/v1/pekerja/:id
    setGajiHarian(pekerjaId, gajiHarian) {
      return call(
        'keuangan.edit',
        (d) => {
          const p = d.pekerja.find((x) => x.id === pekerjaId && x.tipe === 'tetap');
          if (!p) throw new ApiError(404, 'Karyawan tidak ditemukan.');
          p.gajiHarian = reqInt(gajiHarian, 'Gaji harian', 0, 10_000_000);
          return p;
        },
        { write: true },
      );
    },
  },

  kas: {
    // GET /api/v1/kas/bulan
    months() {
      return call('keuangan.view', (d, { today }) => {
        const first = d.kas.reduce((min, k) => (k.tanggal < min ? k.tanggal : min), today);
        const out = [];
        for (let m = monthKey(today); m >= monthKey(first); m = shiftMonth(m, -1)) out.push(m);
        return out;
      });
    },

    // GET /api/v1/kas?bulan=YYYY-MM
    list(bulan) {
      return call('keuangan.view', (d) => {
        if (!/^\d{4}-\d{2}$/.test(bulan)) fail('Bulan tidak valid.');
        const sign = (k) => (k.jenis === 'masuk' ? k.jumlah : -k.jumlah);
        const saldoAwal = d.kas.filter((k) => monthKey(k.tanggal) < bulan).reduce((s, k) => s + sign(k), 0);
        const entries = d.kas
          .filter((k) => monthKey(k.tanggal) === bulan)
          .sort((a, b) => (a.tanggal === b.tanggal ? (a.id < b.id ? -1 : 1) : a.tanggal < b.tanggal ? -1 : 1));
        let saldo = saldoAwal;
        const rows = entries.map((k) => {
          saldo += sign(k);
          return { ...k, saldo };
        });
        const masuk = entries.filter((k) => k.jenis === 'masuk').reduce((s, k) => s + k.jumlah, 0);
        const keluar = entries.filter((k) => k.jenis === 'keluar').reduce((s, k) => s + k.jumlah, 0);
        return { bulan, saldoAwal, masuk, keluar, saldoAkhir: saldoAwal + masuk - keluar, rows };
      });
    },

    // POST /api/v1/kas
    create(input) {
      return call(
        'keuangan.edit',
        (d, { oleh, today }) => {
          const KATEGORI = ['Paket COD', 'Operasional luar kantor', 'Bahan baku', 'Listrik & internet', 'Pemasukan lain', 'Pengeluaran lain'];
          if (!KATEGORI.includes(input.kategori)) fail('Kategori tidak valid.', 'kategori');
          return addKas(d, {
            tanggal: reqDate(input.tanggal, 'Tanggal', { today }),
            jenis: input.jenis === 'masuk' ? 'masuk' : 'keluar',
            kategori: input.kategori,
            uraian: reqText(input.uraian, 'Uraian', 120),
            jumlah: reqInt(input.jumlah, 'Jumlah', 1, MAX_RUPIAH),
            otomatis: false,
            oleh,
          });
        },
        { write: true },
      );
    },

    // DELETE /api/v1/kas/:id  (hanya entri manual)
    remove(id) {
      return call(
        'keuangan.edit',
        (d) => {
          const k = d.kas.find((x) => x.id === id);
          if (!k) throw new ApiError(404, 'Entri kas tidak ditemukan.');
          if (k.otomatis) fail('Entri otomatis (dari nota, piutang, atau payroll) tidak bisa dihapus manual.');
          if (k.kategori === 'Saldo awal') fail('Saldo awal tidak bisa dihapus.');
          d.kas = d.kas.filter((x) => x.id !== id);
          return { id };
        },
        { write: true },
      );
    },
  },

  analisis: {
    // GET /api/v1/analisis/ringkasan?bulan=6
    overview(jumlahBulan = 6) {
      return call('analisis.view', (d, { today }) => {
        const n = [3, 6].includes(Number(jumlahBulan)) ? Number(jumlahBulan) : 6;
        const bulanList = Array.from({ length: n }, (_, i) => shiftMonth(monthKey(today), -(n - 1 - i)));
        const awal = `${bulanList[0]}-01`;

        const penjualan = bulanList.map((b) => {
          const ns = d.nota.filter((x) => monthKey(x.tanggal) === b);
          return {
            bulan: b,
            tunai: ns.filter((x) => x.metode === 'tunai').reduce((s, x) => s + x.total, 0),
            tempo: ns.filter((x) => x.metode === 'tempo').reduce((s, x) => s + x.total, 0),
          };
        });

        const kas = bulanList.map((b) => {
          const ks = d.kas.filter((k) => monthKey(k.tanggal) === b && k.kategori !== 'Saldo awal');
          return {
            bulan: b,
            masuk: ks.filter((k) => k.jenis === 'masuk').reduce((s, k) => s + k.jumlah, 0),
            keluar: ks.filter((k) => k.jenis === 'keluar').reduce((s, k) => s + k.jumlah, 0),
          };
        });

        const terjual = new Map();
        for (const nota of d.nota.filter((x) => x.tanggal >= awal)) {
          for (const it of nota.items) terjual.set(it.kode, (terjual.get(it.kode) ?? 0) + it.qty);
        }
        const topPatung = [...terjual.entries()]
          .map(([kode, qty]) => {
            const p = d.patung.find((x) => x.kode === kode);
            return { kode, nama: `${p?.nama ?? kode} ${p?.ukuran ?? ''}`.trim(), qty };
          })
          .sort((a, b) => b.qty - a.qty)
          .slice(0, 6);

        const aging = { belum: 0, d30: 0, d60: 0, lebih: 0 };
        for (const nota of d.nota.filter((x) => x.metode === 'tempo' && sisaNota(x) > 0)) {
          const late = diffDays(today, nota.jatuhTempo);
          const s = sisaNota(nota);
          if (late <= 0) aging.belum += s;
          else if (late <= 30) aging.d30 += s;
          else if (late <= 60) aging.d60 += s;
          else aging.lebih += s;
        }

        const perToko = piutangPerToko(d, today);
        const bulanIni = penjualan[penjualan.length - 1];
        return {
          bulanList,
          kpi: {
            penjualanBulanIni: bulanIni.tunai + bulanIni.tempo,
            totalPiutang: perToko.reduce((s, t) => s + t.sisa, 0),
            piutangLewat: perToko.reduce((s, t) => s + t.lewatJatuhTempo, 0),
            tokoLewat: perToko.filter((t) => t.lewatJatuhTempo > 0).length,
            saldoKas: d.kas.reduce((s, k) => s + (k.jenis === 'masuk' ? k.jumlah : -k.jumlah), 0),
          },
          penjualan,
          kas,
          topPatung,
          aging,
          topPiutang: perToko.filter((t) => t.sisa > 0).sort((a, b) => b.lewatJatuhTempo - a.lewatJatuhTempo || b.sisa - a.sisa).slice(0, 5),
        };
      });
    },
  },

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
            id: nextId(d, 'risk', 'RR', 4),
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
            id: nextId(d, 'ringkasan', 'RS', 4),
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
