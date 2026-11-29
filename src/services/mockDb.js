// Data SINTETIS untuk prototype. Bukan data operasional riil Maltajaya.
// Disimulasikan kronologis ~120 hari ke belakang memakai aturan bisnis yang sama
// dengan aplikasi, sehingga stok, piutang, payroll, dan kas saling konsisten.

import { addDays, parseISO, periodOf, todayISO } from '../lib/date';
import {
  addKas,
  applyStock,
  boronganRows,
  createBatch,
  createKebutuhan,
  createNota,
  finishRepair,
  inspectBatch,
  payBorongan,
  payTetap,
  recordPayment,
  sisaNota,
} from './domain';

// Versi 2: semua ID berupa UUID (data versi lama dibuat ulang otomatis).
export const DB_VERSION = 2;
const STORAGE_KEY = 'mj_demo_db';
const SEED_USER = 'Sistem (data awal)';

// [kode, nama, bahan, ukuran, harga jual, tarif borongan per patung, stok awal]
const PATUNG = [
  ['P-001', 'Patung Bunda Maria', 'Fiberglass', '30 cm', 175_000, 15_000, 40],
  ['P-002', 'Patung Bunda Maria', 'Fiberglass', '60 cm', 450_000, 35_000, 18],
  ['P-003', 'Patung Hati Kudus Yesus', 'Fiberglass', '40 cm', 275_000, 22_000, 25],
  ['P-004', 'Patung Santo Yosef', 'Fiberglass', '40 cm', 265_000, 20_000, 22],
  ['P-005', 'Patung Santo Antonius', 'Fiberglass', '30 cm', 185_000, 15_000, 26],
  ['P-006', 'Patung Malaikat Pelindung', 'Fiberglass', '25 cm', 150_000, 12_000, 35],
  ['P-007', 'Patung Pieta', 'Fiberglass', '35 cm', 395_000, 30_000, 14],
  ['P-008', 'Patung Keluarga Kudus', 'Fiberglass', '30 cm', 325_000, 25_000, 20],
  ['P-009', 'Patung Bunda Maria Fatima', 'Fiberglass', '100 cm', 1_450_000, 110_000, 5],
  ['S-001', 'Salib Dinding', 'Kayu', '30 cm', 120_000, 10_000, 45],
  ['S-002', 'Salib Dinding', 'Kayu', '50 cm', 210_000, 16_000, 30],
  ['S-003', 'Salib Altar', 'Fiberglass', '60 cm', 520_000, 40_000, 10],
];

// [nama, kota, profil keterlambatan bayar dalam hari (untuk simulasi saja)]
const TOKO = [
  ['Toko Rohani Kasih Abadi', 'Yogyakarta', -10],
  ['Toko Rohani Sumber Berkat', 'Klaten', 0],
  ['Toko Rohani Bintang Timur', 'Semarang', 35],
  ['Toko Rohani Damai Sejahtera', 'Surakarta', 5],
  ['Toko Rohani Terang Iman', 'Magelang', 50],
  ['Toko Rohani Cahaya Kasih', 'Purwokerto', 15],
  ['Toko Rohani Santa Maria', 'Muntilan', -5],
  ['Toko Rohani Gloria', 'Surabaya', 25],
  ['Toko Rohani Immanuel', 'Malang', 0],
  ['Toko Rohani Pelita', 'Wonosari', 60],
];

const PELANGGAN_UMUM = ['Paroki Santo Yusup', 'Bpk. Antonius', 'Ibu Maria Ningsih', 'Kapel Susteran', 'Bpk. Yohanes'];

const PEKERJA = [
  { nama: 'Sutrisno', tipe: 'borongan', jabatan: 'Perajin cetak & amplas', gajiHarian: 0 },
  { nama: 'Wahyudi', tipe: 'borongan', jabatan: 'Perajin cetak & amplas', gajiHarian: 0 },
  { nama: 'Suparmi', tipe: 'borongan', jabatan: 'Pengecat & perias', gajiHarian: 0 },
  { nama: 'Joko Santoso', tipe: 'borongan', jabatan: 'Perajin kayu', gajiHarian: 0 },
  { nama: 'Rina Astuti', tipe: 'tetap', jabatan: 'Admin nota & inventory', gajiHarian: 110_000 },
  { nama: 'Dewi Lestari', tipe: 'tetap', jabatan: 'Admin keuangan', gajiHarian: 115_000 },
  { nama: 'Bambang Riyadi', tipe: 'tetap', jabatan: 'Staf gudang barang jadi', gajiHarian: 95_000 },
];

