import { Link } from 'react-router-dom';
import { ChartColumn, ChevronRight, ClipboardCheck, Hammer, Package, ReceiptText, Store } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { ROLE_LABEL } from '../config/roles';
import { angka, rupiah, tanggalPanjang } from '../lib/format';
import { todayISO } from '../lib/date';
import { AsyncContent, ButtonLink, PageHeader, StatCard } from '../components/ui';
import { GrafikPenjualan, KpiOwner, OperasionalStrip, UmurPiutang } from '../features/dasbor/RingkasanOwner';
import { PrioritasPenagihan } from '../features/dasbor/PrioritasPenagihan';
import { NotaTerbaru } from '../features/dasbor/NotaTerbaru';
import { MutasiTerakhir } from '../features/dasbor/MutasiTerakhir';
import { DasborDataScience, DS_PAGES } from '../features/dasbor/DasborDataScience';

const QUICK_ACTIONS = [
  { perm: 'nota.create', to: '/nota/baru', icon: ReceiptText, title: 'Buat nota penjualan', desc: 'Input kode patung, stok terpotong otomatis' },
  { perm: 'batch.create', to: '/produksi', icon: Hammer, title: 'Catat hasil produksi', desc: 'Kirim batch ke antrean QC' },
  { perm: 'qc.inspect', to: '/qc', icon: ClipboardCheck, title: 'Periksa antrean QC', desc: 'Lolos QC langsung menambah stok' },
  { perm: 'keuangan.edit', to: '/piutang', icon: Store, title: 'Catat pembayaran piutang', desc: 'Per toko, format debit/kredit' },
  { perm: 'analisis.view', to: '/analisis', icon: ChartColumn, title: 'Dasbor & risiko piutang', desc: 'Indikator, skor risiko, ringkasan' },
];

function QuickActions({ actions }) {
  if (actions.length === 0) return null;
  return (
    <section>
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
    </section>
  );
}

/* ---------- Owner & Manajer: ringkasan bisnis dari /analytics ---------- */

function BerandaOwner({ can }) {
  const resource = useResource(() => api.analisis.overview(6), []);
  return (
    <div className="space-y-6">
      <AsyncContent resource={resource}>
        {(d) => (
          <>
            <KpiOwner kpi={d.kpi} />
            <OperasionalStrip data={d.operasional} />
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              <GrafikPenjualan data={d.penjualan} className="lg:col-span-2" />
              <UmurPiutang aging={d.aging} />
            </div>
          </>
        )}
      </AsyncContent>
      <PrioritasPenagihan />
      <div className="grid grid-cols-1 gap-4 2xl:grid-cols-2">
        {can('nota.view') && <NotaTerbaru />}
        {can('mutasi.view') && <MutasiTerakhir />}
      </div>
      <DasborDataScience
        title="Ringkasan data (Data Science)"
        pages={DS_PAGES.filter((p) => p.value === 'ringkasan_eksekutif')}
        moreLink={{ to: '/analisis', label: 'Analisis piutang, stok & kas lengkap →' }}
      />
    </div>
  );
}

/* ---------- Role operasional: Inventory, Produksi, QC ---------- */

async function loadOperasional(can) {
  const today = todayISO();
  const tasks = {
    patung: can('stok.view') ? api.patung.list() : null,
    nota: can('nota.view') ? api.nota.list() : null,
    kebutuhan: can('produksi.view') ? api.produksi.kebutuhan('menunggu') : null,
    batches: can('produksi.view') ? api.produksi.batches() : null,
    antrean: can('qc.view') ? api.qc.antrean() : null,
  };
  const entries = await Promise.all(Object.entries(tasks).map(async ([k, p]) => [k, p ? await p : null]));
  const r = Object.fromEntries(entries);
  const notaHariIni = r.nota?.filter((n) => n.tanggal === today) ?? [];
  return { ...r, notaHariIni };
}

function BerandaOperasional({ can, role, actions }) {
  const resource = useResource(() => loadOperasional(can), [role]);
  return (
    <div className="space-y-6">
      <AsyncContent resource={resource}>
        {(d) => (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {d.patung && (
              <StatCard
                label="Total stok barang jadi"
                icon={Package}
                value={`${angka(d.patung.reduce((s, p) => s + p.stok, 0))} pcs`}
                note={`${d.patung.length} jenis · ${d.patung.filter((p) => p.stok === 0).length} habis`}
                to="/stok"
              />
            )}
            {d.nota && (
              <StatCard
                label="Nota hari ini"
                icon={ReceiptText}
                value={angka(d.notaHariIni.length)}
                note={rupiah(d.notaHariIni.reduce((s, n) => s + n.total, 0))}
                to="/nota"
              />
            )}
            {d.kebutuhan && (
              <StatCard
                label="Kebutuhan produksi menunggu"
                icon={Hammer}
                value={angka(d.kebutuhan.length)}
                tone={d.kebutuhan.length ? 'warning' : 'default'}
                to="/produksi"
              />
            )}
            {d.batches && (
              <StatCard
                label="Batch perlu perbaikan"
                icon={Hammer}
                value={angka(d.batches.filter((b) => b.perbaikan > 0).length)}
                tone={d.batches.some((b) => b.perbaikan > 0) ? 'danger' : 'default'}
                to="/produksi"
              />
            )}
            {d.antrean && (
              <StatCard
                label="Patung menunggu QC"
                icon={ClipboardCheck}
                value={`${angka(d.antrean.reduce((s, b) => s + b.menungguQc, 0))} pcs`}
                note={`${d.antrean.length} batch`}
                tone={d.antrean.length ? 'warning' : 'default'}
                to="/qc"
              />
            )}
          </div>
        )}
      </AsyncContent>
      <QuickActions actions={actions} />
      {can('nota.view') && <NotaTerbaru />}
      {can('mutasi.view') && <MutasiTerakhir />}
    </div>
  );
}

export default function Beranda() {
  const { user, can } = useAuth();
  const actions = QUICK_ACTIONS.filter((a) => can(a.perm));
  const isOwner = can('analisis.view');

  return (
    <>
      <PageHeader
        title={`Selamat datang, ${user.nama}`}
        description={`${ROLE_LABEL[user.role]} · ${tanggalPanjang(todayISO())}`}
        actions={
          isOwner && (
            <>
              {can('nota.create') && (
                <ButtonLink to="/nota/baru" variant="secondary" size="sm">
                  <ReceiptText className="size-4" aria-hidden="true" /> Buat nota
                </ButtonLink>
              )}
              <ButtonLink to="/analisis" size="sm">
                <ChartColumn className="size-4" aria-hidden="true" /> Dasbor lengkap
              </ButtonLink>
            </>
          )
        }
      />
      {isOwner ? <BerandaOwner can={can} /> : <BerandaOperasional can={can} role={user.role} actions={actions} />}
    </>
  );
}
