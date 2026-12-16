import { http } from '../http';

// Dasbor Owner & Manajer: GET /analytics/summary dan GET /analytics/collection-priority.
export const analisisApi = {
  /** Token berumur pendek untuk dasbor Data Science (Streamlit). Hasil: { token, expiresIn } (detik). */
  async dsToken() {
    const d = await http.post('/analytics/ds-token');
    return { token: d.token, expiresIn: d.expires_in };
  },

  async overview(jumlahBulan = 6) {
    const d = await http.get('/analytics/summary', { params: { months: jumlahBulan } });
    return {
      bulanList: d.months,
      kpi: {
        penjualanBulanIni: d.kpi.sales_this_month,
        penjualanBulanLalu: d.kpi.sales_prev_month,
        notaBulanIni: d.kpi.invoices_this_month,
        totalPiutang: d.kpi.receivable_total,
        tokoBerpiutang: d.kpi.receivable_customers,
        piutangLewat: d.kpi.receivable_overdue,
        tokoLewat: d.kpi.overdue_customers,
        saldoKas: d.kpi.cash_balance,
        kasMasukBulanIni: d.kpi.cash_in_this_month,
        kasKeluarBulanIni: d.kpi.cash_out_this_month,
      },
      operasional: {
        stokHabis: d.operations.out_of_stock_products,
        batchMenungguQc: d.operations.qc_pending_batches,
        kebutuhanAktif: d.operations.open_requirements,
      },
      penjualan: d.sales.map((s) => ({ bulan: s.month, tunai: s.cash, tempo: s.tempo, jumlahNota: s.invoice_count })),
      kas: d.cash.map((k) => ({ bulan: k.month, masuk: k.cash_in, keluar: k.cash_out })),
      topPatung: d.top_products.map((p) => ({
        id: p.product_id,
        kode: p.sku_code,
        nama: [p.name, p.size_label].filter(Boolean).join(' '),
        qty: p.qty,
        omzet: p.revenue,
      })),
      aging: { belum: d.aging.current, d30: d.aging.d1_30, d60: d.aging.d31_60, lebih: d.aging.over_60 },
    };
  },

  /** Toko berpiutang, urut dari yang paling mendesak. Hasil: { rows, total, totalPages }. */
  async prioritas({ page = 1, limit = 5 } = {}) {
    const { items, meta } = await http.get('/analytics/collection-priority', { params: { page, limit }, withMeta: true });
    return {
      rows: items.map((r) => ({
        toko: { id: r.id, kode: r.customer_code, nama: r.name, kota: r.city ?? '' },
        sisa: r.current_balance,
        lewatJatuhTempo: r.overdue_balance,
        notaTerbuka: r.open_invoice_count,
        jatuhTempoTerdekat: r.next_due_date,
        hariTerlambatMaks: r.max_days_overdue,
      })),
      total: meta?.total ?? items.length,
      totalPages: Math.max(1, meta?.total_pages ?? 1),
    };
  },
};
