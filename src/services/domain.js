// Aturan bisnis inti. Di arsitektur final, logika ini pindah ke backend Express
// (dijalankan dalam transaksi database). Di prototype, dipakai oleh mock API dan seed data.

import { ApiError } from './errors';
import { addDays, diffDays, periodFromKey } from '../lib/date';

export const TEMPO_DEFAULT_HARI = 60;

/**
 * ID data = UUID acak (sama seperti kolom `id UUID` di backend), supaya URL seperti
 * /nota/:id tidak bisa ditebak dengan menaikkan angka. Penghitung `db.seq[key]` tetap
 * dinaikkan untuk nomor yang dibaca manusia (lihat nextNo).
 */
export function nextId(db, key) {
  db.seq[key] = (db.seq[key] ?? 0) + 1;
  return crypto.randomUUID();
}

/** Nomor urut untuk ditampilkan (mis. PR0012), dipakai bersama nextId pada data yang sama. */
export function currentNo(db, key, prefix, width = 4) {
  return `${prefix}${String(db.seq[key] ?? 0).padStart(width, '0')}`;
}

export function findPatung(db, kode) {
  const p = db.patung.find((x) => x.kode === kode);
  if (!p) throw new ApiError(404, `Patung dengan kode ${kode} tidak ditemukan.`);
  return p;
}

export function findToko(db, id) {
  const t = db.toko.find((x) => x.id === id);
  if (!t) throw new ApiError(404, 'Toko tidak ditemukan.');
  return t;
}

/** Satu-satunya pintu perubahan stok, supaya setiap perubahan selalu punya riwayat mutasi. */
export function applyStock(db, { kode, delta, jenis, tanggal, ref = null, keterangan, oleh }) {
  const p = findPatung(db, kode);
  const after = p.stok + delta;
  if (after < 0) {
    throw new ApiError(409, `Stok ${p.nama} (${p.kode}) tidak mencukupi. Tersedia ${p.stok}.`);
  }
  p.stok = after;
  db.mutasi.push({
    id: nextId(db, 'mutasi'),
    tanggal,
    kode,
    jenis,
    qty: delta,
    stokSetelah: after,
    ref,
    keterangan,
    oleh,
  });
}

export function addKas(db, { tanggal, jenis, kategori, uraian, jumlah, ref = null, otomatis = true, oleh }) {
  const entry = {
    id: nextId(db, 'kas'),
    tanggal,
    jenis,
    kategori,
    uraian,
    jumlah,
    ref,
    otomatis,
    oleh,
  };
  db.kas.push(entry);
  return entry;
}

export const sisaNota = (nota) => Math.max(0, nota.total - nota.dibayar);

export function statusNota(nota, today) {
  if (sisaNota(nota) === 0) return 'lunas';
  if (nota.metode === 'tempo' && nota.jatuhTempo < today) return 'jatuh_tempo';
  return nota.dibayar > 0 ? 'sebagian' : 'belum_lunas';
}

export function namaPembeli(db, nota) {
  if (nota.tokoId) return db.toko.find((t) => t.id === nota.tokoId)?.nama ?? 'Toko tidak dikenal';
  return nota.pelanggan || 'Pelanggan umum';
}

/**
 * Membuat nota penjualan dan memotong stok.
 * Jika stok kurang dan `kekuranganKeProduksi` aktif, nota hanya memuat jumlah yang tersedia
 * dan sisanya dicatat sebagai kebutuhan produksi (barang dikirim bertahap).
 */
