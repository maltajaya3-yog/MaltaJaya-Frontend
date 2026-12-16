import { useState } from 'react';
import { cx } from '../lib/cx';

// Palet 2 seri, sudah divalidasi (lightness, chroma, CVD ΔE ≥ 8, kontras ≥ 3:1 pada latar putih).
export const SERIES_COLORS = ['#163038', '#c49a3f'];

function niceMax(v) {
  if (v <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(v));
  const f = v / exp;
  const step = f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10;
  return step * exp;
}

export function Legend({ series }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
      {series.map((s, i) => (
        <li key={s.key} className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-sm" style={{ backgroundColor: SERIES_COLORS[i] }} aria-hidden="true" />
          {s.label}
        </li>
      ))}
    </ul>
  );
}

/**
 * Grafik batang vertikal (bertumpuk atau berdampingan) dengan tooltip saat hover/fokus.
 * data: [{ label, [seriesKey]: number }]
 */
export function BarChart({ data, series, stacked = false, format, height = 180, title }) {
  const [active, setActive] = useState(null);
  const totals = data.map((d) => (stacked ? series.reduce((s, x) => s + d[x.key], 0) : Math.max(...series.map((x) => d[x.key]))));
  const max = niceMax(Math.max(...totals, 0));
  const ticks = [0, 0.5, 1].map((t) => t * max);
  const topIndex = (d) => series.reduce((top, s, si) => (d[s.key] > 0 ? si : top), -1);

  return (
    <figure>
      <figcaption className="sr-only">{title}</figcaption>
      <div className="mb-3">
        <Legend series={series} />
      </div>
      <div className="flex gap-2 pt-3">
        <div className="relative w-10 shrink-0 text-right text-[11px] text-slate-400 sm:w-14" style={{ height }} aria-hidden="true">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ bottom: `${(t / max) * 100}%` }}>
              {format(t, true)}
            </span>
          ))}
        </div>
        <div className="relative min-w-0 flex-1">
          <div className="absolute inset-x-0 top-0" style={{ height }} aria-hidden="true">
            {ticks.map((t) => (
              <div key={t} className="absolute inset-x-0 border-t border-slate-100" style={{ bottom: `${(t / max) * 100}%` }} />
            ))}
          </div>
          <div className="relative flex items-end gap-2 sm:gap-4" style={{ height }}>
            {data.map((d, i) => (
              <div
                key={d.label}
                className="relative flex h-full flex-1 items-end justify-center gap-0.5 outline-none"
                tabIndex={0}
                role="img"
                aria-label={`${d.label}: ${series.map((s) => `${s.label} ${format(d[s.key])}`).join(', ')}`}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
              >
                {stacked ? (
                  <div className="flex w-full max-w-10 flex-col-reverse gap-[2px]" style={{ height: `${(totals[i] / max) * 100}%` }}>
                    {series.map((s, si) =>
                      d[s.key] > 0 ? (
                        <div
                          key={s.key}
                          className={cx(si === topIndex(d) && 'rounded-t', 'transition-opacity', active !== null && active !== i && 'opacity-50')}
                          style={{ flexGrow: d[s.key], backgroundColor: SERIES_COLORS[si] }}
                        />
                      ) : null,
                    )}
                  </div>
                ) : (
                  series.map((s, si) => (
                    <div
                      key={s.key}
                      className={cx('w-full max-w-5 rounded-t transition-opacity', active !== null && active !== i && 'opacity-50')}
                      style={{ height: `${(d[s.key] / max) * 100}%`, backgroundColor: SERIES_COLORS[si] }}
                    />
                  ))
                )}
                {active === i && (
                  <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 w-max -translate-x-1/2 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs shadow-md">
                    <p className="mb-1 font-medium text-slate-900">{d.label}</p>
                    {series.map((s, si) => (
                      <p key={s.key} className="flex items-center gap-1.5 text-slate-600">
                        <span className="size-2 rounded-sm" style={{ backgroundColor: SERIES_COLORS[si] }} />
                        {s.label}: <span className="font-medium tabular-nums text-slate-900">{format(d[s.key])}</span>
                      </p>
                    ))}
                    {stacked && <p className="mt-1 border-t border-slate-100 pt-1 text-slate-600">Total: <span className="font-medium tabular-nums text-slate-900">{format(totals[i])}</span></p>}
                  </div>
                )}
              </div>
            ))}
          </div>
          <div className="mt-1.5 flex gap-2 sm:gap-4" aria-hidden="true">
            {/* Label boleh turun ke baris kedua ("Agu" / "2026") agar tidak terpotong di HP.
                Bila batangnya banyak, di layar sempit hanya label selang-seling (bulan terbaru selalu tampil). */}
            {data.map((d, i) => {
              const [first, ...rest] = String(d.label).split(' ');
              return (
                <span
                  key={d.label}
                  className={cx(
                    'flex min-w-0 flex-1 flex-col items-center text-[11px] leading-tight whitespace-nowrap text-slate-500',
                    data.length > 6 && (data.length - 1 - i) % 2 === 1 && 'invisible sm:visible',
                    // Label terakhir di layar sempit dirapatkan ke kanan agar tidak terpotong tepi kartu.
                    data.length > 6 && i === data.length - 1 && 'max-sm:items-end',
                  )}
                >
                  <span>{first}</span>
                  {rest.length > 0 && <span className="text-slate-400">{rest.join(' ')}</span>}
                </span>
              );
            })}
          </div>
        </div>
      </div>
    </figure>
  );
}

/** Daftar batang horizontal satu seri, nilai ditulis langsung di samping label. */
export function HBarList({ items, format, color = SERIES_COLORS[0] }) {
  const max = Math.max(...items.map((i) => i.value), 0) || 1;
  return (
    <ul className="space-y-3">
      {items.map((it) => (
        <li key={it.label} title={`${it.label}: ${format(it.value)}`}>
          <div className="flex justify-between gap-3 text-sm">
            <span className="truncate text-slate-700">{it.label}</span>
            <span className="shrink-0 font-medium tabular-nums text-slate-900">{format(it.value)}</span>
          </div>
          <div className="mt-1 h-2 rounded-full bg-slate-100">
            <div className="h-2 rounded-full" style={{ width: `${it.value ? Math.max(1.5, (it.value / max) * 100) : 0}%`, backgroundColor: color }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
