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

export const produksiApi = {
  async batches() {
    return (await listAll(root)).map(toBatch);
  },

  async perajin() {
    return (await listAll(root + '/artisans')).map((row) => ({
      id: row.id, kode: row.employee_code, nama: row.full_name,
    }));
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
};

export const qcApi = {
  async antrean() {
    return (await listAll(root, { queue: 'pending' })).map(toBatch);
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
