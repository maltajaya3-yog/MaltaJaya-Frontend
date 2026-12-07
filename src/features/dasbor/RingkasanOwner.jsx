import { Link } from 'react-router-dom';
import { ClipboardCheck, Hammer, HandCoins, Landmark, PackageX, Store, TrendingUp, TriangleAlert } from 'lucide-react';
import { monthLabel } from '../../lib/date';
import { angka, persen, rupiah } from '../../lib/format';
import { cx } from '../../lib/cx';
import { BarChart, HBarList } from '../../components/charts';
import { Card, StatCard } from '../../components/ui';

const compact = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });
export const rpChart = (v, short) => (short ? compact.format(v) : rupiah(v));

function trendPenjualan(now, prev) {
  if (prev == null) return undefined;
  if (prev === 0) return now > 0 ? { value: 'baru', up: true } : undefined;
  const change = (now - prev) / prev;
  return { value: `${change >= 0 ? '+' : '−'}${persen(Math.abs(change))}`, up: change > 0 ? true : change < 0 ? false : null };
}

/** Empat KPI utama Owner & Manajer. */
export function KpiOwner({ kpi }) {
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      <StatCard
        label="Penjualan bulan ini"
        value={rupiah(kpi.penjualanBulanIni)}
        icon={TrendingUp}
        trend={trendPenjualan(kpi.penjualanBulanIni, kpi.penjualanBulanLalu)}
        note={`${angka(kpi.notaBulanIni)} nota${kpi.penjualanBulanLalu != null ? ' · vs bulan lalu' : ''}`}
        to="/nota"
      />
      <StatCard
        label="Total piutang toko"
        value={rupiah(kpi.totalPiutang)}
        icon={Store}
        note={`${angka(kpi.tokoBerpiutang)} toko masih berutang`}
        to="/piutang"
      />
      <StatCard
        label="Lewat jatuh tempo"
        value={rupiah(kpi.piutangLewat)}
        icon={TriangleAlert}
        tone={kpi.piutangLewat > 0 ? 'danger' : 'success'}
        note={
          kpi.piutangLewat > 0
            ? `${angka(kpi.tokoLewat)} toko${kpi.totalPiutang ? ` · ${persen(kpi.piutangLewat / kpi.totalPiutang)} dari piutang` : ''}`
            : 'Tidak ada tunggakan'
        }
        to="/piutang"
      />
      <StatCard
        label="Saldo kas saat ini"
        value={rupiah(kpi.saldoKas)}
        icon={Landmark}
        tone={kpi.saldoKas < 0 ? 'danger' : 'default'}
        note={`Bulan ini +${compact.format(kpi.kasMasukBulanIni)} / −${compact.format(kpi.kasKeluarBulanIni)}`}
        to="/kas"
      />
    </div>
  );
}

/** Strip status operasional: stok habis, antrean QC, kebutuhan produksi. */
export function OperasionalStrip({ data }) {
  const items = [
    { to: '/stok', icon: PackageX, label: 'Produk stok habis', value: data.stokHabis, alert: data.stokHabis > 0 },
    { to: '/qc', icon: ClipboardCheck, label: 'Batch menunggu QC', value: data.batchMenungguQc, alert: data.batchMenungguQc > 0 },
    { to: '/produksi', icon: Hammer, label: 'Kebutuhan produksi aktif', value: data.kebutuhanAktif, alert: data.kebutuhanAktif > 0 },
  ];
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {items.map(({ to, icon: Icon, label, value, alert }) => (
        <Link key={to} to={to} className="card group flex items-center gap-3 px-4 py-3 transition-colors hover:border-brand-300">
          <span className={cx('flex size-9 shrink-0 items-center justify-center rounded-lg', alert ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-500')} aria-hidden="true">
            <Icon className="size-4" />
          </span>
          <span className="min-w-0 flex-1 text-sm text-slate-600">{label}</span>
          <span className={cx('text-lg font-bold tabular-nums', alert ? 'text-amber-700' : 'text-slate-400')}>{angka(value)}</span>
        </Link>
      ))}
    </div>
  );
}

export function GrafikPenjualan({ data, className }) {
  const total = data.reduce((s, p) => s + p.tunai + p.tempo, 0);
  return (
    <Card
      title="Penjualan per bulan"
      className={className}
      actions={<span className="text-xs text-slate-500">Total {data.length} bulan: <strong className="font-semibold text-slate-800 tabular-nums">{rupiah(total)}</strong></span>}
      bodyClassName="p-5"
    >
      <BarChart
        title="Penjualan per bulan, tunai dan tempo"
        stacked
        format={rpChart}
        height={200}
        series={[
          { key: 'tunai', label: 'Tunai' },
          { key: 'tempo', label: 'Tempo' },
        ]}
        data={data.map((p) => ({ label: monthLabel(p.bulan, 'short'), tunai: p.tunai, tempo: p.tempo }))}
      />
    </Card>
  );
}

export function GrafikKas({ data, className }) {
  return (
    <Card title="Arus kas per bulan" className={className} bodyClassName="p-5">
      <BarChart
        title="Pemasukan dan pengeluaran kas per bulan"
        format={rpChart}
        height={200}
        series={[
          { key: 'masuk', label: 'Pemasukan' },
          { key: 'keluar', label: 'Pengeluaran' },
        ]}
        data={data.map((k) => ({ label: monthLabel(k.bulan, 'short'), masuk: k.masuk, keluar: k.keluar }))}
      />
    </Card>
  );
}

export function UmurPiutang({ aging, className }) {
  const total = aging.belum + aging.d30 + aging.d60 + aging.lebih;
  return (
    <Card title="Umur piutang" className={className} bodyClassName="p-5">
      {total === 0 ? (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <HandCoins className="size-6 text-emerald-500" aria-hidden="true" />
          <p className="text-sm text-slate-500">Tidak ada nota tempo yang belum lunas.</p>
        </div>
      ) : (
        <HBarList
          format={rupiah}
          items={[
            { label: 'Belum jatuh tempo', value: aging.belum },
            { label: 'Terlambat 1–30 hari', value: aging.d30 },
            { label: 'Terlambat 31–60 hari', value: aging.d60 },
            { label: 'Terlambat > 60 hari', value: aging.lebih },
          ]}
        />
      )}
    </Card>
  );
}

export function PatungTerlaris({ items, className }) {
  return (
    <Card title="Patung paling banyak terjual" className={className} bodyClassName="p-5">
      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">Belum ada penjualan pada rentang ini.</p>
      ) : (
        <ol className="space-y-3">
          {items.map((p, i) => {
            const max = items[0].qty || 1;
            return (
              <li key={p.id ?? p.kode} className="flex items-center gap-3">
                <span className={cx('flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold', i === 0 ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-600')}>
                  {i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate text-slate-800" title={p.nama}>
                      <span className="font-mono text-xs text-slate-500">{p.kode}</span> {p.nama}
                    </span>
                    <span className="shrink-0 font-medium tabular-nums text-slate-900">{angka(p.qty)} pcs</span>
                  </div>
                  <div className="mt-1 flex items-center gap-2">
                    <div className="h-1.5 flex-1 rounded-full bg-slate-100">
                      <div className="h-1.5 rounded-full bg-brand-600" style={{ width: `${Math.max(3, (p.qty / max) * 100)}%` }} />
                    </div>
                    <span className="w-20 shrink-0 text-right text-[11px] text-slate-500 tabular-nums">{rpChart(p.omzet, true)}</span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}
