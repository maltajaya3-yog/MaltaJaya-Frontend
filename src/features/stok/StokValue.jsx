import { angka } from '../../lib/format';
import { cx } from '../../lib/cx';

/** Jumlah stok, atau label "Belum ada saldo awal" bila stok awal belum diverifikasi. */
export function StokValue({ patung, suffix = '' }) {
  if (patung.saldoAwalTerverifikasi === false) {
    return <span className="text-xs font-medium text-amber-700">Belum ada saldo awal</span>;
  }
  return (
    <span className={cx('font-semibold tabular-nums', patung.stok === 0 ? 'text-red-700' : 'text-slate-900')}>
      {angka(patung.stok)}
      {suffix}
    </span>
  );
}
