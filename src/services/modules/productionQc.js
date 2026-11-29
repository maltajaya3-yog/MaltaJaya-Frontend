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

  async createBatch({ productId, perajinId, qty }) {
    return toBatch(await http.post(root, {
      product_id: productId,
      employee_id: perajinId,
      production_date: todayISO(),
      produced_qty: qty,
    }));
  },

  finishRepair(batchId, qty, action) {
    return http.post(batchPath(batchId, 'rework-complete'), { ...action, repaired_qty: qty });
  },
};

export const qcApi = {
  async antrean() {
    return (await listAll(root, { queue: 'pending' })).map(toBatch);
  },

  async riwayat() {
    return (await listAll(root + '/inspections')).map(toInspection);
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
