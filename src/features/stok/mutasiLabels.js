// Label & warna per jenis mutasi stok (dipakai tabel riwayat mutasi).

import { ArrowDownLeft, ArrowUpRight, ClipboardCheck, PackagePlus, RotateCcw, SlidersHorizontal } from 'lucide-react';

export const TIPE_MUTASI = {
  initial_stock: { label: 'Stok awal', icon: PackagePlus, cls: 'bg-sky-50 text-sky-700 ring-sky-200' },
  qc_in: { label: 'Lolos QC', icon: ClipboardCheck, cls: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  invoice_out: { label: 'Nota keluar', icon: ArrowUpRight, cls: 'bg-slate-100 text-slate-700 ring-slate-200' },
  invoice_void_in: { label: 'Nota dibatalkan', icon: RotateCcw, cls: 'bg-violet-50 text-violet-700 ring-violet-200' },
  adjustment_in: { label: 'Koreksi tambah', icon: ArrowDownLeft, cls: 'bg-amber-50 text-amber-800 ring-amber-200' },
  adjustment_out: { label: 'Koreksi kurang', icon: SlidersHorizontal, cls: 'bg-amber-50 text-amber-800 ring-amber-200' },
};

export const FILTER_JENIS = [
  { value: '', label: 'Semua' },
  { value: 'masuk', label: 'Masuk' },
  { value: 'keluar', label: 'Keluar' },
  { value: 'penyesuaian', label: 'Penyesuaian' },
];