export function createNota(db, { tanggal, tokoId, pelanggan, items, metode, tempoHari, catatan, kekuranganKeProduksi, oleh }) {
  const merged = new Map();
  for (const it of items) merged.set(it.kode, (merged.get(it.kode) ?? 0) + it.qty);

  const lines = [];
  const kekurangan = [];
  for (const [kode, qty] of merged) {
    const p = findPatung(db, kode);
    const kirim = Math.min(qty, p.stok);
    if (qty > p.stok) kekurangan.push({ kode, nama: p.nama, diminta: qty, tersedia: p.stok, kurang: qty - kirim });
    if (kirim > 0) lines.push({ kode, nama: p.nama, ukuran: p.ukuran, harga: p.harga, qty: kirim, subtotal: p.harga * kirim });
  }

  if (kekurangan.length && !kekuranganKeProduksi) {
    throw new ApiError(409, 'Jumlah melebihi stok yang tersedia.', { kekurangan });
  }
  if (lines.length === 0) {
    throw new ApiError(409, 'Tidak ada item yang bisa dikirim karena stok kosong. Ajukan kebutuhan produksi dari menu Produksi.');
  }

  const id = nextId(db, 'nota');
  const no = `MJ/${tanggal.slice(0, 4)}/${tanggal.slice(5, 7)}/${String(db.seq.nota).padStart(4, '0')}`;
  const total = lines.reduce((s, l) => s + l.subtotal, 0);
  const nota = {
    id,
    no,
    tanggal,
    tokoId: tokoId ?? null,
    pelanggan: tokoId ? null : pelanggan,
    items: lines,
    total,
    metode,
    jatuhTempo: metode === 'tempo' ? addDays(tanggal, tempoHari ?? TEMPO_DEFAULT_HARI) : null,
    dibayar: metode === 'tunai' ? total : 0,
    catatan: catatan || '',
    oleh,
  };
  db.nota.push(nota);

  for (const l of lines) {
    applyStock(db, { kode: l.kode, delta: -l.qty, jenis: 'keluar', tanggal, ref: no, keterangan: `Nota ${no}`, oleh });
  }

  const kebutuhanBaru = kekurangan.map((k) =>
    createKebutuhan(db, { tanggal, kode: k.kode, qty: k.kurang, sumber: 'nota', ref: no, oleh }),
  );

  if (metode === 'tunai') {
    addKas(db, {
      tanggal,
      jenis: 'masuk',
      kategori: 'Penjualan tunai',
      uraian: `Nota ${no} · ${namaPembeli(db, nota)}`,
      jumlah: total,
      ref: no,
      oleh,
    });
  }

  return { nota, kebutuhan: kebutuhanBaru, kekurangan };
}

export function recordPayment(db, { notaId, jumlah, tanggal, catatan, oleh }) {
  const nota = db.nota.find((n) => n.id === notaId);
  if (!nota) throw new ApiError(404, 'Nota tidak ditemukan.');
  if (nota.metode !== 'tempo') throw new ApiError(422, 'Nota tunai sudah lunas saat dibuat.');
  const sisa = sisaNota(nota);
  if (sisa === 0) throw new ApiError(409, 'Nota ini sudah lunas.');
  if (jumlah > sisa) throw new ApiError(422, 'Jumlah pembayaran melebihi sisa piutang.');
  if (tanggal < nota.tanggal) throw new ApiError(422, 'Tanggal bayar tidak boleh sebelum tanggal nota.');

  nota.dibayar += jumlah;
  const bayar = {
    id: nextId(db, 'bayar'),
    notaId,
    tokoId: nota.tokoId,
    tanggal,
    jumlah,
    catatan: catatan || '',
    oleh,
  };
  db.pembayaran.push(bayar);
  addKas(db, {
    tanggal,
    jenis: 'masuk',
    kategori: 'Pembayaran piutang',
    uraian: `Pembayaran ${nota.no} · ${namaPembeli(db, nota)}`,
    jumlah,
    ref: nota.no,
    oleh,
  });
  return bayar;
}

export function createKebutuhan(db, { tanggal, kode, qty, sumber, ref = null, oleh }) {
  findPatung(db, kode);
  const k = {
    id: nextId(db, 'kebutuhan'),
    no: currentNo(db, 'kebutuhan', 'KB'),
    tanggal,
    kode,
    qty,
    sumber,
    ref,
    status: 'menunggu',
    batchId: null,
    oleh,
  };
  db.kebutuhan.push(k);
  return k;
}

