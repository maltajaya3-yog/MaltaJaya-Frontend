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
  // Harga jual & tarif borongan rahasia: Produksi dan QC tidak menerimanya sama sekali.
  'harga.view': [...PENUH, INVENTORY],
  // Tarif borongan menentukan gaji perajin, jadi hanya Owner & Manajer yang boleh mengubahnya.
  'tarif.edit': PENUH,
  'toko.create': [...PENUH, INVENTORY],
  'nota.view': [...PENUH, INVENTORY],
  'nota.create': [...PENUH, INVENTORY],
  'produksi.view': [...PENUH, INVENTORY, PRODUKSI],
  'kebutuhan.create': [...PENUH, INVENTORY],
  // Owner & Manajer hanya mengajukan kebutuhan produksi; batch dicatat Produksi dan di-ACC QC.
  'batch.create': [PRODUKSI],
  'batch.repair': [PRODUKSI],
  'qc.view': [...PENUH, QC],
  'qc.inspect': [QC],
  'keuangan.view': PENUH,
  'keuangan.edit': PENUH,
  'analisis.view': PENUH,
  // Kelola akun login semua role (tambah, ubah, hapus, reset password).
  'akun.manage': PENUH,
});

export function can(role, permission) {
  return Boolean(role && PERMISSIONS[permission]?.includes(role));
}