function mulberry32(seed) {
  let a = seed;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function emptyDb() {
  return {
    version: DB_VERSION,
    seq: {},
    patung: PATUNG.map(([kode, nama, bahan, ukuran, harga, tarifBorongan]) => ({
      kode,
      nama,
      bahan,
      ukuran,
      harga,
      tarifBorongan,
      stok: 0,
    })),
    toko: TOKO.map(([nama, kota], i) => ({
      id: crypto.randomUUID(),
      nama,
      kota,
      telepon: `0812-0000-${String(1001 + i)}`,
    })),
    pekerja: PEKERJA.map((p) => ({ ...p, id: crypto.randomUUID() })),
    mutasi: [],
    nota: [],
    pembayaran: [],
    kebutuhan: [],
    batch: [],
    qcLog: [],
    kas: [],
    payroll: [],
    riskRuns: [],
    ringkasan: [],
  };
}

export function createSeed() {
  const rand = mulberry32(20261021);
  const randint = (a, b) => a + Math.floor(rand() * (b - a + 1));
  const pick = (arr) => arr[Math.floor(rand() * arr.length)];

  const db = emptyDb();
  const today = todayISO();
  const start = addDays(today, -120);
  const oleh = SEED_USER;
  const borongan = db.pekerja.filter((p) => p.tipe === 'borongan');
  const tetap = db.pekerja.filter((p) => p.tipe === 'tetap');
  const lastClosedPeriod = periodOf(addDays(periodOf(today).start, -1));

  // Agenda kejadian yang dijadwalkan ke tanggal tertentu.
  const agenda = new Map();
  const schedule = (tgl, fn) => {
    if (tgl >= today) return; // kejadian hari ini/ke depan dibiarkan tertunda (antrean nyata)
    if (!agenda.has(tgl)) agenda.set(tgl, []);
    agenda.get(tgl).push(fn);
  };

  PATUNG.forEach(([kode, , , , , , stokAwal]) => {
    applyStock(db, { kode, delta: stokAwal, jenis: 'masuk', tanggal: start, keterangan: 'Stok awal (migrasi data)', oleh });
  });
  addKas(db, { tanggal: start, jenis: 'masuk', kategori: 'Saldo awal', uraian: 'Saldo awal kas', jumlah: 35_000_000, otomatis: false, oleh });

  const scheduleQc = (batchId, tgl) => {
    schedule(tgl, () => {
      const b = db.batch.find((x) => x.id === batchId);
      if (!b || b.menungguQc === 0) return;
      const perbaikan = rand() < 0.3 ? Math.min(b.menungguQc, randint(1, 2)) : 0;
      inspectBatch(db, { batchId, lolos: b.menungguQc - perbaikan, perbaikan, tanggal: tgl, catatan: perbaikan ? 'Cat belum rata' : '', oleh });
      if (perbaikan > 0) {
        schedule(addDays(tgl, 2), () => {
          finishRepair(db, { batchId, qty: perbaikan });
          scheduleQc(batchId, addDays(tgl, 3));
        });
      }
    });
  };

  for (let d = 0; d < 120; d++) {
    const tgl = addDays(start, d);
    const dow = parseISO(tgl).getDay();

    for (const fn of agenda.get(tgl) ?? []) fn();
    if (dow === 0) continue; // Minggu libur

    // Produksi: Senin & Kamis, dua batch. Kebutuhan dari nota didahulukan.
    if (dow === 1 || dow === 4) {
      for (let k = 0; k < 2; k++) {
        const kebutuhan = db.kebutuhan.find((x) => x.status === 'menunggu');
        let kode;
        let qty;
        if (kebutuhan) {
          kode = kebutuhan.kode;
          qty = Math.max(kebutuhan.qty, randint(4, 8));
        } else {
          const kandidat = [...db.patung].sort((a, b) => a.stok - b.stok).slice(0, 5);
          kode = pick(kandidat).kode;
          qty = kode === 'P-009' ? randint(1, 2) : randint(6, 14);
        }
        const perajin = kode.startsWith('S-') && kode !== 'S-003' ? borongan[3] : pick(borongan.slice(0, 3));
        const b = createBatch(db, { tanggal: tgl, kode, perajinId: perajin.id, qty, kebutuhanId: kebutuhan?.id, oleh });
        scheduleQc(b.id, addDays(tgl, 2));
      }
    }

    // Penjualan
    if (rand() < 0.5) {
      const umum = rand() < 0.15;
      const nItems = umum ? 1 : randint(1, 4);
      const kodes = [...db.patung].sort(() => rand() - 0.5).slice(0, nItems).map((p) => p.kode);
      const items = kodes.map((kode) => ({ kode, qty: umum ? randint(1, 2) : kode === 'P-009' ? 1 : randint(2, 8) }));
      const tokoIdx = randint(0, db.toko.length - 1);
      const metode = umum ? 'tunai' : rand() < 0.75 ? 'tempo' : 'tunai';
      const kekurangan = d > 90 && rand() < 0.4; // sebagian pesanan terbaru jadi kebutuhan produksi
      const adaStok = items.some((it) => db.patung.find((p) => p.kode === it.kode).stok > 0);
      if (adaStok) {
        const safeItems = kekurangan
          ? items
          : items.map((it) => ({ ...it, qty: Math.min(it.qty, db.patung.find((p) => p.kode === it.kode).stok) })).filter((it) => it.qty > 0);
        const { nota } = createNota(db, {
          tanggal: tgl,
          tokoId: umum ? null : db.toko[tokoIdx].id,
          pelanggan: umum ? pick(PELANGGAN_UMUM) : null,
          items: safeItems,
          metode,
          tempoHari: 60,
          catatan: '',
          kekuranganKeProduksi: true,
          oleh,
        });

        if (metode === 'tempo') {
          const delay = TOKO[tokoIdx][2] + randint(-7, 10);
          const payDay = addDays(nota.jatuhTempo, delay);
          if (rand() < 0.2) {
            const half = Math.round(nota.total / 2 / 1000) * 1000;
            schedule(payDay, () => recordPayment(db, { notaId: nota.id, jumlah: half, tanggal: payDay, catatan: 'Cicilan', oleh }));
            const payDay2 = addDays(payDay, 21);
            schedule(payDay2, () => {
              const n = db.nota.find((x) => x.id === nota.id);
              const sisa = sisaNota(n);
              if (sisa > 0) recordPayment(db, { notaId: nota.id, jumlah: sisa, tanggal: payDay2, catatan: 'Pelunasan', oleh });
            });
          } else {
            schedule(payDay, () => recordPayment(db, { notaId: nota.id, jumlah: nota.total, tanggal: payDay, catatan: 'Transfer', oleh }));
          }
        }
      }
    }

    // Pengeluaran operasional
    if (dow === 6) {
      addKas(db, { tanggal: tgl, jenis: 'keluar', kategori: 'Paket COD', uraian: 'Pembayaran paket COD ekspedisi', jumlah: randint(15, 60) * 10_000, otomatis: false, oleh });
    }
    if (dow === 3 && rand() < 0.6) {
      addKas(db, { tanggal: tgl, jenis: 'keluar', kategori: 'Bahan baku', uraian: 'Resin, serat fiberglass, dan cat', jumlah: randint(10, 30) * 100_000, otomatis: false, oleh });
    }
    if (d % 10 === 5) {
      addKas(db, { tanggal: tgl, jenis: 'keluar', kategori: 'Operasional luar kantor', uraian: 'Transport pengiriman & biaya perajin luar', jumlah: randint(20, 80) * 10_000, otomatis: false, oleh });
    }

    // Payroll: periode yang sudah selesai dibayar 2 hari setelah berakhir,
    // kecuali periode terakhir yang sengaja dibiarkan belum dibayar untuk demo.
    const period = periodOf(tgl);
    if (tgl === addDays(period.start, 2)) {
      const prev = periodOf(addDays(period.start, -1));
      if (prev.start >= start && prev.key < lastClosedPeriod.key) {
        for (const row of boronganRows(db, prev.key)) {
          if (row.total > 0) payBorongan(db, { periodeKey: prev.key, pekerjaId: row.pekerja.id, tanggal: tgl, oleh });
        }
        for (const k of tetap) payTetap(db, { periodeKey: prev.key, pekerjaId: k.id, hariKerja: randint(10, 12), tanggal: tgl, oleh });
      }
    }
  }

  // Contoh pekerjaan yang masih berjalan untuk demo halaman Produksi & QC.
  const kemarin = addDays(today, -1);
  createKebutuhan(db, { tanggal: kemarin, kode: 'P-007', qty: 10, sumber: 'manual', ref: 'Persiapan pesanan Natal', oleh });
  const suparmi = db.pekerja.find((p) => p.nama === 'Suparmi');
  const contoh = createBatch(db, { tanggal: addDays(today, -3), kode: 'P-002', perajinId: suparmi.id, qty: 8, oleh });
  inspectBatch(db, { batchId: contoh.id, lolos: 5, perbaikan: 3, tanggal: kemarin, catatan: 'Periasan wajah kurang rapi', oleh });

  return db;
}

export function loadDb() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (raw) {
      const db = JSON.parse(raw);
      if (db && db.version === DB_VERSION && Array.isArray(db.patung)) return db;
    }
  } catch {
    // data rusak atau storage tidak tersedia: buat ulang
  }
  const db = createSeed();
  saveDb(db);
  return db;
}

export function saveDb(db) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // storage penuh/terblokir: data tetap ada di memori selama tab terbuka
  }
}

export function clearDb() {
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // abaikan
  }
}
