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

export const kasApi = {
  months() {
    return http.get('/cash-transactions/months');
  },

  async list(bulan) {
    const data = await http.get('/cash-transactions', { params: { month: bulan } });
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
          kategori: labelKategori(entry.category, jenis),
          uraian: entry.description,
          jumlah: entry.amount,
          otomatis: entry.is_automatic,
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

  remove(id) {
    return http.delete(`/cash-transactions/${encodeURIComponent(id)}`);
  },
};
