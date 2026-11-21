export const ROLES = Object.freeze({
  OWNER: 'owner',
  MANAJER: 'manajer',
  INVENTORY: 'inventory',
  PRODUKSI: 'produksi',
  QC: 'qc',
});

export const ROLE_LABEL = Object.freeze({
  owner: 'Owner',
  manajer: 'Manajer',
  inventory: 'Inventory',
  produksi: 'Produksi',
  qc: 'Quality Control',
});

const { OWNER, MANAJER, INVENTORY, PRODUKSI, QC } = ROLES;
const PENUH = [OWNER, MANAJER];

// Owner dan Manajer punya akses penuh yang setara (sesuai hasil interview).
// Daftar ini dipakai FE untuk menampilkan menu; backend wajib menegakkan aturan yang sama.
export const PERMISSIONS = Object.freeze({
  'stok.view': [...PENUH, INVENTORY, PRODUKSI],
  'stok.edit': [...PENUH, INVENTORY],
  'toko.create': [...PENUH, INVENTORY],
  'nota.view': [...PENUH, INVENTORY],
  'nota.create': [...PENUH, INVENTORY],
  'produksi.view': [...PENUH, INVENTORY, PRODUKSI],
  'kebutuhan.create': [...PENUH, INVENTORY],
  'batch.create': [...PENUH, PRODUKSI],
  'batch.repair': [...PENUH, PRODUKSI],
  'qc.view': [...PENUH, QC],
  'qc.inspect': [...PENUH, QC],
  'keuangan.view': PENUH,
  'keuangan.edit': PENUH,
  'analisis.view': PENUH,
});

export function can(role, permission) {
  return Boolean(role && PERMISSIONS[permission]?.includes(role));
}
