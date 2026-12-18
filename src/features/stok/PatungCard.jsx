import { Link } from 'react-router-dom';
import { History, Pencil, SlidersHorizontal, Trash2 } from 'lucide-react';
import { angka, rupiah } from '../../lib/format';
import { cx } from '../../lib/cx';
import { PatungFoto } from './PatungFoto';
import { StokValue } from './StokValue';

const ICON_BTN = 'flex size-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900';

/** Kartu satu patung. `perm` = { canEdit, showPrice, showRate, showMutasi }, `on` = { edit, adjust, remove }. */
export function PatungCard({ patung: p, perm, on }) {
  const habis = p.saldoAwalTerverifikasi && p.stok === 0;
  return (
    <li className="card flex flex-col p-2.5">
      <div className="relative">
        <PatungFoto patung={p} className="h-40 rounded-lg" />
        <span className={cx('absolute top-2 left-2 rounded-md px-2 py-0.5 text-[11px] font-semibold text-white', habis ? 'bg-slate-500' : 'bg-emerald-600')}>
          {habis ? 'Habis' : 'Tersedia'}
        </span>
        {p.bahan && <span className="absolute top-2 right-2 rounded-md bg-white/85 px-2 py-0.5 text-[11px] font-medium text-slate-600">{p.bahan}</span>}
      </div>

      <div className="px-1.5 pt-3">
        <p className="font-mono text-[11px] text-slate-500">{p.kode}</p>
        <h3 className="mt-0.5 truncate text-sm font-semibold text-slate-900" title={`${p.nama} ${p.ukuran}`}>
          {p.nama} <span className="font-normal text-slate-500">{p.ukuran}</span>
        </h3>
      </div>

      <dl className="mx-1.5 mt-3 divide-y divide-slate-100 rounded-lg border border-slate-200/80 text-xs">
        <div className="flex items-center justify-between px-3 py-2">
          <dt className="text-slate-500">Stok</dt>
          <dd>
            <StokValue patung={p} suffix=" unit" />
          </dd>
        </div>
        {perm.showPrice && (
          <div className="flex items-center justify-between px-3 py-2">
            <dt className="text-slate-500">Harga jual</dt>
            <dd className="font-medium tabular-nums text-slate-900">{p.harga == null ? 'Harga belum terverifikasi' : rupiah(p.harga)}</dd>
          </div>
        )}
        {perm.showRate && (
          <div className="flex items-center justify-between px-3 py-2">
            <dt className="text-slate-500">Nilai stok</dt>
            <dd className="font-semibold tabular-nums text-slate-900">{p.harga == null || !p.saldoAwalTerverifikasi ? '–' : rupiah(p.stok * p.harga)}</dd>
          </div>
        )}
      </dl>

      {(perm.showMutasi || perm.canEdit) && (
        <div className="mx-1.5 mt-3 mb-1 flex gap-1.5">
          {perm.showMutasi && (
            <Link
              to={`?tab=mutasi&kode=${encodeURIComponent(p.kode)}`}
              className="flex h-8 flex-1 items-center justify-center gap-1.5 rounded-lg bg-slate-100 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200"
            >
              <History className="size-3.5" aria-hidden="true" /> Riwayat
            </Link>
          )}
          {perm.canEdit && (
            <>
              <button type="button" onClick={() => on.adjust(p)} className={ICON_BTN} aria-label={`${p.saldoAwalTerverifikasi ? 'Sesuaikan stok' : 'Verifikasi saldo awal'} ${p.kode}`} title={p.saldoAwalTerverifikasi ? `Sesuaikan stok (saat ini ${angka(p.stok)})` : 'Verifikasi saldo awal'}>
                <SlidersHorizontal className="size-3.5" />
              </button>
              <button type="button" onClick={() => on.edit(p)} className={ICON_BTN} aria-label={`Ubah ${p.kode}`} title="Ubah data & foto">
                <Pencil className="size-3.5" />
              </button>
              <button type="button" onClick={() => on.remove(p)} className={cx(ICON_BTN, 'hover:bg-red-50 hover:text-red-600')} aria-label={`Hapus ${p.kode}`} title="Hapus">
                <Trash2 className="size-3.5" />
              </button>
            </>
          )}
        </div>
      )}
    </li>
  );
}
