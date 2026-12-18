import { http } from '../http';

export function toToko(t) {
  return { id: t.id, kode: t.customer_code, nama: t.name, kota: t.city ?? '', telepon: t.phone ?? '', tempoHari: t.default_term_days };
}

function toNota(n) {
  return {
    id: n.id,
    no: n.invoice_number,
    tanggal: n.invoice_date,
    pembeli: n.buyer_name,
    metode: n.payment_type,
    jatuhTempo: n.due_date,
    subtotal: Number(n.subtotal),
    ongkir: Number(n.shipping_cost),
    // Ongkir ditagihkan lewat piutang toko dan tidak dicetak di nota.
    ongkirPiutang: Boolean(n.shipping_on_account),
    tagihanPiutang: Number(n.receivable_amount ?? 0),
    total: Number(n.total_amount),
    status: n.payment_status,
    sisa: n.outstanding == null ? null : Number(n.outstanding),
    jumlahItem: Number(n.quantity),
    catatan: n.notes,
    oleh: n.created_by_name,
    toko: n.customer_id ? { id: n.customer_id, kode: n.customer_code, kota: n.customer_city, telepon: n.customer_phone } : null,
    items: (n.items ?? []).map((i) => ({
      id: i.id, kode: i.sku_snapshot, nama: i.product_name_snapshot, qty: i.qty,
      harga: Number(i.unit_price_snapshot), subtotal: Number(i.line_total),
    })),
    pembayaran: (n.payments ?? []).map((p) => ({
      id: p.id, tanggal: p.entry_date, catatan: p.description, oleh: p.full_name, jumlah: Number(p.credit),
    })),
  };
}

export const tokoApi = {
  async list() {
    // Hanya toko rekanan; pelanggan perorangan/gereja (terdaftar otomatis dari nota berongkir) tidak ikut.
    const getPage = (page) => http.get('/customers', { params: { page, limit: 100, type: 'toko' }, withMeta: true });
    const firstPage = await getPage(1);
    const rest = await Promise.all(Array.from({ length: Math.max(0, (firstPage.meta?.total_pages ?? 1) - 1) }, (_, i) => getPage(i + 2)));
    return [firstPage, ...rest].flatMap(({ items }) => items.map(toToko));
  },

  async create({ kode, nama, kota, telepon }) {
    return toToko(await http.post('/customers', { customer_code: kode.trim(), name: nama.trim(), city: kota.trim(), phone: telepon.trim() || null }));
  },

  async update(id, { kode, nama, kota, telepon }) {
    const body = { customer_code: kode.trim(), name: nama.trim(), city: kota.trim(), phone: telepon.trim() || null };
    return toToko(await http.patch(`/customers/${encodeURIComponent(id)}`, body));
  },
};

export const notaApi = {
  async listPage({ q = '', status = '', page = 1, limit = 25 } = {}) {
    const params = { page, limit };
    if (q.trim()) params.search = q.trim();
    if (status) params.payment_status = status;
    const { items, meta } = await http.get('/invoices', { params, withMeta: true });
    return { rows: items.map(toNota), total: meta?.total ?? items.length, totalPages: Math.max(1, meta?.total_pages ?? 1) };
  },

  async list(filters = {}) {
    const first = await notaApi.listPage({ ...filters, limit: 100 });
    const rest = await Promise.all(Array.from({ length: first.totalPages - 1 }, (_, i) =>
      notaApi.listPage({ ...filters, page: i + 2, limit: 100 }),
    ));
    return [first, ...rest].flatMap(({ rows }) => rows);
  },

  async get(id) {
    return toNota(await http.get('/invoices/' + encodeURIComponent(id)));
  },

  async create(input, requestId) {
    const body = {
      request_id: requestId,
      invoice_date: input.tanggal,
      payment_type: input.metode,
      notes: input.catatan.trim() || null,
      status: 'confirmed',
      items: input.items.map((item) => ({ product_id: item.productId, qty: item.qty })),
    };
    if (input.tokoId) body.customer_id = input.tokoId;
    else body.buyer_name = input.pelanggan.trim();
    if (input.metode === 'tempo') body.term_days = input.tempoHari;
    return toNota(await http.post('/invoices', body));
  },

  // Catat/ubah ongkir setelah barang dikirim; masuk piutang pembeli.
  async catatOngkir(id, ongkir, jenisUmum) {
    const body = { shipping_cost: ongkir };
    if (jenisUmum) body.buyer_type = jenisUmum;
    return toNota(await http.put(`/invoices/${encodeURIComponent(id)}/shipping`, body));
  },
};
