import {
  Archive,
  BookOpen,
  ChartColumn,
  ClipboardCheck,
  Hammer,
  House,
  Landmark,
  Package,
  ReceiptText,
  Store,
  UserCog,
  Wallet,
} from 'lucide-react';

export const NAV_GROUPS = [
  {
    label: null,
    items: [
      { to: '/beranda', label: 'Beranda', short: 'Beranda', icon: House, perm: null, end: true },
      { to: '/akun', label: 'Kelola Akun', short: 'Akun', icon: UserCog, perm: 'akun.manage' },
    ],
  },
  {
    label: 'Operasional',
    items: [
      { to: '/stok', label: 'Patung & Stok', short: 'Stok', icon: Package, perm: 'stok.view' },
      { to: '/nota', label: 'Nota Penjualan', short: 'Nota', icon: ReceiptText, perm: 'nota.view' },
      { to: '/produksi', label: 'Produksi', short: 'Produksi', icon: Hammer, perm: 'produksi.view' },
      { to: '/qc', label: 'Quality Control', short: 'QC', icon: ClipboardCheck, perm: 'qc.view' },
    ],
  },
  {
    label: 'Keuangan',
    items: [
      { to: '/piutang', label: 'Transaksi & Piutang', short: 'Piutang', icon: Store, perm: 'keuangan.view' },
      { to: '/payroll', label: 'Payroll', short: 'Payroll', icon: Wallet, perm: 'keuangan.view' },
      { to: '/kas', label: 'Kas', short: 'Kas', icon: Landmark, perm: 'keuangan.view' },
    ],
  },
  {
    label: 'Analisis',
    items: [{ to: '/analisis', label: 'Dasbor & Risiko AI', short: 'Analisis', icon: ChartColumn, perm: 'analisis.view' }],
  },
  {
    label: 'Bantuan',
    items: [
      { to: '/arsip', label: 'Arsip', short: 'Arsip', icon: Archive, perm: 'arsip.manage' },
      { to: '/panduan', label: 'Panduan', short: 'Panduan', icon: BookOpen, perm: null },
    ],
  },
];

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

/** Item menu yang memuat path ini (dipakai untuk breadcrumb). */
export function findNavItem(pathname) {
  return ALL_ITEMS.find((i) => pathname === i.to || pathname.startsWith(`${i.to}/`)) ?? null;
}