export function createBatch(db, { tanggal, kode, perajinId, qty, kebutuhanId, oleh }) {
  findPatung(db, kode);
  // Perajin opsional (batch dari Produksi tanpa perajin); kalau diisi harus perajin borongan.
  if (perajinId && !db.pekerja.some((p) => p.id === perajinId && p.tipe === 'borongan')) {
    throw new ApiError(422, 'Perajin borongan tidak valid.');
  }

  let kebutuhan = null;
  if (kebutuhanId) {
    kebutuhan = db.kebutuhan.find((k) => k.id === kebutuhanId);
    if (!kebutuhan) throw new ApiError(404, 'Kebutuhan produksi tidak ditemukan.');
    if (kebutuhan.status !== 'menunggu') throw new ApiError(409, 'Kebutuhan produksi ini sudah diproses.');
    if (kebutuhan.kode !== kode) throw new ApiError(422, 'Kode patung tidak sama dengan kebutuhan produksi.');
    if (qty < kebutuhan.qty) throw new ApiError(422, `Jumlah produksi minimal ${kebutuhan.qty} sesuai kebutuhan.`);
  }

  const batch = {
    id: nextId(db, 'batch'),
    no: currentNo(db, 'batch', 'PR'),
    tanggal,
    kode,
    perajinId: perajinId || null,
    qty,
    menungguQc: qty,
    perbaikan: 0,
    lolos: 0,
    kebutuhanId: kebutuhan?.id ?? null,
    oleh,
  };
  db.batch.push(batch);
  if (kebutuhan) {
    kebutuhan.status = 'diproses';
    kebutuhan.batchId = batch.id;
    kebutuhan.batchNo = batch.no;
  }
  return batch;
}

/** Hasil pemeriksaan QC. Hanya jumlah yang lolos yang menambah stok barang jadi. */
export function inspectBatch(db, { batchId, lolos, perbaikan, tanggal, catatan, oleh }) {
  const batch = db.batch.find((b) => b.id === batchId);
  if (!batch) throw new ApiError(404, 'Batch produksi tidak ditemukan.');
  if (lolos + perbaikan === 0) throw new ApiError(422, 'Isi jumlah lolos atau perlu perbaikan.');
  if (lolos + perbaikan > batch.menungguQc) {
    throw new ApiError(422, `Jumlah diperiksa melebihi antrean QC (${batch.menungguQc}).`);
  }

  const p = findPatung(db, batch.kode);
  batch.menungguQc -= lolos + perbaikan;
  batch.perbaikan += perbaikan;
  batch.lolos += lolos;

  const log = {
    id: nextId(db, 'qc'),
    batchId,
    batchNo: batch.no,
    tanggal,
    kode: batch.kode,
    perajinId: batch.perajinId,
    lolos,
    perbaikan,
    tarif: p.tarifBorongan,
    catatan: catatan || '',
    oleh,
  };
  db.qcLog.push(log);

  if (lolos > 0) {
    applyStock(db, {
      kode: batch.kode,
      delta: lolos,
      jenis: 'masuk',
      tanggal,
      ref: batch.id,
      keterangan: `Lolos QC batch ${batch.no}`,
      oleh,
    });
  }

  if (batch.kebutuhanId && batch.menungguQc === 0 && batch.perbaikan === 0) {
    const k = db.kebutuhan.find((x) => x.id === batch.kebutuhanId);
    if (k) k.status = 'selesai';
  }
  return log;
}

/** Patung yang sudah diperbaiki dikembalikan ke antrean QC. */
export function finishRepair(db, { batchId, qty }) {
  const batch = db.batch.find((b) => b.id === batchId);
  if (!batch) throw new ApiError(404, 'Batch produksi tidak ditemukan.');
  if (qty > batch.perbaikan) throw new ApiError(422, `Maksimal ${batch.perbaikan} patung dalam perbaikan.`);
  batch.perbaikan -= qty;
  batch.menungguQc += qty;
  return batch;
}

export function statusBatch(b) {
  if (b.menungguQc === 0 && b.perbaikan === 0) return 'selesai';
  if (b.perbaikan > 0) return 'perbaikan';
  return 'menunggu_qc';
}

