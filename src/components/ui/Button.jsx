import { Link } from 'react-router-dom';
import { cx } from '../../lib/cx';
import { Spinner } from './Spinner';

// Warna aksi mengikuti palet situs yang diredam (merah bata, hijau lumut, oker), bukan merah/hijau terang bawaan:
// - primary  : aksi utama biasa (simpan, tambah). Tetap hitam-tinta supaya warna status punya arti.
// - danger   : menghapus, membatalkan, keluar, membuang isian. Aksi yang merugikan bila salah klik.
// - success  : mencatat hal yang menambah/menyelesaikan (pembayaran masuk, simpan nota, QC lolos).
// - warning  : boleh lanjut tapi menimpa sesuatu (hitung ulang draf). Teks gelap di atas oker agar kontras.
// - dangerGhost: tombol ikon hapus di tabel; diam abu-abu, baru memerah saat disorot.
// Seluruh pasangan warna teks/latar di atas lolos kontras WCAG AA (>= 4.5:1).
const VARIANTS = {
  primary: 'bg-ink text-alabaster hover:bg-night-2 focus-visible:outline-ink',
  secondary: 'border border-ink/20 bg-[#fffdf9] text-ink hover:border-ink/50 hover:bg-paper focus-visible:outline-ink',
  danger: 'bg-red-600 text-alabaster hover:bg-red-700 focus-visible:outline-red-600',
  success: 'bg-emerald-600 text-alabaster hover:bg-emerald-700 focus-visible:outline-emerald-600',
  warning: 'bg-amber-400 text-ink hover:bg-amber-300 focus-visible:outline-amber-600',
  ghost: 'text-slate-700 hover:bg-ink/[0.05] hover:text-ink focus-visible:outline-ink',
  dangerGhost: 'text-slate-500 hover:bg-red-50 hover:text-red-700 focus-visible:outline-red-600',
};

const SIZES = {
  sm: 'h-8 px-3 text-xs',
  md: 'h-10 px-4 text-sm',
};

export function buttonClass({ variant = 'primary', size = 'md', className } = {}) {
  return cx(
    'btn-press inline-flex shrink-0 items-center justify-center gap-1.5 rounded-ctl font-semibold whitespace-nowrap',
    'focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60',
    VARIANTS[variant],
    SIZES[size],
    className,
  );
}

export function Button({ variant, size, loading = false, disabled, className, type = 'button', children, ...rest }) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={buttonClass({ variant, size, className })}
      {...rest}
    >
      {loading && <Spinner className="size-4" />}
      {children}
    </button>
  );
}

export function ButtonLink({ variant, size, className, children, ...rest }) {
  return (
    <Link className={buttonClass({ variant, size, className })} {...rest}>
      {children}
    </Link>
  );
}
