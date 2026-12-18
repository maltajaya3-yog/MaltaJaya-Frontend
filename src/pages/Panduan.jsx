import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABEL, ROLES } from '../config/roles';
import { Card, PageHeader, Tabs } from '../components/ui';

const PANDUAN = {
  [ROLES.INVENTORY]: [
    {
      judul: 'Membuat nota penjualan',
      langkah: [
        'Buka menu Nota Penjualan, lalu klik "Buat nota".',
        'Pilih toko rekanan, atau isi nama pelanggan untuk pembeli perorangan/gereja.',
        'Ketik kode patung (mis. P-001). Nama, ukuran, harga, dan stok tersedia akan muncul sendiri.',
        'Isi jumlah. Jika jumlah melebihi stok, baris akan ditandai merah.',
        'Pilih Tunai atau Tempo, lalu klik "Simpan nota". Stok langsung berkurang.',
        'Di halaman nota, klik "Cetak A4" untuk dicetak dan diserahkan ke bagian packing.',
        'Setelah barang dikirim dan ongkir diketahui, klik "Catat ongkir" di samping nota pada daftar Nota. Ongkir tidak dicetak di nota dan langsung masuk piutang pembeli.',
      ],
    },
    {
      judul: 'Jika stok tidak cukup',
      langkah: [
        'Baris yang melebihi stok ditandai merah dan nota belum bisa disimpan.',
        'Klik "Ajukan kekurangan ke Produksi" agar jumlah yang kurang dicatat sebagai kebutuhan produksi.',
        'Klik "Sesuaikan jumlah ke stok" untuk mengirim jumlah yang tersedia dulu, lalu simpan nota.',
        'Kebutuhan produksi juga bisa diajukan manual dari menu Produksi, tab "Kebutuhan produksi". Kebutuhan yang belum dikerjakan masih bisa dibatalkan.',
        'Untuk restock langsung ke perajin, klik "Kerjakan" pada kebutuhan atau "Catat batch" di tab Batch, lalu isi patung dan jumlahnya.',
      ],
    },
    {
      judul: 'Stok opname (penyesuaian)',
      langkah: [
        'Jika hitungan fisik di gudang berbeda dengan sistem, buka Patung & Stok lalu klik "Sesuaikan" pada patung tersebut.',
        'Isi jumlah fisik dan alasannya. Selisihnya tercatat di riwayat mutasi sehingga bisa ditelusuri.',
      ],
    },
  ],
  [ROLES.PRODUKSI]: [
    {
      judul: 'Mencatat hasil produksi',
      langkah: [
        'Buka menu Produksi. Tab "Kebutuhan produksi" berisi patung yang perlu dibuat.',
        'Klik "Kerjakan" pada kebutuhan, atau "Catat batch" di tab Batch untuk produksi biasa.',
        'Isi patung dan jumlahnya, lalu kirim ke QC. Perajin tidak perlu dipilih; QC yang mencatatnya per proses.',
      ],
    },
    {
      judul: 'Patung yang perlu perbaikan',
      langkah: [
        'Unit yang dikembalikan QC tampil di tab "Perbaikan", lengkap dengan prosesnya (Cetak, Prodo, Cat, Rias, Plastik) dan catatan QC.',
        'Setelah diperbaiki, klik "Selesai diperbaiki" agar unit kembali ke antrean QC di proses yang sama.',
      ],
    },
  ],
  [ROLES.QC]: [
    {
      judul: 'Memeriksa patung',
      langkah: [
        'Buka menu Quality Control. Setiap batch diperiksa di 5 proses berurutan: Cetak, Prodo, Cat, Rias, lalu Plastik. Jumlah yang bisa diperiksa di suatu proses tidak lebih dari yang lolos di proses sebelumnya (mis. Cetak lolos 50 → Prodo maks 50; Prodo lolos 40 → Cat maks 40).',
        'Klik "Periksa". Untuk Cetak, Prodo, dan Cat pilih perajinnya (bisa lebih dari satu, klik "Tambah perajin") lalu isi lolos dan perbaikan masing-masing. Rias dan Plastik cukup diisi totalnya.',
        'Kekurangan tiap proses = jumlah batch − yang sudah lolos. Unit perbaikan dikirim ke Produksi dan tidak mengurangi kekurangan sampai diperiksa ulang dan lolos.',
        'Lolos Cetak, Prodo, dan Cat dihitung untuk gaji borongan perajinnya. Stok barang jadi baru bertambah untuk unit yang sudah lolos kelima proses.',
        'Batch tetap di antrean sampai kelima proses lolos semua, lalu pindah ke Riwayat QC dan detailnya bisa dibuka.',
      ],
    },
  ],
  [ROLES.OWNER_MANAGER]: [
    {
      judul: 'Produksi',
      langkah: [
        'Di menu Produksi, Owner & Manajer bisa mengajukan kebutuhan sekaligus mengerjakannya seperti bagian Produksi.',
        'Klik "Kerjakan" pada kebutuhan atau "Catat batch" di tab Batch, lalu isi patung dan jumlahnya.',
        'QC memeriksa 5 proses (Cetak, Prodo, Cat, Rias, Plastik) dan mencatat perajin per proses. Unit perbaikan muncul di tab Perbaikan.',
      ],
    },
    {
      judul: 'Piutang toko',
      langkah: [
        'Menu Transaksi & Piutang menampilkan sisa piutang setiap toko, yang lewat jatuh tempo ditandai merah.',
        'Klik nama toko untuk melihat buku piutang (tanggal, uraian, debit, kredit, saldo) seperti file Excel sebelumnya.',
        'Klik "Catat pembayaran" saat toko membayar. Saldo kas ikut bertambah otomatis.',
      ],
    },
    {
      judul: 'Payroll 2 mingguan',
      langkah: [
        'Daftarkan perajin borongan dan karyawan harian (beserta tarif harian) di menu Payroll, tab "Karyawan".',
        'Pilih periode di menu Payroll. Gaji borongan dihitung dari jumlah patung lolos QC × tarif per patung.',
        'Gaji tetap dihitung dari jumlah hari kerja × gaji harian. Isi hari kerja tiap karyawan sebelum membayar.',
        'Klik "Bayar" setelah periode berakhir. Pengeluaran tercatat otomatis di kas.',
      ],
    },
    {
      judul: 'Kas bulanan dan analisis',
      langkah: [
        'Menu Kas menampilkan saldo awal, pemasukan, pengeluaran, dan saldo akhir per bulan.',
        'Pengeluaran di luar sistem (paket COD, operasional luar kantor, bahan baku) dicatat dengan "Tambah transaksi".',
        'Menu Dasbor & Risiko AI menampilkan grafik dan skor risiko keterlambatan piutang per toko. Skor ini bersifat pendukung keputusan, bukan pengganti catatan.',
      ],
    },
  ],
};
const TABS = [ROLES.INVENTORY, ROLES.PRODUKSI, ROLES.QC, ROLES.OWNER_MANAGER].map((r) => ({
  value: r,
  label: ROLE_LABEL[r],
}));

export default function Panduan() {
  const { role } = useAuth();
  const [tab, setTab] = useState(role);

  return (
    <>
      <PageHeader title="Panduan penggunaan" description="Langkah singkat untuk setiap bagian. Panduan peran Anda dibuka otomatis." />
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Panduan per peran" />
      <div className="grid gap-4 lg:grid-cols-2">
        {PANDUAN[tab].map((s) => (
          <Card key={s.judul} title={s.judul} bodyClassName="px-4 py-3">
            <ol className="list-decimal space-y-1.5 pl-5 text-sm text-slate-700 marker:text-slate-400">
              {s.langkah.map((l) => (
                <li key={l}>{l}</li>
              ))}
            </ol>
          </Card>
        ))}
      </div>
    </>
  );
}
