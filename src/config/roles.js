export const ROLES = Object.freeze({
  OWNER_MANAGER: 'owner_manager',
  INVENTORY: 'inventory',
  PRODUKSI: 'produksi',
  QC: 'qc',
});

export const ROLE_LABEL = Object.freeze({
  owner_manager: 'Owner & Manajer',
  inventory: 'Inventory',
  produksi: 'Produksi',
  qc: 'Quality Control',
});

const { OWNER_MANAGER, INVENTORY, PRODUKSI, QC } = ROLES;
const PENUH = [OWNER_MANAGER];

// Owner dan Manajer digabung jadi satu peran `owner_manager` dengan akses penuh
// (sesuai hasil interview dan skema `users.role` di backend).
// Daftar ini dipakai FE untuk menampilkan menu; backend wajib menegakkan aturan yang sama.
export const PERMISSIONS = Object.freeze({
  'stok.view': [...PENUH, INVENTORY, PRODUKSI],
  'stok.edit': [...PENUH, INVENTORY],
  'mutasi.view': [...PENUH, INVENTORY],
  // Tarif borongan & nilai stok rahasia: Produksi dan QC tidak menerimanya sama sekali.
  'harga.view': [...PENUH, INVENTORY],
  // Harga jual boleh dilihat Produksi di halaman Stok (hanya lihat); QC tetap tidak.
  'hargaJual.view': [...PENUH, INVENTORY, PRODUKSI],
  // Tarif borongan menentukan gaji perajin, jadi hanya Owner & Manajer yang boleh mengubahnya.
  'tarif.edit': PENUH,
  'toko.create': [...PENUH, INVENTORY],
  'nota.view': [...PENUH, INVENTORY],
  'nota.create': [...PENUH, INVENTORY],
  'produksi.view': [...PENUH, INVENTORY, PRODUKSI],
  'kebutuhan.create': [...PENUH, INVENTORY],
  // Batch dicatat Produksi; Owner & Manajer juga boleh (permintaan PIC). ACC tetap oleh QC.
  'batch.create': [...PENUH, INVENTORY, PRODUKSI],
  'batch.repair': [...PENUH, PRODUKSI],
  'qc.view': [...PENUH, QC],
  'qc.inspect': [...PENUH, QC],
  'keuangan.view': PENUH,
  // Halaman Arsip: pulihkan, hapus permanen, dan atur masa simpan arsip.
  'arsip.manage': PENUH,
  // Batalkan (arsipkan) batch yang belum diperiksa QC.
  'batch.archive': [...PENUH, PRODUKSI],
  'keuangan.edit': PENUH,
  'analisis.view': PENUH,
  // Kelola akun login semua role (tambah, ubah, hapus, reset password).
  'akun.manage': PENUH,
});

export function can(role, permission) {
  return Boolean(role && PERMISSIONS[permission]?.includes(role));
}
