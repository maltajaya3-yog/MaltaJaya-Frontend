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
      ],
    },
    {
      judul: 'Jika stok tidak cukup',
      langkah: [
        'Saat menyimpan, sistem menawarkan: kirim jumlah yang tersedia dulu, sisanya dicatat sebagai kebutuhan produksi.',
        'Kebutuhan produksi akan muncul di menu Produksi untuk dikerjakan bagian Produksi.',
        'Anda juga bisa mengajukan kebutuhan produksi manual dari menu Produksi.',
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
        'Buka menu Produksi. Tab "Kebutuhan" berisi patung yang perlu dibuat.',
        'Klik "Mulai produksi" pada kebutuhan, atau "Catat batch" untuk produksi biasa.',
        'Pilih perajin dan jumlah patung yang dibuat. Batch masuk ke antrean QC.',
      ],
    },
    {
      judul: 'Patung yang perlu perbaikan',
      langkah: [
        'Patung yang belum lolos QC tampil dengan status "Perlu perbaikan" di tab Batch.',
        'Setelah diperbaiki, klik "Selesai diperbaiki" agar patung kembali ke antrean QC.',
      ],
    },
  ],
  [ROLES.QC]: [
    {
      judul: 'Memeriksa patung',
      langkah: [
        'Buka menu Quality Control. Antrean berisi batch yang menunggu pemeriksaan.',
        'Klik "Periksa", lalu isi jumlah yang lolos dan yang perlu perbaikan.',
        'Patung yang lolos langsung menambah stok barang jadi dan dihitung untuk gaji borongan perajin.',
        'Patung yang perlu perbaikan dikembalikan ke bagian Produksi dan tidak menambah stok.',
      ],
    },
  ],
  [ROLES.MANAJER]: [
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
        'Pilih periode di menu Payroll. Gaji borongan dihitung dari jumlah patung lolos QC × tarif per patung.',
        'Gaji tetap dihitung dari jumlah hari kerja × gaji harian. Isi hari kerja tiap karyawan sebelum membayar.',
        'Klik "Bayar" setelah periode berakhir. Pengeluaran tercatat otomatis di kas.',
      ],
    },
    {
      judul: 'Kas bulanan dan analisis',
      langkah: [
        'Menu Kas Bulanan menampilkan saldo awal, pemasukan, pengeluaran, dan saldo akhir per bulan.',
        'Pengeluaran di luar sistem (paket COD, operasional luar kantor, bahan baku) dicatat dengan "Tambah transaksi".',
        'Menu Dasbor & Risiko AI menampilkan grafik dan skor risiko keterlambatan piutang per toko. Skor ini bersifat pendukung keputusan, bukan pengganti catatan.',
      ],
    },
  ],
};
PANDUAN[ROLES.OWNER] = PANDUAN[ROLES.MANAJER];

const TABS = [ROLES.INVENTORY, ROLES.PRODUKSI, ROLES.QC, ROLES.MANAJER].map((r) => ({
  value: r,
  label: r === ROLES.MANAJER ? 'Owner & Manajer' : ROLE_LABEL[r],
}));

export default function Panduan() {
  const { role } = useAuth();
  const [tab, setTab] = useState(role === ROLES.OWNER ? ROLES.MANAJER : role);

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
