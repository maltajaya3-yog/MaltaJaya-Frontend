// Modul stok — backend sungguhan: /products (CRUD + foto + stok opname) dan /stock-movements.
// Semua penerjemahan bentuk data backend (snake_case) ↔ komponen FE ada di file ini,
// sehingga halaman tidak perlu tahu nama kolom database.

import { toISO } from '../../lib/date';
import { cleanText } from '../../lib/validate';
import { http } from '../http';

/* ---------- Bentuk data ---------- */

/** Produk backend → `patung` di FE. Harga hanya ada bila backend mengirimnya (field-stripping per role). */
function toPatung(p) {
  const out = {
    id: p.id,
    kode: p.sku_code,
    nama: p.name,
    kategori: p.main_category,
    bahan: p.variant_label ?? '',
    ukuran: p.size_label ?? '',
    stok: p.current_stock,
    saldoAwalTerverifikasi: Boolean(p.stock_initialized_at),
    fotoUrl: p.image_url ?? null,
  };
  if ('selling_price' in p) out.harga = p.selling_price;
  if ('piecework_rate' in p) out.tarifBorongan = p.piecework_rate;
  return out;
}

/** Field form FE → body backend. Tarif hanya dikirim bila diisi (hanya Owner & Manajer yang boleh). */
function toProductBody(input) {
  const body = {
    name: cleanText(input.nama, 200),
    variant_label: cleanText(input.bahan, 100),
    size_label: cleanText(input.ukuran, 50),
    main_category: input.kategori,
  };
  if (input.harga !== undefined) body.selling_price = input.harga;
  if (input.tarifBorongan !== undefined) body.piecework_rate = Number(input.tarifBorongan);
  return body;
}

const JENIS_KE_TIPE = {
  masuk: 'initial_stock,qc_in,invoice_void_in',
  keluar: 'invoice_out',
  penyesuaian: 'adjustment_in,adjustment_out',
};
const TIPE_KE_JENIS = {
  initial_stock: 'masuk',
  qc_in: 'masuk',
  invoice_void_in: 'masuk',
  invoice_out: 'keluar',
  adjustment_in: 'penyesuaian',
  adjustment_out: 'penyesuaian',
};

/** Mutasi backend → baris tabel riwayat mutasi. */
const toMutasi = (m) => ({
  id: m.id,
  tanggal: toISO(new Date(m.created_at)),
  waktu: m.created_at,
  kode: m.sku_code,
  nama: m.product_name,
  tipe: m.movement_type,
  jenis: TIPE_KE_JENIS[m.movement_type] ?? m.movement_type,
  qty: m.qty_change,
  stokSebelum: m.stock_before,
  stokSetelah: m.stock_after,
  keterangan: m.reason,
  oleh: m.created_by?.full_name ?? '–',
});

/* ---------- Error per field ---------- */

// Nama field backend → nama field form FE, agar pesan error tampil di bawah input yang tepat.
const FIELD_FE = {
  sku_code: 'kode',
  name: 'nama',
  size_label: 'ukuran',
  variant_label: 'bahan',
  selling_price: 'harga',
  piecework_rate: 'tarifBorongan',
  initial_qty: 'stokAwal',
  image: 'foto',
  reason: 'alasan',
};

async function withFieldErrors(promise) {
  try {
    return await promise;
  } catch (err) {
    const first = err.details?.fields?.find((f) => FIELD_FE[f.field]);
    if (first) err.details.field = FIELD_FE[first.field];
    throw err;
  }
}

const productUrl = (id, suffix = '') => `/products/${encodeURIComponent(id)}${suffix}`;

/* ---------- Endpoint ---------- */

