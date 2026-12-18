import { todayISO } from '../../lib/date';
import { cleanText } from '../../lib/validate';
import { http } from '../http';

const root = '/production-qc';
const batchPath = (id, action) => `${root}/${encodeURIComponent(id)}/${action}`;

const statuses = { pending: 'menunggu_qc', rework: 'perbaikan', passed: 'selesai', rejected: 'selesai' };

function toBatch(row) {
  return {
    id: row.id,
    no: row.batch_code,
    tanggal: row.production_date,
    kode: row.product_sku ?? '',
    nama: row.product_name ?? 'Produk',
    ukuran: row.product_size ?? '',
    perajin: row.employee_name ?? '–',
    qty: row.produced_qty,
    menungguQc: row.pending_qc_qty,
    perbaikan: row.rework_qty,
    lolos: row.passed_qty,
    ditolak: row.rejected_qty,
    status: statuses[row.qc_status],
    kebutuhanId: row.requirement_id ?? null,
    kebutuhanNo: row.requirement_code ?? null,
    // Batch per proses (Cetak, Prodo, Cat, Rias, Plastik). Batch lama: usesStages = false.
    usesStages: Boolean(row.uses_stages),
    proses: (row.stages ?? []).map((s) => ({ kode: s.stage, label: LABEL_PROSES[s.stage], lolos: s.passed_qty, perbaikan: s.rework_qty })),
    selesaiPada: row.completed_at ?? null,
  };
}

export const PROSES = Object.freeze([
  { kode: 'cetak', label: 'Cetak', borongan: true },
  { kode: 'prodo', label: 'Prodo', borongan: true },
  { kode: 'cat', label: 'Cat', borongan: true },
  { kode: 'rias', label: 'Rias', borongan: false },
  { kode: 'plastik', label: 'Plastik', borongan: false },
]);
const LABEL_PROSES = Object.fromEntries(PROSES.map((p) => [p.kode, p.label]));

/** Detail batch per proses: ringkasan, rincian perajin, dan riwayat kejadian. */
function toTahapan({ batch, stages, events }) {
  return {
    batch: {
      id: batch.id, no: batch.batch_code, tanggal: batch.production_date, kode: batch.product_sku, nama: batch.product_name,
      ukuran: batch.product_size ?? '', qty: batch.produced_qty, kebutuhanNo: batch.requirement_code ?? null,
      selesai: batch.completed, selesaiPada: batch.completed_at ?? null, usesStages: batch.uses_stages,
    },
    proses: stages.map((s) => ({
      kode: s.stage, label: s.label, borongan: s.borongan, target: s.target, lolos: s.passed_qty, perbaikan: s.rework_qty,
      kurang: s.remaining_qty, bisaDiperiksa: s.available_qty, batas: s.limit_qty ?? s.target,
      perajin: s.workers.map((w) => ({ id: w.employee_id, nama: w.employee_name, kode: w.employee_code, lolos: w.passed_qty, perbaikan: w.rework_qty })),
    })),
    kejadian: events.map((e) => ({
      id: e.id, jenis: e.event_type === 'inspection' ? 'pemeriksaan' : 'perbaikan_selesai', proses: LABEL_PROSES[e.stage],
      perajin: e.employee_name, lolos: e.passed_qty, perbaikan: e.rework_qty, diperbaiki: e.repaired_qty,
      catatan: e.notes, oleh: e.actor_name ?? '–', tanggal: e.operation_date, waktu: e.created_at,
    })),
  };
}

function toKebutuhan(row) {
  return {
    id: row.id,
    no: row.requirement_code,
    tanggal: row.request_date,
    productId: row.product_id,
    kode: row.product_sku,
    nama: row.product_name,
    ukuran: row.product_size ?? '',
    stok: row.product_stock,
    qty: row.requested_qty,
    sumber: row.source,
    ref: row.reference_note,
    status: row.status,
    dibuat: row.produced_qty,
    lolos: row.passed_qty,
    batchNo: row.batch_codes ?? [],
    oleh: row.created_by_name,
    alasanBatal: row.cancel_reason,
  };
}

function toInspection(row) {
  return {
    id: row.id,
    batchNo: row.batch_code,
    tanggal: row.operation_date,
    nama: row.product_name,
    perajin: row.employee_name ?? '–',
    oleh: row.inspector_name ?? '–',
    lolos: row.passed_qty,
    perbaikan: row.rework_qty,
    ditolak: row.rejected_qty,
    catatan: row.notes,
    batchId: row.batch_id,
    kode: row.product_sku ?? '',
    ukuran: row.product_size ?? '',
    kebutuhanNo: row.requirement_code ?? null,
    tanggalProduksi: row.production_date ?? null,
    waktu: row.created_at,
  };
}

