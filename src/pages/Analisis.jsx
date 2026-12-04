import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Sparkles } from 'lucide-react';
import { useToast } from '../context/ToastContext';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { monthLabel } from '../lib/date';
import { persen, rupiah, waktu } from '../lib/format';
import { AsyncContent, Button, Card, EmptyState, Notice, PageHeader, Select, StatCard, TableWrap } from '../components/ui';
import { BarChart, HBarList } from '../components/charts';
import { RisikoBadge } from '../components/StatusBadge';

const compact = new Intl.NumberFormat('id-ID', { notation: 'compact', maximumFractionDigits: 1 });
const rp = (v, short) => (short ? compact.format(v) : rupiah(v));

function Dasbor({ data }) {
  const { kpi } = data;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Penjualan bulan ini" value={rupiah(kpi.penjualanBulanIni)} />
        <StatCard label="Total piutang" value={rupiah(kpi.totalPiutang)} />
        <StatCard
          label="Lewat jatuh tempo"
          value={rupiah(kpi.piutangLewat)}
          note={kpi.totalPiutang ? `${persen(kpi.piutangLewat / kpi.totalPiutang)} dari piutang · ${kpi.tokoLewat} toko` : undefined}
          tone={kpi.piutangLewat ? 'danger' : 'default'}
        />
        <StatCard label="Saldo kas" value={rupiah(kpi.saldoKas)} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Penjualan per bulan" bodyClassName="p-4">
          <BarChart
            title="Penjualan per bulan, tunai dan tempo"
            stacked
            format={rp}
            series={[
              { key: 'tunai', label: 'Tunai' },
              { key: 'tempo', label: 'Tempo' },
            ]}
            data={data.penjualan.map((p) => ({ label: monthLabel(p.bulan, 'short'), tunai: p.tunai, tempo: p.tempo }))}
          />
        </Card>
        <Card title="Arus kas per bulan" bodyClassName="p-4">
          <BarChart
            title="Pemasukan dan pengeluaran kas per bulan"
            format={rp}
            series={[
              { key: 'masuk', label: 'Pemasukan' },
              { key: 'keluar', label: 'Pengeluaran' },
            ]}
            data={data.kas.map((k) => ({ label: monthLabel(k.bulan, 'short'), masuk: k.masuk, keluar: k.keluar }))}
          />
        </Card>
        <Card title="Umur piutang" bodyClassName="p-4">
          <HBarList
            format={rupiah}
            items={[
              { label: 'Belum jatuh tempo', value: data.aging.belum },
              { label: 'Terlambat 1–30 hari', value: data.aging.d30 },
              { label: 'Terlambat 31–60 hari', value: data.aging.d60 },
              { label: 'Terlambat > 60 hari', value: data.aging.lebih },
            ]}
          />
        </Card>
        <Card title="Patung paling banyak terjual" bodyClassName="p-4">
          {data.topPatung.length === 0 ? (
            <p className="text-sm text-slate-500">Belum ada penjualan pada rentang ini.</p>
          ) : (
            <HBarList format={(v) => `${v} pcs`} items={data.topPatung.map((p) => ({ label: `${p.kode} · ${p.nama}`, value: p.qty }))} />
          )}
        </Card>
      </div>

      <Card title="Prioritas penagihan" actions={<span className="text-xs text-slate-500">Diurutkan dari piutang lewat jatuh tempo terbesar</span>}>
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>Toko</th>
                <th className="num">Lewat jatuh tempo</th>
                <th className="num">Sisa piutang</th>
                <th className="num">Terlambat maks.</th>
              </tr>
            </thead>
            <tbody>
              {data.topPiutang.map((r) => (
                <tr key={r.toko.id}>
                  <td>
                    <Link to={`/piutang/${r.toko.id}`} className="font-medium text-brand-700 hover:underline">
                      {r.toko.nama}
                    </Link>
                  </td>
                  <td className={`num ${r.lewatJatuhTempo ? 'font-medium text-red-700' : 'text-slate-400'}`}>{r.lewatJatuhTempo ? rupiah(r.lewatJatuhTempo) : '–'}</td>
                  <td className="num">{rupiah(r.sisa)}</td>
                  <td className="num">{r.hariTerlambatMaks ? `${r.hariTerlambatMaks} hari` : '–'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      </Card>
    </div>
  );
}

function RisikoAI() {
  const toast = useToast();
  const resource = useResource(() => Promise.all([api.ai.runs(), api.ai.summaries()]), []);
  const [selectedRun, setSelectedRun] = useState(null);
  const [busy, setBusy] = useState(null); // 'score' | 'summary'

  async function hitung() {
    setBusy('score');
    try {
      const run = await toast.promise(api.ai.score(), { loading: 'Menghitung skor risiko…', success: (r) => `Skor risiko ${r.hasil.length} toko selesai dihitung.` });
      setSelectedRun(run.id);
      resource.reload();
    } catch {
      // ditampilkan oleh toast
    } finally {
      setBusy(null);
    }
  }

  async function ringkas(runId) {
    setBusy('summary');
    try {
      await toast.promise(api.ai.summarize(runId), { loading: 'Menyusun ringkasan…', success: 'Ringkasan dibuat dan disimpan ke riwayat.' });
      resource.reload();
    } catch {
      // ditampilkan oleh toast
    } finally {
      setBusy(null);
    }
  }

  return (
    <Card
      title="Skor risiko keterlambatan piutang"
      actions={
        <Button size="sm" onClick={hitung} loading={busy === 'score'} disabled={busy !== null}>
          <RefreshCw className="size-3.5" aria-hidden="true" /> Hitung skor terbaru
        </Button>
      }
      bodyClassName="space-y-4 p-4"
    >
      <Notice tone="warning">
        Prototype: skor saat ini dihasilkan aturan simulasi. Nantinya diganti model klasifikasi buatan tim (Regresi Logistik vs Random Forest) yang dilayani FastAPI. Skor
        bersifat pendukung keputusan dan tidak menggantikan catatan piutang.
      </Notice>
      <AsyncContent resource={resource}>
        {([runs, summaries]) => {
          if (runs.length === 0) {
            return <EmptyState title="Belum ada hasil skor" description='Klik "Hitung skor terbaru" untuk menilai risiko setiap toko.' />;
          }
          const run = runs.find((r) => r.id === selectedRun) ?? runs[0];
          const summary = summaries.find((s) => s.runId === run.id);
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <label className="text-sm">
                  <span className="mb-1 block font-medium text-slate-700">Riwayat perhitungan</span>
                  <Select value={run.id} onChange={(e) => setSelectedRun(e.target.value)} className="w-full sm:w-80">
                    {runs.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.no} · {waktu(r.waktu)} · {r.oleh}
                      </option>
                    ))}
                  </Select>
                </label>
                <p className="text-xs text-slate-500">
                  Model: <span className="font-mono">{run.model}</span>
                </p>
              </div>

              <TableWrap>
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Toko</th>
                      <th>Skor</th>
                      <th className="num">Rata-rata telat</th>
                      <th className="num">Umur tertua lewat tempo</th>
                      <th className="num">Nota terbuka</th>
                      <th className="num">Sisa piutang</th>
                    </tr>
                  </thead>
                  <tbody>
                    {run.hasil.map((h) => (
                      <tr key={h.tokoId}>
                        <td>
                          <Link to={`/piutang/${h.tokoId}`} className="font-medium text-brand-700 hover:underline">
                            {h.toko}
                          </Link>
                          <p className="text-xs text-slate-500">{h.kota}</p>
                        </td>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="w-9 text-right font-medium tabular-nums">{h.skor.toFixed(2)}</span>
                            <RisikoBadge status={h.label} />
                          </div>
                        </td>
                        <td className="num">{h.fitur.rataTelat > 0 ? `${h.fitur.rataTelat} hari` : 'tepat waktu'}</td>
                        <td className="num">{h.fitur.umurTertua ? `${h.fitur.umurTertua} hari` : '–'}</td>
                        <td className="num">{h.fitur.notaTerbuka}</td>
                        <td className="num">{rupiah(h.fitur.sisa)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>

              <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                    <Sparkles className="size-4 text-brand-600" aria-hidden="true" /> Ringkasan untuk Owner & Manajer
                  </h3>
                  <Button size="sm" variant="secondary" onClick={() => ringkas(run.id)} loading={busy === 'summary'} disabled={busy !== null}>
                    {summary ? 'Buat ulang ringkasan' : 'Buat ringkasan'}
                  </Button>
                </div>
                {summary ? (
                  <>
                    <div className="space-y-2 text-sm leading-relaxed text-slate-700">
                      {summary.teks.split('\n\n').map((p, i) => (
                        <p key={i}>{p}</p>
                      ))}
                    </div>
                    <p className="mt-3 text-xs text-slate-500">
                      {waktu(summary.waktu)} · {summary.oleh} · sumber: narasi templat (cadangan). Versi final memakai API model generatif lewat backend, hanya dengan data
                      agregat tanpa nama toko.
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-slate-500">Belum ada ringkasan untuk perhitungan ini.</p>
                )}
              </div>
            </div>
          );
        }}
      </AsyncContent>
    </Card>
  );
}

export default function Analisis() {
  const [rentang, setRentang] = useState(6);
  const resource = useResource(() => api.analisis.overview(rentang), [rentang]);

  return (
    <>
      <PageHeader
        title="Dasbor & risiko piutang"
        description="Ringkasan penjualan, piutang, dan kas untuk membantu menentukan toko mana yang perlu ditagih lebih dulu."
        actions={
          <label className="flex items-center gap-2 text-sm text-slate-600">
            Rentang
            <Select value={rentang} onChange={(e) => setRentang(Number(e.target.value))} className="h-9 w-36 py-1">
              <option value={3}>3 bulan</option>
              <option value={6}>6 bulan</option>
            </Select>
          </label>
        }
      />
      <div className="space-y-6">
        <AsyncContent resource={resource}>{(data) => <Dasbor data={data} />}</AsyncContent>
        <RisikoAI />
      </div>
    </>
  );
}