export const patungApi = {
  /** GET /products */
  async list() {
    const first = await patungApi.listPage({ limit: 500 });
    const rest = await Promise.all(Array.from({ length: first.totalPages - 1 }, (_, i) =>
      patungApi.listPage({ page: i + 2, limit: 500 }),
    ));
    return [first, ...rest].flatMap(({ rows }) => rows);
  },

  async listPage({ q = '', kategori = '', page = 1, limit = 24 } = {}) {
    const params = { page, limit };
    if (q.trim()) params.search = q.trim();
    if (kategori) params.main_category = kategori;
    const { items, meta } = await http.get('/products', { params, withMeta: true });
    return { rows: items.map(toPatung), total: meta?.total ?? items.length, totalPages: Math.max(1, meta?.total_pages ?? 1) };
  },

  /** GET /products/lookup/:sku_code — isi otomatis dari kode barang. */
  async get(kode) {
    return toPatung(await http.get(`/products/lookup/${encodeURIComponent(kode.trim().toUpperCase())}`));
  },

  /** POST /products — stok awal ikut diverifikasi dalam transaksi yang sama. */
  async create(input) {
    const body = { sku_code: input.kode.trim().toUpperCase(), ...toProductBody(input) };
    if (input.stokAwal !== undefined) body.initial_qty = input.stokAwal;
    return toPatung(await withFieldErrors(http.post('/products', body)));
  },

  /** PATCH /products/:id — kode & jumlah stok tidak bisa diubah dari sini. */
  async update(id, input) {
    return toPatung(await withFieldErrors(http.patch(productUrl(id), toProductBody(input))));
  },

  /** DELETE /products/:id — produk diarsipkan & tercatat di riwayat hapus (siapa, kapan, alasan). */
  async remove(id, alasan) {
    await withFieldErrors(http.delete(productUrl(id), { data: { reason: cleanText(alasan, 500) } }));
  },

  /** GET /products/deleted — riwayat hapus berhalaman: { rows, page, limit, total, totalPages }. */
  async listTerhapus({ q = '', page = 1, limit = 10 } = {}) {
    const params = { page, limit };
    if (q) params.search = cleanText(q, 100);
    const { items, meta } = await http.get('/products/deleted', { params, withMeta: true });
    return {
      rows: items.map((p) => ({
        ...toPatung(p),
        dihapusPada: p.deleted_at,
        dihapusOleh: p.deleted_by?.full_name ?? '–',
        alasanHapus: p.delete_reason ?? '',
      })),
      page: meta?.page ?? page,
      limit: meta?.limit ?? limit,
      total: meta?.total ?? items.length,
      totalPages: Math.max(1, meta?.total_pages ?? 1),
    };
  },

  /** POST /products/:id/restore — kembalikan produk yang dihapus ke daftar stok. */
  async pulihkan(id) {
    return toPatung(await http.post(productUrl(id, '/restore')));
  },

  /** PUT /products/:id/image — file JPG/PNG/WebP maks. 3 MB, diproses ulang di server. */
  async uploadFoto(id, file) {
    const form = new FormData();
    form.append('image', file);
    // Header eksplisit agar Axios tidak mengubah FormData menjadi JSON (default instance = JSON).
    return toPatung(await withFieldErrors(http.put(productUrl(id, '/image'), form, { headers: { 'Content-Type': 'multipart/form-data' } })));
  },

  /** DELETE /products/:id/image */
  async hapusFoto(id) {
    return toPatung(await http.delete(productUrl(id, '/image')));
  },

  async initialize(id, { stokFisik, alasan }) {
    const body = { initial_qty: Number(stokFisik), reason: cleanText(alasan, 500) };
    return toPatung(await withFieldErrors(http.post(productUrl(id, '/initialize-stock'), body)));
  },

  /** POST /products/:id/adjust-stock — stok opname; selisih dihitung server. */
  async adjust(id, { stokFisik, alasan }) {
    const body = { physical_qty: Number(stokFisik), reason: cleanText(alasan, 500) };
    return toPatung(await withFieldErrors(http.post(productUrl(id, '/adjust-stock'), body)));
  },

  /** Kategori barang: bawaan (Patung, Salib) + buatan pengguna. Tiap item { kode, label, buatan, dipakai }. */
  async kategori() {
    const rows = await http.get('/products/categories');
    return rows.map((r) => ({ kode: r.code, label: r.label, buatan: r.custom, dipakai: Boolean(r.used) }));
  },

  tambahKategori(label) {
    return http.post('/products/categories', { label: cleanText(label, 60) });
  },

  hapusKategori(kode) {
    return http.delete(`/products/categories/${encodeURIComponent(kode)}`);
  },
};

export const mutasiApi = {
  /**
   * GET /stock-movements — berhalaman (server-side).
   * Filter: kode, jenis (masuk|keluar|penyesuaian), dari & sampai (YYYY-MM-DD).
   * Hasil: { rows, page, limit, total, totalPages }.
   */
  async list({ kode = '', jenis = '', dari = '', sampai = '', page = 1, limit = 20 } = {}) {
    const params = { page, limit };
    if (kode) params.sku_code = kode;
    if (JENIS_KE_TIPE[jenis]) params.movement_type = JENIS_KE_TIPE[jenis];
    if (dari) params.date_from = dari;
    if (sampai) params.date_to = sampai;
    const { items, meta } = await http.get('/stock-movements', { params, withMeta: true });
    return {
      rows: items.map(toMutasi),
      page: meta?.page ?? page,
      limit: meta?.limit ?? limit,
      total: meta?.total ?? items.length,
      totalPages: Math.max(1, meta?.total_pages ?? 1),
    };
  },
};
