import { useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw, Sparkles } from "lucide-react";
import { useToast } from "../context/ToastContext";
import { useResource } from "../hooks/useResource";
import { paginate } from "../hooks/usePaged";
import { api } from "../services/api";
import { rupiah, waktu } from "../lib/format";
import {
  AsyncContent,
  Button,
  Card,
  EmptyState,
  Notice,
  PageHeader,
  Pagination,
  Select,
  TableWrap,
  Tabs,
} from "../components/ui";
import { DasborDataScience } from "../features/dasbor/DasborDataScience";
import { RisikoBadge } from "../components/StatusBadge";
import {
  GrafikKas,
  GrafikPenjualan,
  KpiOwner,
  PatungTerlaris,
  UmurPiutang,
} from "../features/dasbor/RingkasanOwner";
import { PrioritasPenagihan } from "../features/dasbor/PrioritasPenagihan";

function Dasbor({ data }) {
  return (
    <div className="space-y-4">
      <KpiOwner kpi={data.kpi} />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <GrafikPenjualan data={data.penjualan} />
        <GrafikKas data={data.kas} />
        <UmurPiutang aging={data.aging} />
        <PatungTerlaris items={data.topPatung} />
      </div>
    </div>
  );
}

const RISK_LIMIT = 10;

function RisikoAI() {
  const toast = useToast();
  const resource = useResource(
    () => Promise.all([api.ai.runs(), api.ai.summaries()]),
    [],
  );
  const [selectedRun, setSelectedRun] = useState(null);
  const [busy, setBusy] = useState(null); // 'score' | 'summary'
  const [riskPage, setRiskPage] = useState(1);

  async function hitung() {
    setBusy("score");
    try {
      const run = await toast.promise(api.ai.score(), {
        loading: "Menghitung skor risiko…",
        success: (r) => `Skor risiko ${r.hasil.length} toko selesai dihitung.`,
      });
      setSelectedRun(run.id);
      setRiskPage(1);
      resource.reload();
    } catch {
      // ditampilkan oleh toast
    } finally {
      setBusy(null);
    }
  }

  async function ringkas(runId) {
    setBusy("summary");
    try {
      await toast.promise(api.ai.summarize(runId), {
        loading: "Menyusun ringkasan…",
        success: "Ringkasan dibuat dan disimpan ke riwayat.",
      });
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
        <Button
          size="sm"
          onClick={hitung}
          loading={busy === "score"}
          disabled={busy !== null}
        >
          <RefreshCw className="size-3.5" aria-hidden="true" /> Hitung skor
          terbaru
        </Button>
      }
      bodyClassName="space-y-4 p-4"
    >
      <Notice tone="info">
        Skor dihitung model klasifikasi tim AI (dilayani FastAPI) dari 8 angka
        buku piutang tiap toko: termin, saldo, tagihan & pembayaran 6 bulan,
        rasio pelunasan, rata-rata hari pelunasan, nota terbuka, dan jarak sejak
        pembayaran terakhir. Nama toko tidak dikirim ke layanan AI. Skor
        bersifat pendukung keputusan dan tidak menggantikan catatan piutang.
      </Notice>
      <AsyncContent resource={resource}>
        {([runs, summaries]) => {
          if (runs.length === 0) {
            return (
              <EmptyState
                title="Belum ada hasil skor"
                description='Klik "Hitung skor terbaru" untuk menilai risiko setiap toko.'
              />
            );
          }
          const run = runs.find((r) => r.id === selectedRun) ?? runs[0];
          const summary = summaries.find((s) => s.runId === run.id);
          const risk = paginate(run.hasil, riskPage, RISK_LIMIT);
          return (
            <div className="space-y-4">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <label className="text-sm">
                  <span className="mb-1 block font-medium text-slate-700">
                    Riwayat perhitungan
                  </span>
                  <Select
                    value={run.id}
                    onChange={(e) => {
                      setSelectedRun(e.target.value);
                      setRiskPage(1);
                    }}
                    className="w-full sm:w-80"
                  >
                    {runs.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.no} · {waktu(r.waktu)} · {r.oleh}
                      </option>
                    ))}
                  </Select>
                </label>
                <p className="text-xs text-slate-500">
                  Model: <span className="font-mono">{run.model}</span> ·{" "}
                  {run.hasil.length} toko
                </p>
              </div>

              <div className="overflow-hidden rounded-lg border border-slate-200">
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
                      {risk.rows.map((h) => (
                        <tr
                          key={h.tokoId}
                          className="transition-colors hover:bg-slate-50/80"
                        >
                          <td>
                            <Link
                              to={`/piutang/${h.tokoId}`}
                              className="font-medium text-brand-700 hover:underline"
                            >
                              {h.toko}
                            </Link>
                            <p className="text-xs text-slate-500">{h.kota}</p>
                          </td>
                          <td>
                            <div className="flex items-center gap-2">
                              <span className="w-9 text-right font-medium tabular-nums">
                                {h.skor.toFixed(2)}
                              </span>
                              <RisikoBadge status={h.label} />
                            </div>
                            {h.faktor?.length > 0 && (
                              <ul className="mt-1 max-w-xs list-disc space-y-0.5 pl-4 text-xs text-slate-500">
                                {h.faktor.map((f) => (
                                  <li key={f}>{f}</li>
                                ))}
                              </ul>
                            )}
                          </td>
                          <td className="num">
                            {h.fitur.rataTelat > 0
                              ? `${h.fitur.rataTelat} hari`
                              : "tepat waktu"}
                          </td>
                          <td className="num">
                            {h.fitur.umurTertua
                              ? `${h.fitur.umurTertua} hari`
                              : "–"}
                          </td>
                          <td className="num">{h.fitur.notaTerbuka}</td>
                          <td className="num">{rupiah(h.fitur.sisa)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
                {risk.total > RISK_LIMIT && (
                  <div className="border-t border-slate-100 px-5 py-3">
                    <Pagination
                      page={risk.page}
                      totalPages={risk.totalPages}
                      total={risk.total}
                      limit={RISK_LIMIT}
                      onPageChange={setRiskPage}
                    />
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4">
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                    <Sparkles
                      className="size-4 text-brand-600"
                      aria-hidden="true"
                    />{" "}
                    Ringkasan untuk Owner & Manajer
                  </h3>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => ringkas(run.id)}
                    loading={busy === "summary"}
                    disabled={busy !== null}
                  >
                    {summary ? "Buat ulang ringkasan" : "Buat ringkasan"}
                  </Button>
                </div>
                {summary ? (
                  <>
                    <div className="space-y-2 text-sm leading-relaxed text-slate-700">
                      {summary.teks.split("\n\n").map((p, i) => (
                        <p key={i}>{p}</p>
                      ))}
                    </div>
                    <p className="mt-3 text-xs text-slate-500">
                      {waktu(summary.waktu)} · {summary.oleh} · sumber:{" "}
                      {summary.cadangan
                        ? "narasi templat dari angka agregat (layanan AI belum menyediakan model generatif untuk ringkasan)."
                        : summary.sumber}
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-slate-500">
                    Belum ada ringkasan untuk perhitungan ini.
                  </p>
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
  const [tab, setTab] = useState("ringkasan");
  const resource = useResource(() => api.analisis.overview(rentang), [rentang]);

  return (
    <>
      <PageHeader
        title="Dasbor & risiko piutang"
        description="Ringkasan penjualan, piutang, dan kas untuk membantu menentukan toko mana yang perlu ditagih lebih dulu."
        actions={
          tab === "ringkasan" && (
            <label className="flex items-center gap-2 text-sm text-slate-600">
              Rentang
              <Select
                value={rentang}
                onChange={(e) => setRentang(Number(e.target.value))}
                className="h-9 w-36 py-1"
              >
                <option value={3}>3 bulan</option>
                <option value={6}>6 bulan</option>
                <option value={12}>12 bulan</option>
              </Select>
            </label>
          )
        }
      />
      <Tabs
        label="Bagian dasbor"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "ringkasan", label: "Ringkasan & risiko AI" },
          { value: "data", label: "Analisis data" },
        ]}
      />
      {tab === "ringkasan" ? (
        <div className="space-y-6">
          <AsyncContent resource={resource}>
            {(data) => <Dasbor data={data} />}
          </AsyncContent>
          <PrioritasPenagihan initialLimit={10} />
          <RisikoAI />
        </div>
      ) : (
        <DasborDataScience />
      )}
    </>
  );
}
