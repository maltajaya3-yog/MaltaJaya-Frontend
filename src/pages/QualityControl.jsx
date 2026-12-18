import { useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useConfirm } from '../context/ConfirmContext';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { tanggal } from '../lib/format';
import { todayISO } from '../lib/date';
import { cleanText, isIntInRange } from '../lib/validate';
import { AsyncContent, Button, EmptyState, Field, Input, invalidProps, Modal, PageHeader, Select, Tabs } from '../components/ui';
import { RiwayatQc } from '../features/qc/RiwayatQc';
import { InspectProsesModal, ProgresProses, RiwayatBatchSelesai } from '../features/qc/ProsesQc';

function InspectModal({ batch, onClose, onSaved }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [lolos, setLolos] = useState(String(batch.menungguQc));
  const [perbaikan, setPerbaikan] = useState('0');
  const [ditolak, setDitolak] = useState('0');
  const [action] = useState(() => ({ request_id: crypto.randomUUID(), operation_date: todayISO() }));
  const [catatan, setCatatan] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const nL = isIntInRange(lolos, 0, batch.menungguQc) ? Number(lolos) : null;
  const nP = isIntInRange(perbaikan, 0, batch.menungguQc) ? Number(perbaikan) : null;
  const nD = isIntInRange(ditolak, 0, batch.menungguQc) ? Number(ditolak) : null;
  const sisa = nL !== null && nP !== null && nD !== null ? batch.menungguQc - nL - nP - nD : null;

  async function onSubmit(e) {
    e.preventDefault();
    const errs = {};
    const batas = `Isi angka 0–${batch.menungguQc}.`;
    if (nL === null) errs.lolos = batas;
    if (nP === null) errs.perbaikan = batas;
    if (nD === null) errs.ditolak = batas;
    if (sisa === batch.menungguQc) errs.lolos = 'Isi hasil pemeriksaan untuk minimal satu unit.';
    if (sisa < 0) errs.lolos = `Total diperiksa melebihi antrean (${batch.menungguQc}).`;
    if (nP > 0 && !cleanText(catatan, 200)) errs.catatan = 'Jelaskan bagian yang perlu diperbaiki.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    const ok = await confirm({
      tone: nD > 0 ? 'warning' : 'success',
      title: 'Simpan hasil QC?',
      message: 'Hasil pemeriksaan tidak bisa diubah setelah disimpan.',
      details: [
        ['Lolos (masuk stok)', `${nL} pcs`],
        ['Perlu perbaikan', `${nP} pcs`],
        ['Ditolak', `${nD} pcs`],
        ...(sisa > 0 ? [['Belum diperiksa', `${sisa} pcs`]] : []),
      ],
      confirmLabel: 'Simpan hasil',
    });
    if (!ok) return;
    setSaving(true);
    try {
      await toast.promise(api.qc.inspect({ batchId: batch.id, lolos: nL, perbaikan: nP, ditolak: nD, catatan, action }), {
        loading: 'Menyimpan hasil QC…',
        success: nL > 0 ? `${nL} patung lolos QC dan menambah stok barang jadi.` : 'Hasil QC disimpan.',
      });
      onSaved();
    } catch {
      // ditampilkan oleh toast
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title="Hasil pemeriksaan QC"
      description={`${batch.no} · ${batch.nama} ${batch.ukuran} · perajin ${batch.perajin}`}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="qc-form" loading={saving}>
            Simpan hasil
          </Button>
        </>
      }
    >
      <form id="qc-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="flex justify-between rounded-md bg-slate-50 px-3 py-2 text-sm">
          <span className="text-slate-500">Menunggu pemeriksaan</span>
          <span className="font-semibold tabular-nums">{batch.menungguQc} pcs</span>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Lolos QC" htmlFor="q-lolos" error={errors.lolos} hint="Menambah stok barang jadi">
            <Input id="q-lolos" type="number" inputMode="numeric" min={0} value={lolos} onChange={(e) => setLolos(e.target.value)} {...invalidProps('q-lolos', errors.lolos)} />
          </Field>
          <Field label="Perlu perbaikan" htmlFor="q-perbaikan" error={errors.perbaikan} hint="Dikembalikan ke produksi">
            <Input id="q-perbaikan" type="number" inputMode="numeric" min={0} value={perbaikan} onChange={(e) => setPerbaikan(e.target.value)} {...invalidProps('q-perbaikan', errors.perbaikan)} />
          </Field>
          <Field label="Ditolak" htmlFor="q-ditolak" error={errors.ditolak} hint="Dikeluarkan dari antrean QC">
            <Input id="q-ditolak" type="number" inputMode="numeric" min={0} value={ditolak} onChange={(e) => setDitolak(e.target.value)} {...invalidProps('q-ditolak', errors.ditolak)} />
          </Field>
        </div>
        {sisa !== null && sisa > 0 && <p className="text-xs text-slate-500">{sisa} patung tetap di antrean untuk diperiksa nanti.</p>}
        <Field label="Catatan" htmlFor="q-catatan" error={errors.catatan} required={nP > 0}>
          <Input id="q-catatan" value={catatan} maxLength={200} onChange={(e) => setCatatan(e.target.value)} placeholder="Mis. cat belum rata di bagian jubah" {...invalidProps('q-catatan', errors.catatan)} />
        </Field>
      </form>
    </Modal>
  );
}

