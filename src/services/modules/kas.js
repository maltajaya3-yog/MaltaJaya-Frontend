import { cleanText } from '../../lib/validate';
import { http } from '../http';

const categoryLabels = {
  penjualan_tunai: 'Penjualan tunai',
  pelunasan_piutang: 'Pembayaran piutang',
  tambah_modal: 'Tambah modal',
  gaji_payroll: 'Gaji payroll',
  kasbon_karyawan: 'Kasbon karyawan',
  cicilan_kasbon: 'Cicilan kasbon',
  operasional: 'Operasional',
  paket_cod: 'Paket COD',
};

export function labelKategori(kategori, jenis) {
  if (kategori === 'lainnya') return jenis === 'masuk' ? 'Pemasukan lain' : 'Pengeluaran lain';
  return categoryLabels[kategori] ?? kategori;
}

/** Tautan ke modul asal transaksi otomatis (untuk koreksi di sana). */
function sumberOf(entry) {
  if (!entry.is_automatic) return null;
  if (entry.source_invoice_id) {
    return { to: `/nota/${entry.source_invoice_id}`, label: 'Lihat nota', hint: entry.reference_type === 'receivable' ? 'Dicatat dari pembayaran piutang' : 'Dicatat dari nota penjualan tunai' };
  }
  if (entry.reference_type === 'payroll' || entry.category === 'gaji_payroll') return { to: '/payroll', label: 'Lihat payroll', hint: 'Dicatat dari pembayaran payroll' };
  return { to: null, label: 'Otomatis', hint: 'Dicatat otomatis oleh sistem' };
}

export const kasApi = {
  months() {
    return http.get('/cash-transactions/months');
  },

  /** Laporan kas untuk rentang tanggal; `dari`/`sampai` kosong = tanpa batas. */
  async list({ dari = '', sampai = '' } = {}) {
    const params = {};
    if (dari) params.from = dari;
    if (sampai) params.to = sampai;
    const data = await http.get('/cash-transactions', { params });
    return {
      saldoAwal: data.opening_balance,
      masuk: data.total_in,
      keluar: data.total_out,
      saldoAkhir: data.closing_balance,
      rows: data.transactions.map((entry) => {
        const jenis = entry.direction === 'in' ? 'masuk' : 'keluar';
        return {
          id: entry.id,
          tanggal: entry.transaction_date,
          jenis,
          kodeKategori: entry.category,
          kategori: labelKategori(entry.category, jenis),
          uraian: entry.description,
          jumlah: entry.amount,
          otomatis: entry.is_automatic,
          sumber: sumberOf(entry),
          saldo: entry.running_balance,
        };
      }),
    };
  },

  create({ requestId, tanggal, jenis, kategori, uraian, jumlah }) {
    return http.post('/cash-transactions', {
      request_id: requestId,
      transaction_date: tanggal,
      direction: jenis === 'masuk' ? 'in' : 'out',
      category: kategori,
      description: cleanText(uraian, 120),
      amount: jumlah,
    });
  },

  update(id, { tanggal, jenis, kategori, uraian, jumlah }) {
    return http.put(`/cash-transactions/${encodeURIComponent(id)}`, {
      transaction_date: tanggal,
      direction: jenis === 'masuk' ? 'in' : 'out',
      category: kategori,
      description: cleanText(uraian, 120),
      amount: jumlah,
    });
  },

  remove(id) {
    return http.delete(`/cash-transactions/${encodeURIComponent(id)}`);
  },
};