export function boronganRows(db, periodeKey) {
  const { start, end } = periodFromKey(periodeKey);
  const logs = db.qcLog.filter((l) => l.lolos > 0 && l.tanggal >= start && l.tanggal <= end);
  return db.pekerja
    .filter((p) => p.tipe === 'borongan')
    .map((p) => {
      const byKode = new Map();
      for (const l of logs.filter((x) => x.perajinId === p.id)) {
        const key = `${l.kode}|${l.tarif}`;
        const row = byKode.get(key) ?? { kode: l.kode, nama: findPatung(db, l.kode).nama, tarif: l.tarif, qty: 0 };
        row.qty += l.lolos;
        byKode.set(key, row);
      }
      const rincian = [...byKode.values()].map((r) => ({ ...r, subtotal: r.qty * r.tarif }));
      const dibayar = db.payroll.find((x) => x.tipe === 'borongan' && x.periodeKey === periodeKey && x.pekerjaId === p.id) ?? null;
      return {
        pekerja: p,
        rincian,
        totalQty: rincian.reduce((s, r) => s + r.qty, 0),
        total: rincian.reduce((s, r) => s + r.subtotal, 0),
        dibayar,
      };
    });
}

export function payBorongan(db, { periodeKey, pekerjaId, tanggal, oleh }) {
  const row = boronganRows(db, periodeKey).find((r) => r.pekerja.id === pekerjaId);
  if (!row) throw new ApiError(404, 'Perajin tidak ditemukan.');
  if (row.dibayar) throw new ApiError(409, 'Gaji borongan periode ini sudah dibayar.');
  if (row.total === 0) throw new ApiError(422, 'Tidak ada patung lolos QC pada periode ini.');
  const rec = {
    id: nextId(db, 'payroll'),
    periodeKey,
    tipe: 'borongan',
    pekerjaId,
    rincian: row.rincian,
    total: row.total,
    tanggalBayar: tanggal,
    oleh,
  };
  db.payroll.push(rec);
  addKas(db, {
    tanggal,
    jenis: 'keluar',
    kategori: 'Gaji borongan',
    uraian: `Gaji borongan ${row.pekerja.nama} · periode ${periodeKey}`,
    jumlah: row.total,
    ref: rec.id,
    oleh,
  });
  return rec;
}

export function payTetap(db, { periodeKey, pekerjaId, hariKerja, tanggal, oleh }) {
  const p = db.pekerja.find((x) => x.id === pekerjaId && x.tipe === 'tetap');
  if (!p) throw new ApiError(404, 'Karyawan tidak ditemukan.');
  if (db.payroll.some((x) => x.tipe === 'tetap' && x.periodeKey === periodeKey && x.pekerjaId === pekerjaId)) {
    throw new ApiError(409, 'Gaji tetap periode ini sudah dibayar.');
  }
  const total = hariKerja * p.gajiHarian;
  const rec = {
    id: nextId(db, 'payroll'),
    periodeKey,
    tipe: 'tetap',
    pekerjaId,
    rincian: [{ hariKerja, gajiHarian: p.gajiHarian }],
    total,
    tanggalBayar: tanggal,
    oleh,
  };
  db.payroll.push(rec);
  if (total > 0) {
    addKas(db, {
      tanggal,
      jenis: 'keluar',
      kategori: 'Gaji tetap',
      uraian: `Gaji tetap ${p.nama} · ${hariKerja} hari · periode ${periodeKey}`,
      jumlah: total,
      ref: rec.id,
      oleh,
    });
  }
  return rec;
}

/** Ringkasan piutang per toko. */
export function piutangPerToko(db, today) {
  return db.toko.map((t) => {
    const notas = db.nota.filter((n) => n.tokoId === t.id && n.metode === 'tempo');
    const terbuka = notas.filter((n) => sisaNota(n) > 0);
    const lewat = terbuka.filter((n) => n.jatuhTempo < today);
    const terdekat = terbuka.map((n) => n.jatuhTempo).sort()[0] ?? null;
    return {
      toko: t,
      totalTagihan: notas.reduce((s, n) => s + n.total, 0),
      sisa: terbuka.reduce((s, n) => s + sisaNota(n), 0),
      lewatJatuhTempo: lewat.reduce((s, n) => s + sisaNota(n), 0),
      notaTerbuka: terbuka.length,
      jatuhTempoTerdekat: terdekat,
      hariTerlambatMaks: lewat.length ? Math.max(...lewat.map((n) => diffDays(today, n.jatuhTempo))) : 0,
    };
  });
}
