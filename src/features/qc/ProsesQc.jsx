// QC per proses: Cetak, Prodo, Cat (borongan — per perajin, boleh lebih dari satu) lalu Rias dan Plastik
// (harian — cukup total). Tiap proses harus lolos sebanyak jumlah batch; perbaikan dikirim ke Produksi > Perbaikan
// dan tidak mengurangi kekurangan sampai diperiksa ulang dan lolos. Proses berurutan: yang bisa diperiksa di suatu
// proses dibatasi lolos proses sebelumnya (mis. Cetak lolos 50 → Prodo maks 50; Prodo diisi 40 → Cat maks 40).

import { memo, useCallback, useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Eye, Plus, Trash2, Wrench } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useResource } from '../../hooks/useResource';
import { usePaged } from '../../hooks/usePaged';
import { api } from '../../services/api';
import { PROSES } from '../../services/modules/productionQc';
import { angka, tanggal, waktu } from '../../lib/format';
import { monthKey, todayISO } from '../../lib/date';
import { cleanText, isIntInRange } from '../../lib/validate';
import { cx } from '../../lib/cx';
import { PerajinCombobox } from './PerajinCombobox';
import {
  AsyncContent,
  Button,
  Card,
  EmptyState,
  Input,
  isRangeInvalid,
  labelRentang,
  Modal,
  PeriodFilter,
  rangeOfPeriode,
  TablePager,
  TableWrap,
} from '../../components/ui';