async function listAll(path, filters = {}) {
  const page = (pageNumber) => http.get(path, { params: { ...filters, page: pageNumber, limit: 100 }, withMeta: true });
  const first = await page(1);
  const rest = await Promise.all(Array.from({ length: Math.max(0, (first.meta?.total_pages ?? 1) - 1) },
    (_, i) => page(i + 2)));
  return [first, ...rest].flatMap((result) => result.items);
}

// Cache daftar perajin; dikosongkan saat data karyawan diubah (lihat clearPerajinCache).
const PERAJIN_TTL_MS = 5 * 60 * 1000;
let perajinCache = null;
export function clearPerajinCache() {
  perajinCache = null;
}

export const produksiApi = {
  async batches() {
    return (await listAll(root)).map(toBatch);
  },

  /** Daftar perajin borongan aktif. Di-cache 5 menit (jarang berubah) agar form QC/Produksi cepat dibuka. */
  async perajin({ fresh = false } = {}) {
    if (!fresh && perajinCache && Date.now() - perajinCache.at < PERAJIN_TTL_MS) return perajinCache.promise;
    const promise = listAll(root + '/artisans').then((rows) =>
      rows.map((row) => ({ id: row.id, kode: row.employee_code, nama: row.full_name, bagian: row.team_group ?? '' })),
    );
    perajinCache = { at: Date.now(), promise };
    promise.catch(() => {
      perajinCache = null;
    });
    return promise;
  },

  async createBatch({ productId, perajinId, qty, kebutuhanId = null }) {
    return toBatch(await http.post(root, {
      product_id: productId,
      employee_id: perajinId,
      production_date: todayISO(),
      produced_qty: qty,
      requirement_id: kebutuhanId,
    }));
  },

  /**
   * Riwayat aktivitas menu Produksi (terbaru dulu). `kelompok`: batch | pengajuan; `jenis`: satu jenis kejadian.
   * Hasil: { rows, total, totalPages }.
   */
  async aktivitas({ kelompok = '', jenis = '', dari = '', sampai = '', page = 1, limit = 10 } = {}) {
    const params = { page, limit };
    if (kelompok) params.group = kelompok;
    if (jenis) params.kind = jenis;
    if (dari) params.from = dari;
    if (sampai) params.to = sampai;
    const { items, meta } = await http.get(root + '/activity', { params, withMeta: true });
    return {
      rows: items.map((row) => ({
        id: row.id,
        kelompok: row.group,
        jenis: row.kind,
        waktu: row.at,
        no: row.ref_code,
        kebutuhanNo: row.related_code,
        kode: row.product_sku ?? '',
        nama: row.product_name ?? 'Produk',
        ukuran: row.product_size ?? '',
        qty: row.qty,
        lolos: row.passed_qty,
        perbaikan: row.rework_qty,
        ditolak: row.rejected_qty,
        perajin: row.employee_name,
        oleh: row.actor_name ?? '–',
        catatan: row.notes,
      })),
      total: meta?.total ?? items.length,
      totalPages: Math.max(1, meta?.total_pages ?? 1),
      // Total unit pada filter & periode aktif (semua halaman).
      totalPerbaikan: meta?.summary?.rework_qty ?? 0,
      totalDiperbaiki: meta?.summary?.repaired_qty ?? 0,
    };
  },

  /** Kebutuhan produksi. `status`: aktif | menunggu | diproses | selesai | dibatalkan (kosong = semua). */
  async kebutuhan(status) {
    return (await listAll('/production-requirements', status ? { status } : {})).map(toKebutuhan);
  },

  /** items: [{ productId, qty, sumber?, catatan? }] — beberapa barang diajukan dalam satu transaksi. */
  async createKebutuhan(items) {
    const rows = await http.post('/production-requirements', {
      items: items.map((it) => ({
        product_id: it.productId,
        requested_qty: it.qty,
        source: it.sumber ?? 'manual',
        reference_note: cleanText(it.catatan, 200) || null,
      })),
    });
    return rows.map(toKebutuhan);
  },

  async cancelKebutuhan(id, alasan) {
    return toKebutuhan(await http.patch(`/production-requirements/${encodeURIComponent(id)}/cancel`, { reason: cleanText(alasan, 200) }));
  },

  finishRepair(batchId, qty, action) {
    return http.post(batchPath(batchId, 'rework-complete'), { ...action, repaired_qty: qty });
  },

  /** Unit yang sedang diperbaiki per proses (batch per proses). */
  async perbaikanProses() {
    return (await http.get(root + '/stage-rework')).map((r) => ({
      id: `${r.batch_id}:${r.stage}`, batchId: r.batch_id, no: r.batch_code, kode: r.product_sku, nama: r.product_name,
      ukuran: r.product_size ?? '', kebutuhanNo: r.requirement_code ?? null, proses: r.stage, prosesLabel: r.stage_label,
      qty: r.rework_qty, catatan: r.last_note, sejak: r.last_rework_at,
    }));
  },

  /** Perbaikan satu proses selesai → unit kembali bisa diperiksa QC. */
  async finishStageRepair(batchId, proses, qty, action) {
    return toTahapan(await http.post(batchPath(batchId, 'stages/rework-complete'), { ...action, stage: proses, repaired_qty: qty }));
  },
};

