import { http } from '../http';
import { toToko } from './nota';

export const piutangApi = {
  async summary() {
    const getPage = (page) => http.get('/receivables', { params: { page, limit: 100 }, withMeta: true });
    const first = await getPage(1);
    const rest = await Promise.all(Array.from({ length: Math.max(0, (first.meta?.total_pages ?? 1) - 1) },
      (_, i) => getPage(i + 2)));
    return [first, ...rest].flatMap(({ items }) => items.map((row) => ({
      toko: toToko(row.customer),
      sisa: row.current_balance,
      lewatJatuhTempo: row.overdue_balance,
      notaTerbuka: row.open_invoice_count,
      jatuhTempoTerdekat: row.next_due_date,
      hariTerlambatMaks: row.max_days_overdue,
    })));
  },

  async ledger(tokoId) {
    const { customer, summary, entries, open_invoices } = await http.get(`/customers/${encodeURIComponent(tokoId)}/receivables`);
    return {
      toko: toToko(customer),
      sisa: summary.current_balance,
      lewatJatuhTempo: summary.overdue_balance,
      totalDebit: summary.total_debit,
      totalKredit: summary.total_credit,
      buku: entries.map((row) => ({
        id: row.id,
        tanggal: row.entry_date,
        uraian: row.description,
        jatuhTempo: row.due_date,
        debit: row.debit,
        kredit: row.credit,
        saldo: row.running_balance,
      })),
      notaTerbuka: open_invoices.map((row) => ({
        id: row.id,
        no: row.invoice_number,
        tanggal: row.invoice_date,
        jatuhTempo: row.due_date,
        // Tagihan di piutang: seluruh nota (tempo) atau hanya ongkirnya (nota tunai).
        total: Number(row.receivable_amount ?? row.total_amount),
        hanyaOngkir: row.payment_type === 'tunai',
        sisa: row.outstanding,
        status: row.payment_status,
      })),
    };
  },

  bayar({ notaId, requestId, jumlah, tanggal, metode, catatan }) {
    return http.post('/receivables/payments', {
      invoice_id: notaId,
      request_id: requestId,
      amount: jumlah,
      entry_date: tanggal,
      payment_method: metode,
      description: catatan.trim() || null,
    });
  },
};
