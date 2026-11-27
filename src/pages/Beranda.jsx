import { Link } from 'react-router-dom';
import { ChevronRight, ClipboardCheck, Hammer, ReceiptText, Store, ChartColumn } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { ROLE_LABEL } from '../config/roles';
import { angka, rupiah, tanggal, tanggalPanjang } from '../lib/format';
import { todayISO } from '../lib/date';
import { AsyncContent, Badge, Card, PageHeader, StatCard, TableWrap } from '../components/ui';

const QUICK_ACTIONS = [
  { perm: 'nota.create', to: '/nota/baru', icon: ReceiptText, title: 'Buat nota penjualan', desc: 'Input kode patung, stok terpotong otomatis' },
  { perm: 'batch.create', to: '/produksi', icon: Hammer, title: 'Catat hasil produksi', desc: 'Kirim batch ke antrean QC' },
  { perm: 'qc.inspect', to: '/qc', icon: ClipboardCheck, title: 'Periksa antrean QC', desc: 'Lolos QC langsung menambah stok' },
  { perm: 'keuangan.edit', to: '/piutang', icon: Store, title: 'Catat pembayaran piutang', desc: 'Per toko, format debit/kredit' },
  { perm: 'analisis.view', to: '/analisis', icon: ChartColumn, title: 'Dasbor & risiko piutang', desc: 'Indikator, skor risiko, ringkasan' },
];

async function loadBeranda(can) {
  const today = todayISO();
  const tasks = {
    patung: can('stok.view') ? api.patung.list() : null,
    mutasi: can('mutasi.view') ? api.mutasi.list({ limit: 6 }).then((r) => r.rows) : null,
    nota: can('nota.view') ? api.nota.list() : null,
    kebutuhan: can('produksi.view') ? api.produksi.kebutuhan() : null,
    batches: can('produksi.view') ? api.produksi.batches() : null,
    antrean: can('qc.view') ? api.qc.antrean() : null,
    overview: can('analisis.view') ? api.analisis.overview(6) : null,
  };
  const entries = await Promise.all(Object.entries(tasks).map(async ([k, p]) => [k, p ? await p : null]));
  const r = Object.fromEntries(entries);
  const notaHariIni = r.nota?.filter((n) => n.tanggal === today) ?? [];
  return { ...r, notaHariIni };
}

export default function Beranda() {
  const { user, can } = useAuth();
  const resource = useResource(() => loadBeranda(can), [user.role]);
  const actions = QUICK_ACTIONS.filter((a) => can(a.perm));

  return (
    <>
      <PageHeader title={`Selamat datang, ${user.nama}`} description={`${ROLE_LABEL[user.role]} · ${tanggalPanjang(todayISO())}`} />

      <AsyncContent resource={resource}>
        {(d) => (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              {d.overview && (
                <>
                  <StatCard label="Penjualan bulan ini" value={rupiah(d.overview.kpi.penjualanBulanIni)} />
                  <StatCard label="Total piutang toko" value={rupiah(d.overview.kpi.totalPiutang)} />
                  <StatCard
                    label="Piutang lewat jatuh tempo"
                    value={rupiah(d.overview.kpi.piutangLewat)}
                    note={`${d.overview.kpi.tokoLewat} toko`}
                    tone={d.overview.kpi.piutangLewat > 0 ? 'danger' : 'default'}
                  />
                  <StatCard label="Saldo kas saat ini" value={rupiah(d.overview.kpi.saldoKas)} />
                </>
              )}
              {d.patung && !d.overview && (
                <>
                  <StatCard label="Total stok barang jadi" value={`${angka(d.patung.reduce((s, p) => s + p.stok, 0))} pcs`} note={`${d.patung.length} jenis patung`} />
                  {d.nota && <StatCard label="Nota hari ini" value={angka(d.notaHariIni.length)} note={rupiah(d.notaHariIni.reduce((s, n) => s + n.total, 0))} />}
                </>
              )}
              {d.kebutuhan && !d.overview && (
                <StatCard label="Kebutuhan produksi menunggu" value={angka(d.kebutuhan.filter((k) => k.status === 'menunggu').length)} />
              )}
              {d.batches && !d.overview && (
                <StatCard label="Batch perlu perbaikan" value={angka(d.batches.filter((b) => b.perbaikan > 0).length)} />
              )}
              {d.antrean && !d.overview && (
                <StatCard
                  label="Patung menunggu QC"
                  value={`${angka(d.antrean.reduce((s, b) => s + b.menungguQc, 0))} pcs`}
                  note={`${d.antrean.length} batch`}
                />
              )}
            </div>

            {actions.length > 0 && (
              <div>
                <h2 className="mb-2 text-sm font-semibold text-slate-800">Pekerjaan utama</h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {actions.map(({ to, icon: Icon, title, desc }) => (
                    <Link key={to + title} to={to} className="card group flex items-center gap-3 px-4 py-3 transition-colors hover:border-brand-300">
                      <div className="flex size-9 shrink-0 items-center justify-center rounded-md bg-brand-50 text-brand-700">
                        <Icon className="size-4" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900">{title}</p>
                        <p className="truncate text-xs text-slate-500">{desc}</p>
                      </div>
                      <ChevronRight className="size-4 text-slate-300 group-hover:text-brand-600" aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {d.mutasi && (
              <Card title="Mutasi stok terakhir" actions={<Link to="/stok?tab=mutasi" className="text-xs font-medium text-brand-700 hover:underline">Lihat semua</Link>}>
                <TableWrap>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Tanggal</th>
                        <th>Patung</th>
                        <th>Jenis</th>
                        <th className="num">Jumlah</th>
                        <th>Keterangan</th>
                      </tr>
                    </thead>
                    <tbody>
                      {d.mutasi.slice(0, 6).map((m) => (
                        <tr key={m.id}>
                          <td className="whitespace-nowrap">{tanggal(m.tanggal)}</td>
                          <td>
                            <span className="font-mono text-xs text-slate-500">{m.kode}</span> {m.nama}
                          </td>
                          <td>
                            <Badge tone={m.qty > 0 ? 'success' : 'neutral'}>{m.jenis}</Badge>
                          </td>
                          <td className={`num font-medium ${m.qty > 0 ? 'text-emerald-700' : 'text-slate-800'}`}>{m.qty > 0 ? `+${m.qty}` : m.qty}</td>
                          <td className="text-slate-500">{m.keterangan}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              </Card>
            )}
          </div>
        )}
      </AsyncContent>
    </>
  );
}
