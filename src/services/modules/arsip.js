import { cleanText } from '../../lib/validate';
import { http } from '../http';

// Arsip (soft delete) pelanggan, batch produksi, draf payroll, dan karyawan.
export const JENIS_ARSIP = {
  customer: 'Pelanggan',
  batch: 'Batch produksi',
  payroll: 'Draf payroll',
  employee: 'Karyawan',
};

const path = (jenis, id) => `/archive/${encodeURIComponent(jenis)}/${encodeURIComponent(id)}`;

export const arsipApi = {
  async list({ jenis = '', q = '', page = 1, limit = 25 } = {}) {
    const params = { page, limit };
    if (jenis) params.type = jenis;
    if (q.trim()) params.search = q.trim();
    const { items, meta } = await http.get('/archive', { params, withMeta: true });
    return {
      masaSimpan: items.retention_days,
      total: meta?.total ?? 0,
      rows: items.items.map((r) => ({
        jenis: r.type,
        id: r.id,
        nama: r.name,
        kode: r.code,
        diarsipkan: r.deleted_at,
        alasan: r.delete_reason,
        oleh: r.deleted_by_name,
        punyaRiwayat: r.has_history,
        hapusPada: r.purge_at,
      })),
    };
  },

  async pengaturan() {
    const data = await http.get('/archive/settings');
    return { masaSimpan: data.retention_days, maksimal: data.max_retention_days };
  },

  simpanPengaturan(masaSimpan) {
    return http.put('/archive/settings', { retention_days: masaSimpan });
  },

  arsipkan(jenis, id, alasan) {
    return http.post(path(jenis, id), { reason: cleanText(alasan, 200) });
  },

  pulihkan(jenis, id) {
    return http.post(`${path(jenis, id)}/restore`);
  },

  hapusPermanen(jenis, id) {
    return http.delete(path(jenis, id));
  },
};
