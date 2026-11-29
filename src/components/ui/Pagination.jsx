import { ChevronLeft, ChevronRight } from 'lucide-react';
import { angka } from '../../lib/format';
import { cx } from '../../lib/cx';

/** Nomor halaman yang ditampilkan: selalu halaman pertama & terakhir, plus sekitar halaman aktif. */
function pageItems(page, totalPages) {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const items = [1];
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  if (start > 2) items.push('…');
  for (let p = start; p <= end; p++) items.push(p);
  if (end < totalPages - 1) items.push('…');
  items.push(totalPages);
  return items;
}

const BTN = 'flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40';

/**
 * Navigasi halaman untuk data berhalaman dari server.
 * Props: page, totalPages, total, limit, onPageChange(p), onLimitChange(n) (opsional), limitOptions.
 */
export function Pagination({ page, totalPages, total, limit, onPageChange, onLimitChange, limitOptions = [10, 20, 50], disabled = false }) {
  const from = total === 0 ? 0 : (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const go = (p) => !disabled && p >= 1 && p <= totalPages && p !== page && onPageChange(p);

  return (
    <nav aria-label="Navigasi halaman" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-center gap-3 text-sm text-slate-500">
        <span>
          Menampilkan <strong className="font-semibold text-slate-800 tabular-nums">{angka(from)}–{angka(to)}</strong> dari{' '}
          <strong className="font-semibold text-slate-800 tabular-nums">{angka(total)}</strong>
        </span>
        {onLimitChange && (
          <label className="flex items-center gap-1.5">
            <span className="sr-only sm:not-sr-only">Baris:</span>
            <select
              value={limit}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              disabled={disabled}
              className="h-8 rounded-lg border border-slate-200 bg-white px-2 text-sm text-slate-700 focus:border-brand-500 focus:ring-2 focus:ring-brand-500/20 focus:outline-none"
            >
              {limitOptions.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}
      </div>

      <div className="flex items-center gap-1">
        <button type="button" onClick={() => go(page - 1)} disabled={disabled || page <= 1} className={cx(BTN, 'text-slate-600 hover:bg-slate-100')} aria-label="Halaman sebelumnya">
          <ChevronLeft className="size-4" />
        </button>
        {pageItems(page, totalPages).map((p, i) =>
          p === '…' ? (
            <span key={`gap-${i}`} className="px-1 text-sm text-slate-400" aria-hidden="true">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              onClick={() => go(p)}
              disabled={disabled}
              aria-current={p === page ? 'page' : undefined}
              aria-label={`Halaman ${p}`}
              className={cx(BTN, 'tabular-nums', p === page ? 'bg-brand-700 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100')}
            >
              {p}
            </button>
          ),
        )}
        <button type="button" onClick={() => go(page + 1)} disabled={disabled || page >= totalPages} className={cx(BTN, 'text-slate-600 hover:bg-slate-100')} aria-label="Halaman berikutnya">
          <ChevronRight className="size-4" />
        </button>
      </div>
    </nav>
  );
}