export default function QualityControl() {
  const { can } = useAuth();
  const [tab, setTab] = useState('antrean');
  const [inspecting, setInspecting] = useState(null);
  const [riwayatKey, setRiwayatKey] = useState(0);
  const [jenisRiwayat, setJenisRiwayat] = useState('selesai');
  const resource = useResource(() => api.qc.antrean(), []);
  const saved = () => {
    setInspecting(null);
    resource.reload();
    setRiwayatKey((k) => k + 1);
  };

  return (
    <>
      <PageHeader title="Quality Control" description="Setiap batch diperiksa di 5 proses: Cetak, Prodo, Cat, Rias, dan Plastik. Batch tetap di antrean sampai semua proses lolos; unit baru menambah stok barang jadi setelah lolos kelima proses." />
      <AsyncContent resource={resource}>
        {(antrean) => (
          <>
            <Tabs
              label="Bagian QC"
              value={tab}
              onChange={setTab}
              tabs={[
                { value: 'antrean', label: 'Antrean pemeriksaan', count: antrean.length },
                { value: 'riwayat', label: 'Riwayat QC' },
              ]}
            />
            {tab === 'antrean' ? (
              antrean.length === 0 ? (
                <div className="card">
                  <EmptyState title="Antrean kosong" description="Semua batch sudah diperiksa." />
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {antrean.map((b) => (
                    <div key={b.id} className="card flex flex-col p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-mono text-xs break-all text-slate-500">
                            {b.no} · {b.kode}
                          </p>
                          <p className="mt-0.5 font-medium text-slate-900">
                            {b.nama} <span className="font-normal text-slate-500">{b.ukuran}</span>
                          </p>
                        </div>
                        <p className="text-right">
                          <span className="block text-xl leading-none font-semibold tabular-nums">{b.usesStages ? b.qty : b.menungguQc}</span>
                          <span className="text-xs text-slate-500">pcs</span>
                        </p>
                      </div>
                      {b.usesStages && (
                        <div className="mt-3">
                          <ProgresProses proses={b.proses} target={b.qty} />
                        </div>
                      )}
                      <dl className="mt-3 grid grid-cols-2 gap-y-1 text-xs">
                        {!b.usesStages && (
                          <>
                            <dt className="text-slate-500">Perajin</dt>
                            <dd className="text-right text-slate-800">{b.perajin}</dd>
                          </>
                        )}
                        {b.kebutuhanNo && (
                          <>
                            <dt className="text-slate-500">Kebutuhan</dt>
                            <dd className="text-right font-mono text-slate-800">{b.kebutuhanNo}</dd>
                          </>
                        )}
                        <dt className="text-slate-500">Tanggal produksi</dt>
                        <dd className="text-right text-slate-800">{tanggal(b.tanggal)}</dd>
                        {!b.usesStages && b.lolos > 0 && (
                          <>
                            <dt className="text-slate-500">Sudah lolos</dt>
                            <dd className="text-right text-emerald-700">{b.lolos} pcs</dd>
                          </>
                        )}
                      </dl>
                      {can('qc.inspect') && (
                        // mt-auto: tombol selalu di dasar kartu agar sejajar walau isi kartu berbeda tinggi.
                        <div className="mt-auto pt-5">
                          <Button className="w-full" variant="secondary" onClick={() => setInspecting(b)} disabled={b.usesStages && b.menungguQc === 0} title={b.usesStages && b.menungguQc === 0 ? 'Menunggu unit perbaikan dari Produksi' : undefined}>
                            <ClipboardCheck className="size-4" aria-hidden="true" /> Periksa
                          </Button>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )
            ) : (
              <div className="space-y-3">
                <Select aria-label="Jenis riwayat QC" value={jenisRiwayat} onChange={(e) => setJenisRiwayat(e.target.value)} className="h-9 w-72">
                  <option value="selesai">Batch selesai (per proses)</option>
                  <option value="lama">Pemeriksaan batch lama</option>
                </Select>
                {jenisRiwayat === 'selesai' ? <RiwayatBatchSelesai key={riwayatKey} /> : <RiwayatQc key={riwayatKey} />}
              </div>
            )}
            {inspecting &&
              (inspecting.usesStages ? (
                <InspectProsesModal key={inspecting.id} batch={inspecting} onClose={() => setInspecting(null)} onSaved={saved} />
              ) : (
                <InspectModal key={inspecting.id} batch={inspecting} onClose={() => setInspecting(null)} onSaved={saved} />
              ))}
          </>
        )}
      </AsyncContent>
    </>
  );
}
