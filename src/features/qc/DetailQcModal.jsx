import { CircleCheck, CircleX, ClipboardCheck, Wrench } from 'lucide-react';
import { useResource } from '../../hooks/useResource';
import { api } from '../../services/api';
import { angka, tanggal, waktu } from '../../lib/format';
import { cx } from '../../lib/cx';
import { AsyncContent, Button, Modal } from '../../components/ui';

const TONES = {
  lolos: { box: 'border-emerald-200 bg-emerald-50', text: 'text-emerald-700', icon: CircleCheck, label: 'Lolos QC', hint: 'Masuk stok & dihitung gaji borongan' },
  perbaikan: { box: 'border-amber-200 bg-amber-50', text: 'text-amber-700', icon: Wrench, label: 'Perlu perbaikan', hint: 'Dikembalikan ke Produksi' },
  ditolak: { box: 'border-red-200 bg-red-50', text: 'text-red-700', icon: CircleX, label: 'Ditolak', hint: 'Tidak masuk stok, tidak dibayar' },
};

function HasilBox({ tone, value }) {
  const t = TONES[tone];
  const Icon = t.icon;
  return (
    <div className={cx('rounded-lg border px-3 py-2.5', value ? t.box : 'border-slate-200 bg-slate-50')}>
      <p className={cx('flex items-center gap-1.5 text-xs font-medium', value ? t.text : 'text-slate-500')}>
        <Icon className="size-3.5" aria-hidden="true" /> {t.label}
      </p>
      <p className={cx('mt-0.5 text-2xl font-bold tabular-nums', value ? t.text : 'text-slate-300')}>
        {angka(value)} <span className="text-xs font-normal text-slate-500">pcs</span>
      </p>
      <p className="text-[11px] text-slate-500">{t.hint}</p>
    </div>
  );
}

function Info({ label, children }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-800">{children}</dd>
    </div>
  );
}

/** Komposisi akhir batch: lolos / perbaikan berjalan / ditolak / menunggu QC dari total diproduksi. */
function KomposisiBatch({ batch }) {
  const parts = [
    { key: 'lolos', label: 'Lolos', value: batch.lolos, color: 'bg-emerald-500' },
    { key: 'perbaikan', label: 'Sedang diperbaiki', value: batch.perbaikan, color: 'bg-amber-400' },
    { key: 'ditolak', label: 'Ditolak', value: batch.ditolak, color: 'bg-red-500' },
    { key: 'menunggu', label: 'Menunggu QC', value: batch.menungguQc, color: 'bg-slate-300' },
  ];
  return (
    <div>
      <div className="flex h-2.5 overflow-hidden rounded-full bg-slate-100" role="img" aria-label={parts.map((p) => `${p.label} ${p.value}`).join(', ')}>
        {parts.map((p) => (p.value > 0 ? <div key={p.key} className={p.color} style={{ width: `${(p.value / batch.qty) * 100}%` }} /> : null))}
      </div>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
        {parts.map((p) => (
          <li key={p.key} className="flex items-center gap-1.5">
            <span className={cx('size-2 rounded-full', p.color)} aria-hidden="true" />
            {p.label} <strong className="font-semibold text-slate-900 tabular-nums">{angka(p.value)}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Timeline({ events, activeId }) {
  return (
    <ol className="relative space-y-3 border-l border-slate-200 pl-5">
      {events.map((e) => {
        const isQc = e.jenis === 'pemeriksaan';
        const Icon = isQc ? ClipboardCheck : Wrench;
        return (
          <li key={e.id} className="relative">
            <span
              className={cx(
                'absolute top-0.5 -left-7.25 flex size-4.5 items-center justify-center rounded-full ring-4 ring-white',
                isQc ? 'bg-brand-100 text-brand-700' : 'bg-amber-100 text-amber-700',
              )}
              aria-hidden="true"
            >
              <Icon className="size-2.5" />
            </span>
            <div className={cx('rounded-lg border px-3 py-2', e.id === activeId ? 'border-brand-300 bg-brand-50/50' : 'border-slate-200')}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-medium text-slate-900">
                  {isQc ? 'Pemeriksaan QC' : 'Perbaikan selesai'}
                  {e.id === activeId && <span className="ml-2 rounded bg-brand-700 px-1.5 py-0.5 text-[10px] font-semibold text-white">Dilihat</span>}
                </p>
                <p className="text-xs text-slate-500">
                  {waktu(e.waktu)} · {e.oleh}
                </p>
              </div>
              {isQc ? (
                <p className="mt-0.5 text-sm text-slate-600">
                  <span className="text-emerald-700">{angka(e.lolos)} lolos</span> · <span className="text-amber-700">{angka(e.perbaikan)} perbaikan</span> ·{' '}
                  <span className="text-red-700">{angka(e.ditolak)} ditolak</span>
                </p>
              ) : (
                <p className="mt-0.5 text-sm text-slate-600">{angka(e.diperbaiki)} pcs selesai diperbaiki dan kembali ke antrean QC</p>
              )}
              {e.catatan && <p className="mt-1 text-xs text-slate-500">Catatan: {e.catatan}</p>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function DetailQcModal({ inspeksi, onClose }) {
  const resource = useResource(() => api.qc.riwayatBatch(inspeksi.batchId), [inspeksi.batchId]);

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title="Detail pemeriksaan QC"
      description={`${inspeksi.nama} ${inspeksi.ukuran} · diperiksa ${tanggal(inspeksi.tanggal)} oleh ${inspeksi.oleh}`}
      footer={
        <Button variant="secondary" data-cancel onClick={onClose}>
          Tutup
        </Button>
      }
    >
      <div className="space-y-5">
        <section>
          <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Hasil pemeriksaan ini</h3>
          <div className="grid gap-2 sm:grid-cols-3">
            <HasilBox tone="lolos" value={inspeksi.lolos} />
            <HasilBox tone="perbaikan" value={inspeksi.perbaikan} />
            <HasilBox tone="ditolak" value={inspeksi.ditolak} />
          </div>
          <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5">
            <p className="text-xs font-medium text-slate-500">Catatan / alasan pemeriksa</p>
            <p className={cx('mt-0.5 text-sm', inspeksi.catatan ? 'text-slate-800' : 'text-slate-400 italic')}>{inspeksi.catatan || 'Tidak ada catatan.'}</p>
          </div>
        </section>

        <AsyncContent resource={resource}>
          {({ batch, events }) => (
            <>
              <section>
                <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Batch produksi</h3>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                  <Info label="Kode batch">
                    <span className="font-mono text-xs break-all">{batch.no}</span>
                  </Info>
                  <Info label="Perajin">{batch.perajin}</Info>
                  <Info label="Tanggal produksi">{tanggal(batch.tanggal)}</Info>
                  <Info label="Jumlah diproduksi">{angka(batch.qty)} pcs</Info>
                  {batch.kebutuhanNo && <Info label="Kebutuhan produksi">{batch.kebutuhanNo}</Info>}
                </dl>
                <div className="mt-3">
                  <KomposisiBatch batch={batch} />
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">Riwayat batch ({events.length})</h3>
                <Timeline events={events} activeId={inspeksi.id} />
              </section>
            </>
          )}
        </AsyncContent>
      </div>
    </Modal>
  );
}
