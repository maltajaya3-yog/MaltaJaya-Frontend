import { CalendarRange } from 'lucide-react';
import { monthKey, shiftMonth, todayISO } from '../../lib/date';
import { tanggal } from '../../lib/format';
import { cx } from '../../lib/cx';
import { Input } from './Field';

export const PERIODE_LABEL = {
  bulan: 'Bulan ini',
  bulanLalu: 'Bulan lalu',
  '3bulan': '3 bulan',
  semua: 'Semua',
  rentang: 'Pilih tanggal',
};

function lastDayOf(month) {
  const [y, m] = month.split('-').map(Number);
  return `${month}-${String(new Date(Date.UTC(y, m, 0)).getUTCDate()).padStart(2, '0')}`;
}

/** Rentang { dari, sampai } (YYYY-MM-DD, kosong = tanpa batas) untuk tiap pilihan periode. */
export function rangeOfPeriode(periode, custom) {
  const today = todayISO();
  const now = monthKey(today);
  if (periode === 'bulan') return { dari: `${now}-01`, sampai: today };
  if (periode === 'bulanLalu') {
    const prev = shiftMonth(now, -1);
    return { dari: `${prev}-01`, sampai: lastDayOf(prev) };
  }
  if (periode === '3bulan') return { dari: `${shiftMonth(now, -2)}-01`, sampai: today };
  if (periode === 'rentang') return custom;
  return { dari: '', sampai: '' };
}

export function labelRentang({ dari, sampai }) {
  if (!dari && !sampai) return 'Semua tanggal';
  if (!dari) return `s/d ${tanggal(sampai)}`;
  return `${tanggal(dari)} – ${tanggal(sampai || todayISO())}`;
}

export function isRangeInvalid(periode, range) {
  return periode === 'rentang' && Boolean(range.dari && range.sampai && range.dari > range.sampai);
}

/**
 * Pilihan periode (segmen) + input tanggal dari–sampai untuk "Pilih tanggal".
 * Props: value, onChange(periode), custom {dari,sampai}, onCustomChange(next), options.
 */
export function PeriodFilter({ value, onChange, custom, onCustomChange, options = ['bulan', '3bulan', 'semua', 'rentang'] }) {
  const today = todayISO();
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div role="radiogroup" aria-label="Periode" className="inline-flex max-w-full overflow-x-auto rounded-ctl border border-slate-200 bg-slate-100/70 p-0.5">
        {options.map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={value === p}
            onClick={() => onChange(p)}
            className={cx(
              'btn-press rounded-[12px] px-3 py-1.5 text-xs font-medium whitespace-nowrap',
              value === p ? 'bg-[#fffdf9] text-ink shadow-[0_1px_2px_rgb(15_34_39/0.08)] ring-1 ring-line' : 'text-slate-600 hover:text-ink',
            )}
          >
            {p === 'rentang' && <CalendarRange className="mr-1 inline size-3.5 align-[-2px]" aria-hidden="true" />}
            {PERIODE_LABEL[p]}
          </button>
        ))}
      </div>
      {value === 'rentang' && (
        <div className="flex items-center gap-1.5">
          <Input type="date" aria-label="Dari tanggal" value={custom.dari} max={custom.sampai || today} onChange={(e) => onCustomChange({ ...custom, dari: e.target.value })} className="h-8 w-36 py-1 text-xs" />
          <span className="text-xs text-slate-400">s/d</span>
          <Input type="date" aria-label="Sampai tanggal" value={custom.sampai} min={custom.dari || undefined} max={today} onChange={(e) => onCustomChange({ ...custom, sampai: e.target.value })} className="h-8 w-36 py-1 text-xs" />
        </div>
      )}
    </div>
  );
}