/** Ringkas progres 5 proses untuk kartu antrean: bar lolos + angka perbaikan. */
export function ProgresProses({ proses, target }) {
  const byKode = Object.fromEntries(proses.map((p) => [p.kode, p]));
  return (
    <ul className="space-y-1.5">
      {PROSES.map(({ kode, label }) => {
        const p = byKode[kode] ?? { lolos: 0, perbaikan: 0 };
        const selesai = p.lolos >= target;
        return (
          <li key={kode} className="grid grid-cols-[4rem_1fr_auto] items-center gap-2 text-xs">
            <span className="text-slate-600">{label}</span>
            <span className="flex h-1.5 overflow-hidden rounded-full bg-slate-100" aria-hidden="true">
              <span className="bg-emerald-500" style={{ width: `${Math.min(100, (p.lolos / target) * 100)}%` }} />
              <span className="bg-amber-400" style={{ width: `${Math.min(100, (p.perbaikan / target) * 100)}%` }} />
            </span>
            <span className={cx('text-right tabular-nums', selesai ? 'font-medium text-emerald-700' : 'text-slate-700')}>
              {angka(p.lolos)}/{angka(target)}
              {p.perbaikan > 0 && <span className="ml-1 text-amber-700">· {angka(p.perbaikan)} perb.</span>}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

const barisBaru = () => ({ key: crypto.randomUUID(), perajinId: '', lolos: '', perbaikan: '' });
const angkaAtauNol = (v) => (v === '' ? 0 : Number(v));
/** Semua unit yang bisa diperiksa sudah diisi lolos → perbaikan dikunci (otomatis 0). */
const lolosPenuh = (rows, p) => rows.reduce((s, r) => s + (isIntInRange(r.lolos, 0, p.bisaDiperiksa) ? Number(r.lolos) : 0), 0) >= p.bisaDiperiksa;

/**
 * Batas tiap proses mengikuti isian form: proses ke-i hanya boleh memeriksa unit yang sudah lolos proses sebelumnya
 * (lolos tersimpan + lolos yang sedang diisi).
 */
function hitungBatas(proses, baris) {
  let lolosSebelumnya = null; // lolos proses sebelumnya setelah isian form
  let labelSebelumnya = null;
  return proses.map((p) => {
    const batas = lolosSebelumnya === null ? p.target : Math.min(p.target, lolosSebelumnya);
    const bisaDiperiksa = Math.max(0, batas - p.lolos - p.perbaikan);
    const diisi = bisaDiperiksa > 0 ? lolosDiisi(baris[p.kode], bisaDiperiksa) : 0;
    const hasil = { ...p, batas, bisaDiperiksa, sebelumnya: labelSebelumnya };
    lolosSebelumnya = p.lolos + Math.min(bisaDiperiksa, diisi);
    labelSebelumnya = p.label;
    return hasil;
  });
}
/** Jumlah lolos valid yang diisi untuk satu proses. */
const lolosDiisi = (rows, maks) => rows.reduce((s, r) => s + (isIntInRange(r.lolos, 0, maks) ? Number(r.lolos) : 0), 0);

function RingkasProses({ p }) {
  if (p.kurang === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
        <CheckCircle2 className="size-3.5" aria-hidden="true" /> Selesai · lolos {angka(p.lolos)}/{angka(p.target)}
      </span>
    );
  }
  return (
    <span className="text-xs text-slate-600">
      Lolos <strong className="text-emerald-700 tabular-nums">{angka(p.lolos)}</strong>/{angka(p.target)}
      {' · '}kurang <strong className="text-slate-900 tabular-nums">{angka(p.kurang)}</strong>
      {p.perbaikan > 0 && (
        <>
          {' · '}
          <span className="text-amber-700">{angka(p.perbaikan)} sedang diperbaiki</span>
        </>
      )}
    </span>
  );
}

/** Satu baris isian (perajin + lolos + perbaikan). Di-memo: hanya digambar ulang bila barisnya sendiri berubah. */
const BarisProses = memo(function BarisProses({ p, r, i, penuh, bisaHapus, perajin, dipakai, onUbah, onHapus }) {
  return (
    <div className="grid grid-cols-[1fr_5.5rem_5.5rem_2rem] items-end gap-2">
      {/* Harian tanpa nama: kolom kiri kosong agar Lolos/Perbaikan sejajar di kanan seperti borongan. */}
      {p.borongan ? (
        // Bukan <label>: klik di dalam label diteruskan ke input sehingga daftar pilihan terbuka lagi setelah memilih.
        <div className="text-xs text-slate-600">
          {i === 0 && (
            <span className="mb-1 block" aria-hidden="true">
              Perajin
            </span>
          )}
          <PerajinCombobox
            id={`perajin-${p.kode}-${r.key}`}
            label={`Perajin ${p.label} baris ${i + 1}`}
            perajin={perajin}
            bagian={p.label}
            value={r.perajinId}
            dipakai={dipakai}
            onChange={(id) => onUbah(p.kode, r.key, 'perajinId', id)}
          />
        </div>
      ) : (
        <span aria-hidden="true" />
      )}
      <label className="text-xs text-slate-600">
        {i === 0 && <span className="mb-1 block">Lolos</span>}
        <Input type="number" inputMode="numeric" min={0} max={p.bisaDiperiksa} placeholder="0" aria-label={`Lolos ${p.label} baris ${i + 1}`} value={r.lolos} onChange={(e) => onUbah(p.kode, r.key, 'lolos', e.target.value)} />
      </label>
      <label className="text-xs text-slate-600">
        {i === 0 && <span className="mb-1 block">Perbaikan</span>}
        <Input type="number" inputMode="numeric" min={0} max={p.bisaDiperiksa} placeholder="0" aria-label={`Perbaikan ${p.label} baris ${i + 1}`} value={penuh ? '0' : r.perbaikan} disabled={penuh} title={penuh ? 'Semua unit sudah lolos' : undefined} onChange={(e) => onUbah(p.kode, r.key, 'perbaikan', e.target.value)} />
      </label>
      {p.borongan ? (
        <Button type="button" size="sm" variant="ghost" className="mb-0.5" disabled={!bisaHapus} onClick={() => onHapus(p.kode, r.key)} aria-label={`Hapus baris ${i + 1} ${p.label}`}>
          <Trash2 className="size-3.5" aria-hidden="true" />
        </Button>
      ) : (
        <span aria-hidden="true" />
      )}
    </div>
  );
});

/** Satu proses (Cetak/Prodo/Cat/Rias/Plastik). Di-memo: mengetik di satu proses tidak menggambar ulang proses lain. */
// `dasar` = data proses dari server (stabil); batas/bisaDiperiksa dikirim sebagai angka agar memo tetap efektif.
const ProsesFieldset = memo(function ProsesFieldset({ dasar, batas, bisaDiperiksa, sebelumnya, rows, catatan, error, perajin, onUbah, onTambah, onHapus, onCatatan }) {
  const p = useMemo(() => ({ ...dasar, batas, bisaDiperiksa, sebelumnya }), [dasar, batas, bisaDiperiksa, sebelumnya]);
  const tutup = p.bisaDiperiksa <= 0;
  const penuh = !tutup && lolosPenuh(rows, p);
  const adaPerbaikan = !penuh && rows.some((r) => angkaAtauNol(r.perbaikan) > 0);
  return (
    <fieldset className={cx('rounded-lg border p-3', error ? 'border-red-300' : 'border-slate-200', tutup && 'bg-slate-50')}>
      <legend className="sr-only">Proses {p.label}</legend>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium text-slate-900">
          {p.label} <span className="text-xs font-normal text-slate-500">{p.borongan ? 'borongan · per perajin' : 'harian · total'}</span>
        </p>
        <RingkasProses p={p} />
      </div>
      {tutup ? (
        p.kurang > 0 && (
          <p className="mt-2 text-xs text-amber-700">
            {p.lolos + p.perbaikan >= p.target
              ? `Menunggu ${angka(p.perbaikan)} unit selesai diperbaiki di Produksi.`
              : `Menunggu unit lolos ${p.sebelumnya}${p.perbaikan > 0 ? ` · ${angka(p.perbaikan)} unit sedang diperbaiki` : ''}.`}
          </p>
        )
      ) : (
        <div className="mt-2 space-y-2">
          {rows.map((r, i) => (
            <BarisProses
              key={r.key}
              p={p}
              r={r}
              i={i}
              penuh={penuh}
              bisaHapus={rows.length > 1}
              perajin={perajin}
              // Perajin yang sudah dipilih di baris lain proses ini (string agar memo tetap efektif).
              dipakai={rows.filter((x) => x.key !== r.key && x.perajinId).map((x) => x.perajinId).join(',')}
              onUbah={onUbah}
              onHapus={onHapus}
            />
          ))}
          <div className="flex items-center justify-between">
            {p.borongan ? (
              <Button type="button" size="sm" variant="ghost" onClick={() => onTambah(p.kode)}>
                <Plus className="size-3.5" aria-hidden="true" /> Tambah perajin
              </Button>
            ) : (
              <span />
            )}
            <span className="text-xs text-slate-500">
              bisa diperiksa {angka(p.bisaDiperiksa)}
              {p.sebelumnya && p.batas < p.target && ` · maks lolos ${p.sebelumnya} ${angka(p.batas)}`}
            </span>
          </div>
          {adaPerbaikan && (
            <Input
              aria-label={`Catatan perbaikan ${p.label}`}
              value={catatan}
              maxLength={200}
              onChange={(e) => onCatatan(p.kode, e.target.value)}
              placeholder={`Bagian yang perlu diperbaiki (${p.label}), mis. retak di jubah`}
            />
          )}
        </div>
      )}
      {error && <p className="mt-2 text-xs text-red-700">{error}</p>}
    </fieldset>
  );
});

function FormPemeriksaan({ data, perajin, batch, onClose, onSaved }) {
  const toast = useToast();
  const confirm = useConfirm();
  const [action] = useState(() => ({ request_id: crypto.randomUUID(), operation_date: todayISO() }));
  const [baris, setBaris] = useState(() => Object.fromEntries(data.proses.map((p) => [p.kode, [barisBaru()]])));
  const [catatan, setCatatan] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const proses = useMemo(() => hitungBatas(data.proses, baris), [data.proses, baris]);

  // Callback stabil (useCallback + setState fungsional) agar ProsesFieldset/BarisProses yang di-memo tidak ikut
  // digambar ulang saat proses lain diketik.
  const ubah = useCallback(
    (kode, key, field, value) =>
      setBaris((b) => ({ ...b, [kode]: b[kode].map((r) => (r.key === key ? { ...r, [field]: value } : r)) })),
    [],
  );
  const tambah = useCallback((kode) => setBaris((b) => ({ ...b, [kode]: [...b[kode], barisBaru()] })), []);
  const hapus = useCallback((kode, key) => setBaris((b) => ({ ...b, [kode]: b[kode].filter((r) => r.key !== key) })), []);
  const ubahCatatan = useCallback((kode, value) => setCatatan((c) => ({ ...c, [kode]: value })), []);

  async function onSubmit(e) {
    e.preventDefault();
    const errs = {};
    const entri = [];
    for (const p of proses) {
      if (p.bisaDiperiksa <= 0) continue;
      let total = 0;
      let perbaikan = 0;
      const dipilih = new Set();
      const penuh = lolosPenuh(baris[p.kode], p);
      for (const r of baris[p.kode]) {
        const kosong = r.lolos === '' && (penuh || r.perbaikan === '');
        if (kosong && !r.perajinId) continue;
        const okL = r.lolos === '' || isIntInRange(r.lolos, 0, p.bisaDiperiksa);
        const okP = penuh || r.perbaikan === '' || isIntInRange(r.perbaikan, 0, p.bisaDiperiksa);
        if (!okL || !okP) {
          errs[p.kode] = `Isi angka 0–${p.bisaDiperiksa}.`;
          continue;
        }
        const lolos = angkaAtauNol(r.lolos);
        const rusak = penuh ? 0 : angkaAtauNol(r.perbaikan);
        if (lolos + rusak === 0) continue;
        if (p.borongan) {
          if (!r.perajinId) errs[p.kode] = 'Pilih perajin untuk setiap baris yang diisi.';
          else if (dipilih.has(r.perajinId)) errs[p.kode] = 'Perajin yang sama dipilih dua kali.';
          dipilih.add(r.perajinId);
        }
        total += lolos + rusak;
        perbaikan += rusak;
        entri.push({ proses: p.kode, perajinId: p.borongan ? r.perajinId : null, lolos, perbaikan: rusak, catatan: rusak > 0 ? catatan[p.kode] : '' });
      }
      if (!errs[p.kode] && total > p.bisaDiperiksa) {
        errs[p.kode] = `Total ${total} melebihi yang bisa diperiksa (${p.bisaDiperiksa}${p.sebelumnya ? `, lolos ${p.sebelumnya} ${p.batas}` : ''}).`;
      }
      if (!errs[p.kode] && perbaikan > 0 && !cleanText(catatan[p.kode], 200)) errs[p.kode] = 'Tulis bagian yang perlu diperbaiki.';
    }
    if (!Object.keys(errs).length && entri.length === 0) errs.umum = 'Isi hasil pemeriksaan minimal 1 unit.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const ringkas = proses
      .map((p) => {
        const rows = entri.filter((x) => x.proses === p.kode);
        if (!rows.length) return null;
        const l = rows.reduce((s, x) => s + x.lolos, 0);
        const r = rows.reduce((s, x) => s + x.perbaikan, 0);
        return [p.label, `lolos ${l}${r ? ` · perbaikan ${r}` : ''}`];
      })
      .filter(Boolean);
    const ok = await confirm({
      tone: 'success',
      title: 'Simpan hasil QC?',
      message: 'Hasil pemeriksaan tidak bisa diubah setelah disimpan. Unit perbaikan dikirim ke Produksi.',
      details: ringkas,
      confirmLabel: 'Simpan hasil',
    });
    if (!ok) return;
    setSaving(true);
    try {
      const hasil = await toast.promise(api.qc.inspectProses(batch.id, entri, action), {
        loading: 'Menyimpan hasil QC…',
        success: (h) => (h.batch.selesai ? `Semua proses ${h.batch.no} lolos. Batch pindah ke riwayat QC.` : 'Hasil QC per proses disimpan.'),
      });
      onSaved(hasil);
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
      size="xl"
      title="Pemeriksaan QC per proses"
      description={`${batch.no} · ${batch.nama} ${batch.ukuran} · ${angka(data.batch.qty)} pcs${data.batch.kebutuhanNo ? ` · untuk ${data.batch.kebutuhanNo}` : ''}`}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="qc-proses-form" loading={saving}>
            Simpan hasil
          </Button>
        </>
      }
    >
      <form id="qc-proses-form" onSubmit={onSubmit} noValidate className="space-y-3">
        <p className="text-xs text-slate-500">
          Isi hanya proses yang diperiksa hari ini. Proses berurutan: jumlah yang bisa diperiksa tidak lebih dari yang lolos proses sebelumnya. Cetak, Prodo, dan Cat
          dicatat per perajin (dasar gaji borongan). Perbaikan tidak mengurangi kekurangan sampai diperiksa ulang dan lolos.
        </p>
        {errors.umum && <p className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{errors.umum}</p>}
        {proses.map((p, i) => (
          <ProsesFieldset
            key={p.kode}
            dasar={data.proses[i]}
            batas={p.batas}
            bisaDiperiksa={p.bisaDiperiksa}
            sebelumnya={p.sebelumnya}
            rows={baris[p.kode]}
            catatan={catatan[p.kode] ?? ''}
            error={errors[p.kode]}
            perajin={perajin}
            onUbah={ubah}
            onTambah={tambah}
            onHapus={hapus}
            onCatatan={ubahCatatan}
          />
        ))}
      </form>
    </Modal>
  );
}

/** Form QC per proses untuk satu batch dari antrean. */
export function InspectProsesModal({ batch, onClose, onSaved }) {
  const resource = useResource(() => Promise.all([api.qc.tahapan(batch.id), api.qc.perajin()]), [batch.id]);
  if (!resource.data) {
    // Selama memuat (atau gagal memuat) tetap tampil sebagai modal, bukan di halaman.
    return (
      <Modal open onClose={onClose} size="xl" title="Pemeriksaan QC per proses" description={`${batch.no} · ${batch.nama} ${batch.ukuran}`}>
        <AsyncContent resource={resource}>{() => null}</AsyncContent>
      </Modal>
    );
  }
  const [data, perajin] = resource.data;
  return <FormPemeriksaan data={data} perajin={perajin} batch={batch} onClose={onClose} onSaved={onSaved} />;
}

/** Detail batch per proses: ringkasan, rincian perajin, dan urutan kejadian. */
export function DetailProsesModal({ batchId, onClose }) {
  const resource = useResource(() => api.qc.tahapan(batchId), [batchId]);
  return (
    <Modal open onClose={onClose} size="xl" title="Detail QC per proses" footer={<Button variant="secondary" data-cancel onClick={onClose}>Tutup</Button>}>
      <AsyncContent resource={resource}>
        {({ batch, proses, kejadian }) => (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium text-slate-900">
                  {batch.nama} <span className="font-normal text-slate-500">{batch.ukuran}</span>
                </p>
                <p className="font-mono text-xs break-all text-slate-500">
                  {batch.no}
                  {batch.kebutuhanNo && ` · untuk ${batch.kebutuhanNo}`}
                </p>
              </div>
              <p className="text-right text-xs text-slate-600">
                {angka(batch.qty)} pcs · diproduksi {tanggal(batch.tanggal)}
                <span className={cx('block font-medium', batch.selesai ? 'text-emerald-700' : 'text-amber-700')}>
                  {batch.selesai ? `Selesai ${waktu(batch.selesaiPada)}` : 'Masih di antrean QC'}
                </span>
              </p>
            </div>
            <TableWrap>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>Proses</th>
                    <th className="num">Lolos</th>
                    <th className="num">Sedang diperbaiki</th>
                    <th className="num">Kurang</th>
                    <th>Perajin (lolos / perbaikan)</th>
                  </tr>
                </thead>
                <tbody>
                  {proses.map((p) => (
                    <tr key={p.kode}>
                      <td className="font-medium">{p.label}</td>
                      <td className={cx('num', p.kurang === 0 && 'font-medium text-emerald-700')}>
                        {angka(p.lolos)}/{angka(p.target)}
                      </td>
                      <td className={cx('num', p.perbaikan > 0 && 'text-amber-700')}>{p.perbaikan || '–'}</td>
                      <td className="num">{p.kurang || '–'}</td>
                      <td className="text-slate-700">
                        {p.borongan
                          ? p.perajin.length
                            ? p.perajin.map((w) => (
                                <span key={w.id} className="block whitespace-nowrap">
                                  {w.nama} <span className="text-slate-500">{angka(w.lolos)}{w.perbaikan > 0 && ` / ${angka(w.perbaikan)}`}</span>
                                </span>
                              ))
                            : '–'
                          : <span className="text-slate-400">harian (tanpa nama)</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-800">Riwayat kejadian</h3>
              {kejadian.length === 0 ? (
                <p className="text-sm text-slate-500">Belum ada pemeriksaan.</p>
              ) : (
                <ol className="space-y-2">
                  {kejadian.map((k) => (
                    <li key={k.id} className="flex gap-3 text-sm">
                      <span className={cx('mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full', k.jenis === 'pemeriksaan' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700')}>
                        {k.jenis === 'pemeriksaan' ? <ClipboardCheck className="size-3.5" aria-hidden="true" /> : <Wrench className="size-3.5" aria-hidden="true" />}
                      </span>
                      <div>
                        <p className="text-slate-800">
                          <strong>{k.proses}</strong>
                          {k.jenis === 'pemeriksaan' ? (
                            <>
                              {k.perajin && ` · ${k.perajin}`} — lolos {angka(k.lolos)}
                              {k.perbaikan > 0 && <span className="text-amber-700">, perbaikan {angka(k.perbaikan)}</span>}
                            </>
                          ) : (
                            <> — {angka(k.diperbaiki)} unit selesai diperbaiki</>
                          )}
                        </p>
                        <p className="text-xs text-slate-500">
                          {waktu(k.waktu)} · {k.oleh}
                          {k.catatan && ` · ${k.catatan}`}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </div>
        )}
      </AsyncContent>
    </Modal>
  );
}

/** Riwayat QC: batch yang kelima prosesnya sudah lolos. */
export function RiwayatBatchSelesai() {
  const today = todayISO();
  const [periode, setPeriode] = useState('bulan');
  const [custom, setCustom] = useState({ dari: `${monthKey(today)}-01`, sampai: today });
  const [detail, setDetail] = useState(null);
  const range = rangeOfPeriode(periode, custom);
  const rangeInvalid = isRangeInvalid(periode, range);
  const query = rangeInvalid ? { dari: '', sampai: '' } : range;
  const paged = usePaged((p) => api.qc.batchSelesai({ ...query, ...p }), { limit: 10, deps: [query.dari, query.sampai] });

  return (
    <Card>
      <div className="flex flex-col gap-3 border-b border-slate-100 px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-800">Batch selesai QC</h2>
          <p className="text-xs text-slate-500">Kelima proses lolos penuh · {labelRentang(range)}</p>
        </div>
        <PeriodFilter
          value={periode}
          onChange={(v) => {
            setPeriode(v);
            paged.setPage(1);
          }}
          custom={custom}
          onCustomChange={(next) => {
            setCustom(next);
            paged.setPage(1);
          }}
        />
      </div>
      {rangeInvalid && <p className="border-b border-slate-100 bg-red-50 px-5 py-2 text-xs text-red-700">Tanggal awal tidak boleh setelah tanggal akhir.</p>}
      <AsyncContent resource={paged}>
        {(data) =>
          data.total === 0 ? (
            <EmptyState icon={ClipboardCheck} title="Belum ada batch selesai pada periode ini" description="Batch muncul di sini setelah Cetak, Prodo, Cat, Rias, dan Plastik lolos semua." />
          ) : (
            <>
              <div className={cx('transition-opacity', paged.loading && 'opacity-60')}>
                <TableWrap>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Selesai</th>
                        <th>Batch &amp; patung</th>
                        <th className="num">Jumlah</th>
                        <th className="num">Perajin</th>
                        <th className="num">Pernah diperbaiki</th>
                        <th className="w-0">
                          <span className="sr-only">Aksi</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((b) => (
                        <tr key={b.id}>
                          <td className="whitespace-nowrap text-slate-700">{waktu(b.selesaiPada)}</td>
                          <td>
                            <p className="font-medium text-slate-900">
                              {b.nama} <span className="font-normal text-slate-500">{b.ukuran}</span>
                            </p>
                            <p className="max-w-[16rem] truncate font-mono text-[11px] text-slate-500" title={b.no}>
                              {b.no}
                              {b.kebutuhanNo && ` · ${b.kebutuhanNo}`}
                            </p>
                          </td>
                          <td className="num font-medium">{angka(b.qty)}</td>
                          <td className="num">{angka(b.jumlahPerajin)}</td>
                          <td className="num">{b.totalPerbaikan ? angka(b.totalPerbaikan) : '–'}</td>
                          <td>
                            <Button size="sm" variant="secondary" onClick={() => setDetail(b.id)}>
                              <Eye className="size-3.5" aria-hidden="true" /> Lihat detail
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              </div>
              <TablePager pager={{ ...data, setPage: paged.setPage, setLimit: paged.setLimit }} disabled={paged.loading} />
            </>
          )
        }
      </AsyncContent>
      {detail && <DetailProsesModal batchId={detail} onClose={() => setDetail(null)} />}
    </Card>
  );
}