export const qcApi = {
  async antrean() {
    return (await listAll(root, { queue: 'pending' })).map(toBatch);
  },

  async perajin() {
    return produksiApi.perajin();
  },

  async tahapan(batchId) {
    return toTahapan(await http.get(batchPath(batchId, 'stages')));
  },

  /** entri: [{ proses, perajinId?, lolos, perbaikan, catatan? }] — disimpan sekaligus. */
  async inspectProses(batchId, entri, action) {
    return toTahapan(await http.post(batchPath(batchId, 'stages/inspect'), {
      ...action,
      entries: entri.map((e) => ({
        stage: e.proses, employee_id: e.perajinId || null, passed_qty: e.lolos, rework_qty: e.perbaikan,
        notes: cleanText(e.catatan, 200) || null,
      })),
    }));
  },

  /** Batch yang kelima prosesnya sudah lolos (riwayat QC). Hasil: { rows, total, totalPages }. */
  async batchSelesai({ dari = '', sampai = '', page = 1, limit = 10 } = {}) {
    const params = { page, limit };
    if (dari) params.from = dari;
    if (sampai) params.to = sampai;
    const { items, meta } = await http.get(root + '/completed', { params, withMeta: true });
    return {
      rows: items.map((r) => ({
        id: r.id, no: r.batch_code, tanggal: r.production_date, selesaiPada: r.completed_at, kode: r.product_sku,
        nama: r.product_name, ukuran: r.product_size ?? '', qty: r.produced_qty, kebutuhanNo: r.requirement_code ?? null,
        jumlahPerajin: r.artisan_count, totalPerbaikan: r.total_rework_qty,
      })),
      total: meta?.total ?? items.length,
      totalPages: Math.max(1, meta?.total_pages ?? 1),
    };
  },

  /**
   * Riwayat pemeriksaan QC berhalaman. `dari`/`sampai` (YYYY-MM-DD, opsional) memfilter tanggal pemeriksaan.
   * Hasil: { rows, total, totalPages, totals: { lolos, perbaikan, ditolak } } — totals untuk seluruh filter.
   */
  async riwayat({ dari = '', sampai = '', page = 1, limit = 10 } = {}) {
    const params = { page, limit };
    if (dari) params.from = dari;
    if (sampai) params.to = sampai;
    const { items, meta } = await http.get(root + '/inspections', { params, withMeta: true });
    const t = meta?.totals ?? {};
    return {
      rows: items.map(toInspection),
      total: meta?.total ?? items.length,
      totalPages: Math.max(1, meta?.total_pages ?? 1),
      totals: { lolos: t.passed_qty ?? 0, perbaikan: t.rework_qty ?? 0, ditolak: t.rejected_qty ?? 0 },
    };
  },

  /** Ringkasan satu batch beserta semua pemeriksaan dan pengembalian dari perbaikan, urut waktu. */
  async riwayatBatch(batchId) {
    const { batch, events } = await http.get(`${root}/${encodeURIComponent(batchId)}/events`);
    return {
      batch: toBatch(batch),
      events: events.map((e) => ({
        id: e.id,
        jenis: e.event_type === 'inspection' ? 'pemeriksaan' : 'perbaikan_selesai',
        tanggal: e.operation_date,
        waktu: e.created_at,
        oleh: e.actor_name ?? '–',
        lolos: e.passed_qty,
        perbaikan: e.rework_qty,
        ditolak: e.rejected_qty,
        diperbaiki: e.repaired_qty,
        catatan: e.notes,
      })),
    };
  },

  inspect({ batchId, lolos, perbaikan, ditolak, catatan, action }) {
    return http.patch(batchPath(batchId, 'inspect'), {
      ...action,
      passed_qty: lolos,
      rework_qty: perbaikan,
      rejected_qty: ditolak,
      notes: cleanText(catatan, 500) || null,
    });
  },
};
