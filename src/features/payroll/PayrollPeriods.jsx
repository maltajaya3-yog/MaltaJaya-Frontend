import { useState } from 'react';
import { Archive, ArrowLeft, Eye, Pencil, Wallet } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useResource } from '../../hooks/useResource';
import { angka, rupiah, tanggal } from '../../lib/format';
import { isIntInRange } from '../../lib/validate';
import { AsyncContent, Badge, Button, ButtonLink, Card, EmptyState, Field, Input, invalidProps, LocalPaged, Modal, Notice, Select, TableWrap } from '../../components/ui';
import { api } from '../../services/api';
import { CreatePayrollDraft } from './CreatePayrollDraft';
import { ArsipkanDialog } from '../arsip/ArsipkanDialog';

const STATUS = {
  draft: ['Draf', 'neutral'],
  finalized: ['Siap bayar', 'info'],
  paid: ['Dibayar', 'success'],
};
// 'prodo' hanya untuk slip lama; jenis pekerja Prodo sudah dilebur ke Borongan Prodo.
const TYPES = { harian: 'Harian', borongan: 'Borongan', prodo: 'Prodo' };

const labelJenis = (item) => [TYPES[item.payroll_type] ?? item.payroll_type, item.team_group].filter(Boolean).join(' ');
/** Potongan total = gaji kotor − gaji bersih (telat, bon, dan potongan lain). */
const potongan = (item) => Math.max(0, item.gross_pay - item.net_pay);

/** Ringkasan singkat untuk tabel: jumlah hari (harian) atau unit lolos QC (borongan). */
function Ringkas({ item }) {
  const products = item.source_details?.products;
  if (products) return `${angka(products.reduce((n, p) => n + Number(p.quantity), 0))} unit`;
  return `${angka(item.days_worked)} hari`;
}

function BarisRincian({ label, hitung, nilai, tone }) {
  return (
    <tr>
      <td className="text-slate-700">{label}</td>
      <td className="text-slate-500">{hitung}</td>
      <td className={`num font-medium ${tone === 'minus' ? 'text-rose-700' : 'text-slate-900'}`}>
        {tone === 'minus' ? '−' : ''}
        {rupiah(nilai)}
      </td>
    </tr>
  );
}

/** Rincian satu slip: dasar hitung per komponen, potongan, bon, dan gaji bersih. */
function DetailSlipModal({ item, canEditBon, onEditBon, onClose }) {
  const source = item.source_details ?? {};
  const kali = (rate) => (rate ? ` × ${rupiah(rate)}` : '');
  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      title={item.full_name}
      description={`${item.employee_code} · ${labelJenis(item)}`}
      footer={
        <>
          {canEditBon && (
            <Button variant="secondary" onClick={onEditBon}>
              <Pencil className="size-3.5" aria-hidden="true" /> {item.cash_advance_deduction > 0 ? 'Ubah bon' : 'Isi bon'}
            </Button>
          )}
          <Button variant="secondary" data-cancel onClick={onClose}>Tutup</Button>
        </>
      }
    >
      <TableWrap>
        <table className="tbl">
          <thead>
            <tr>
              <th>Komponen</th>
              <th>Perhitungan</th>
              <th className="num">Jumlah</th>
            </tr>
          </thead>
          <tbody>
            {source.products ? (
              source.products.map(({ sku, rate, quantity }) => (
                <BarisRincian key={sku} label={`Borongan ${sku}`} hitung={`${angka(quantity)} unit lolos QC × ${rupiah(rate)}`} nilai={Number(quantity) * Number(rate)} />
              ))
            ) : (
              <>
                <BarisRincian label="Gaji harian" hitung={`${angka(item.days_worked)} hari × ${rupiah(source.daily_rate)}`} nilai={item.base_pay} />
                {Number(item.overtime_hours) > 0 && (
                  <BarisRincian label="Lembur" hitung={`${angka(item.overtime_hours)} jam${kali(source.hourly_rate)}`} nilai={item.overtime_pay} />
                )}
                {item.craft_bonus_days > 0 && (
                  <BarisRincian label="Premi kerajinan" hitung={`${angka(item.craft_bonus_days)} hari${kali(source.craft_bonus_rate)}`} nilai={item.craft_bonus_pay} />
                )}
              </>
            )}
            <tr className="bg-slate-50">
              <td className="font-medium">Gaji kotor</td>
              <td />
              <td className="num font-semibold">{rupiah(item.gross_pay)}</td>
            </tr>
            {item.late_minutes > 0 && (
              <BarisRincian label="Potongan telat" hitung={`${angka(item.late_minutes)} menit × ${rupiah(source.hourly_rate)} ÷ 60`} nilai={item.late_deduction} tone="minus" />
            )}
            {item.cash_advance_deduction > 0 && <BarisRincian label="Bon (kasbon)" hitung="Dipotong periode ini" nilai={item.cash_advance_deduction} tone="minus" />}
            {potongan(item) - item.late_deduction - item.cash_advance_deduction > 0 && (
              <BarisRincian label="Potongan lain" hitung="–" nilai={potongan(item) - item.late_deduction - item.cash_advance_deduction} tone="minus" />
            )}
            <tr className="bg-emerald-50/60">
              <td className="font-semibold">Gaji bersih</td>
              <td />
              <td className="num text-base font-semibold text-emerald-800">{rupiah(item.net_pay)}</td>
            </tr>
          </tbody>
        </table>
      </TableWrap>
      {!source.products && source.premi_weeks?.length > 0 && <RincianPremi weeks={source.premi_weeks} rate={source.craft_bonus_rate} />}
    </Modal>
  );
}

/** Premi kerajinan per minggu Sabtu–Jumat: hangus seminggu bila ada telat, absen, atau pulang lebih awal dari jam kerja studio. */
function RincianPremi({ weeks, rate }) {
  return (
    <div className="mt-3 rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-600">
      <p className="font-medium text-slate-700">Premi per minggu (Sabtu–Jumat)</p>
      <ul className="mt-1 space-y-0.5">
        {weeks.map((week) => {
          const alasan = [week.late && 'ada telat', week.absent_days > 0 && `tidak masuk penuh ${angka(week.absent_days)} hari`]
            .filter(Boolean).join(', ');
          return (
            <li key={week.week_start} className="flex justify-between gap-3">
              <span>{tanggal(week.week_start)} – {tanggal(week.week_end)}</span>
              <span className={alasan ? 'text-red-700' : 'text-emerald-700'}>
                {alasan ? `Hangus (${alasan})` : `${angka(week.paid_days)} hari × ${rupiah(rate)} = ${rupiah(week.paid_days * Number(rate))}`}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function BonModal({ periodId, item, onClose, onSaved }) {
  const toast = useToast();
  const maksimal = item.net_pay + item.cash_advance_deduction;
  const [nominal, setNominal] = useState(String(item.cash_advance_deduction || ''));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const amount = nominal.trim() === '' ? 0 : Number(nominal);
    if (!isIntInRange(String(amount), 0, maksimal)) {
      setError(`Isi 0 sampai ${rupiah(maksimal)}.`);
      return;
    }
    setError('');
    setSaving(true);
    try {
      await toast.promise(api.payrollPeriods.setCashAdvance(periodId, item.id, amount), {
        loading: 'Menyimpan bon…',
        success: amount ? 'Bon tersimpan.' : 'Bon dikosongkan.',
      });
      onSaved();
    } catch {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      size="sm"
      title="Bon (kasbon)"
      description={`${item.full_name} · ${item.employee_code}`}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={saving}>Batal</Button>
          <Button type="submit" form="bon-form" loading={saving}>Simpan bon</Button>
        </>
      }
    >
      <form id="bon-form" onSubmit={save} noValidate className="space-y-4">
        <Field label="Nominal bon (Rp)" htmlFor="bon-nominal" error={error} hint={`Dipotong dari gaji periode ini. Maksimal ${rupiah(maksimal)}. Isi 0 untuk mengosongkan.`}>
          <Input id="bon-nominal" type="number" inputMode="numeric" min={0} max={maksimal} step={1} autoFocus value={nominal} onChange={(e) => setNominal(e.target.value)} {...invalidProps('bon-nominal', error)} />
        </Field>
        <p className="text-sm text-slate-600">
          Gaji bersih setelah bon: <strong>{rupiah(Math.max(0, maksimal - (Number(nominal) || 0)))}</strong>
        </p>
      </form>
    </Modal>
  );
}

function ConfirmPeriodPayment({ period, onClose, onSaved }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);

  async function confirm() {
    if (saving) return;
    setSaving(true);
    try {
      await toast.promise(api.payrollPeriods.recordPayment(period.id, period.net_total), {
        loading: 'Mencatat pembayaran periode…',
        success: 'Pembayaran periode tercatat di Kas.',
      });
      onSaved();
    } catch (error) {
      if (error.status === 409) onSaved();
      else setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      title="Catat pembayaran payroll?"
      description={period.period_name}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={saving}>Batal</Button>
          <Button onClick={confirm} loading={saving}>Catat pembayaran</Button>
        </>
      }
    >
      <p className="text-sm text-slate-700">
        Konfirmasikan setelah gaji dibayarkan. Kas akan mencatat satu pengeluaran sebesar <strong>{rupiah(period.net_total)}</strong>.
      </p>
    </Modal>
  );
}

function PeriodDetails({ id, canPay, onArchived }) {
  const toast = useToast();
  const resource = useResource(() => api.payrollPeriods.detail(id), [id]);
  const [confirming, setConfirming] = useState(null);
  const [bon, setBon] = useState(null);
  const [detail, setDetail] = useState(null);
  const [arsip, setArsip] = useState(null);
  const [recalculating, setRecalculating] = useState(false);
  const confirm = useConfirm();
  const visible = resource.loading || resource.error ? { ...resource, data: null } : resource;

  async function recalculate() {
    if (recalculating) return;
    const ok = await confirm({
      tone: 'warning',
      title: 'Hitung ulang draf payroll?',
      message: 'Semua slip di draf ini akan dihitung ulang dari data absensi terbaru. Angka gaji yang tampil sekarang bisa berubah.',
      note: 'Bon yang sudah diisi tetap dipakai.',
      confirmLabel: 'Hitung ulang',
    });
    if (!ok) return;
    setRecalculating(true);
    try {
      await toast.promise(api.payrollPeriods.recalculateDraft(id), {
        loading: 'Menghitung ulang slip…',
        success: 'Draf dihitung ulang.',
      });
      resource.reload();
    } catch {
      // Pesan kegagalan sudah ditampilkan oleh toast.
    } finally {
      setRecalculating(false);
    }
  }

  return (
    <>
      <AsyncContent resource={visible}>
        {(period) => {
          const [label, tone] = STATUS[period.status];
          const cash = period.cash_transaction;
          const editBon = canPay && period.status === 'draft';
          return (
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-4 px-5 pt-5 pb-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-semibold text-slate-900">{period.period_name}</h2>
                    <Badge tone={tone}>{label}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-500">{tanggal(period.start_date)} – {tanggal(period.end_date)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {canPay && period.can_recalculate && (
                    <Button variant="secondary" onClick={recalculate} loading={recalculating}>Hitung ulang draf</Button>
                  )}
                  {canPay && !period.payment_blocked_reason && (
                    <Button onClick={() => setConfirming(period)} disabled={recalculating}>Catat pembayaran periode</Button>
                  )}
                  {cash && <ButtonLink to="/kas" variant="secondary">Buka Kas</ButtonLink>}
                  {canPay && period.status === 'draft' && (
                    <Button variant="dangerGhost" onClick={() => setArsip(period)} disabled={recalculating} title="Arsipkan draf payroll">
                      <Archive className="size-4" aria-hidden="true" /> Arsipkan draf
                    </Button>
                  )}
                </div>
              </div>
              <dl className="mx-5 mb-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-4">
                {[
                  ['Pekerja', `${angka(period.items.length)} orang`],
                  ['Gaji kotor', rupiah(period.items.reduce((n, i) => n + Number(i.gross_pay), 0))],
                  ['Potongan', rupiah(period.items.reduce((n, i) => n + potongan(i), 0))],
                  ['Total gaji bersih', rupiah(period.net_total)],
                ].map(([k, v], idx) => (
                  <div key={k} className="bg-white px-4 py-3">
                    <dt className="text-xs text-slate-500">{k}</dt>
                    <dd className={`mt-1 tabular-nums ${idx === 3 ? 'text-lg font-semibold text-emerald-800' : 'text-base font-medium text-slate-900'}`}>{v}</dd>
                  </div>
                ))}
              </dl>
              {cash && (
                <div className="mx-5 mb-4">
                  <Notice tone="info">Pengeluaran kas tercatat pada {tanggal(cash.transaction_date)} sebesar {rupiah(cash.amount)}.</Notice>
                </div>
              )}
              {!cash && period.payment_blocked_reason && (
                <div className="mx-5 mb-4">
                  <Notice tone="info">
                    {period.status === 'paid' ? 'Periode ditandai dibayar. Bukti pengeluaran kas belum tersedia.' : period.payment_blocked_reason}
                  </Notice>
                </div>
              )}
              {period.items.length > 0 && (
                <LocalPaged rows={period.items}>
                  {(pageRows) => (
                    <TableWrap>
                      <table className="tbl">
                        <thead>
                          <tr>
                            <th>Pekerja</th>
                            <th>Jenis</th>
                            <th className="num">Hari / unit</th>
                            <th className="num">Gaji kotor</th>
                            <th className="num">Potongan</th>
                            <th className="num">Gaji bersih</th>
                            <th className="w-0">
                              <span className="sr-only">Aksi</span>
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {pageRows.map((item) => (
                            <tr key={item.id}>
                              <td>
                                <span className="block font-medium text-slate-900">{item.full_name}</span>
                                <span className="text-xs text-slate-500">{item.employee_code}</span>
                              </td>
                              <td className="whitespace-nowrap">{labelJenis(item)}</td>
                              <td className="num whitespace-nowrap"><Ringkas item={item} /></td>
                              <td className="num">{rupiah(item.gross_pay)}</td>
                              <td className="num">
                                {potongan(item) > 0 ? <span className="text-rose-700">−{rupiah(potongan(item))}</span> : <span className="text-slate-300">–</span>}
                              </td>
                              <td className="num font-semibold">{rupiah(item.net_pay)}</td>
                              <td>
                                <Button size="sm" variant="secondary" onClick={() => setDetail({ ...item, editBon })}>
                                  <Eye className="size-3.5" aria-hidden="true" /> Detail
                                </Button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </TableWrap>
                  )}
                </LocalPaged>
              )}
            </Card>
          );
        }}
      </AsyncContent>
      {detail && (
        <DetailSlipModal
          item={detail}
          canEditBon={detail.editBon}
          onEditBon={() => {
            setBon(detail);
            setDetail(null);
          }}
          onClose={() => setDetail(null)}
        />
      )}
      {arsip && (
        <ArsipkanDialog
          jenis="payroll"
          id={arsip.id}
          judul="draf payroll"
          keterangan={arsip.period_name}
          catatan="Draf dan slip gajinya disembunyikan. Absensi dan hasil QC tidak berubah, jadi periode ini bisa dibuat ulang."
          onClose={() => setArsip(null)}
          onDone={() => {
            setArsip(null);
            onArchived?.();
          }}
        />
      )}
      {bon && (
        <BonModal
          periodId={id}
          item={bon}
          onClose={() => setBon(null)}
          onSaved={() => {
            setBon(null);
            resource.reload();
          }}
        />
      )}
      {confirming && (
        <ConfirmPeriodPayment
          period={confirming}
          onClose={() => setConfirming(null)}
          onSaved={() => {
            setConfirming(null);
            resource.reload();
          }}
        />
      )}
    </>
  );
}

/**
 * Isi bon dari halaman utama Payroll: pilih periode draf, pilih pekerja, lalu isi nominal.
 * Bon hanya bisa diisi selama periode masih draf.
 */
function IsiBonModal({ drafts, initialPeriod, onClose, onSaved }) {
  const toast = useToast();
  const [periodId, setPeriodId] = useState(initialPeriod ?? drafts[0]?.id ?? '');
  const slips = useResource(() => (periodId ? api.payrollPeriods.detail(periodId) : Promise.resolve(null)), [periodId]);
  const [itemId, setItemId] = useState('');
  const [nominal, setNominal] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const items = slips.data?.items ?? [];
  const item = items.find(({ id }) => id === itemId);
  const maksimal = item ? item.net_pay + item.cash_advance_deduction : 0;

  function pilihPekerja(id) {
    setItemId(id);
    const next = items.find((row) => row.id === id);
    setNominal(next?.cash_advance_deduction ? String(next.cash_advance_deduction) : '');
    setErrors({});
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    const amount = nominal.trim() === '' ? 0 : Number(nominal);
    const next = {};
    if (!item) next.pekerja = 'Pilih pekerja.';
    else if (!isIntInRange(String(amount), 0, maksimal)) next.nominal = `Isi 0 sampai ${rupiah(maksimal)}.`;
    setErrors(next);
    if (Object.keys(next).length) return;
    setSaving(true);
    try {
      await toast.promise(api.payrollPeriods.setCashAdvance(periodId, item.id, amount), {
        loading: 'Menyimpan bon…',
        success: amount ? `Bon ${item.full_name} tersimpan.` : `Bon ${item.full_name} dikosongkan.`,
      });
      onSaved();
    } catch {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      size="sm"
      title="Isi bon (kasbon)"
      description="Bon dipotong dari gaji pekerja pada periode payroll yang masih draf."
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={saving}>Batal</Button>
          <Button type="submit" form="isi-bon-form" loading={saving} disabled={!drafts.length}>Simpan bon</Button>
        </>
      }
    >
      {drafts.length === 0 ? (
        <Notice tone="info">Belum ada periode payroll berstatus draf. Buat draf payroll dulu.</Notice>
      ) : (
        <form id="isi-bon-form" onSubmit={save} noValidate className="space-y-4">
          <Field label="Periode payroll" htmlFor="bon-periode">
            <Select id="bon-periode" value={periodId} onChange={(e) => { setPeriodId(e.target.value); pilihPekerja(''); }}>
              {drafts.map((row) => (
                <option key={row.id} value={row.id}>{tanggal(row.start_date)} – {tanggal(row.end_date)}</option>
              ))}
            </Select>
          </Field>
          <Field label="Pekerja" htmlFor="bon-pekerja" error={errors.pekerja}>
            <Select id="bon-pekerja" value={itemId} onChange={(e) => pilihPekerja(e.target.value)} disabled={slips.loading} {...invalidProps('bon-pekerja', errors.pekerja)}>
              <option value="">{slips.loading ? 'Memuat pekerja…' : 'Pilih pekerja'}</option>
              {items.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.full_name} · {labelJenis(row)}{row.cash_advance_deduction > 0 ? ` (bon ${rupiah(row.cash_advance_deduction)})` : ''}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label="Nominal bon (Rp)"
            htmlFor="bon-nominal-baru"
            error={errors.nominal}
            hint={item ? `Maksimal ${rupiah(maksimal)}. Isi 0 untuk mengosongkan.` : 'Pilih pekerja dulu.'}
          >
            <Input id="bon-nominal-baru" type="number" inputMode="numeric" min={0} max={maksimal} step={1} value={nominal} disabled={!item} onChange={(e) => setNominal(e.target.value)} {...invalidProps('bon-nominal-baru', errors.nominal)} />
          </Field>
          {item && (
            <p className="text-sm text-slate-600">
              Gaji bersih setelah bon: <strong>{rupiah(Math.max(0, maksimal - (Number(nominal) || 0)))}</strong>
            </p>
          )}
        </form>
      )}
    </Modal>
  );
}

export function PayrollPeriods({ canPay, selected, onSelect: setSelected }) {
  const resource = useResource(api.payrollPeriods.periods, []);
  const [creating, setCreating] = useState(false);
  const [isiBon, setIsiBon] = useState(false);
  // Dinaikkan setelah bon disimpan supaya detail periode yang sedang terbuka ikut dimuat ulang.
  const [versi, setVersi] = useState(0);
  const drafts = (resource.data ?? []).filter((row) => row.status === 'draft');
  const visible = resource.loading || resource.error ? { ...resource, data: null } : resource;

  return (
    <div className="space-y-4">
      {(canPay || selected) && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {selected ? (
            <Button variant="secondary" onClick={() => { setSelected(null); resource.reload(); }}>
              <ArrowLeft className="size-4" aria-hidden="true" /> Semua periode
            </Button>
          ) : (
            <span />
          )}
          {canPay && (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" onClick={() => setIsiBon(true)} disabled={resource.loading}>
                <Wallet className="size-4" aria-hidden="true" /> Isi bon
              </Button>
              <Button onClick={() => setCreating(true)}>Buat draf payroll</Button>
            </div>
          )}
        </div>
      )}
      {isiBon && (
        <IsiBonModal
          drafts={drafts}
          initialPeriod={drafts.some(({ id }) => id === selected) ? selected : undefined}
          onClose={() => setIsiBon(false)}
          onSaved={() => {
            setIsiBon(false);
            setVersi((v) => v + 1);
            resource.reload();
          }}
        />
      )}
      {creating && (
        <CreatePayrollDraft
          onClose={() => setCreating(false)}
          onSaved={(id) => {
            setCreating(false);
            setSelected(id);
            resource.reload();
          }}
        />
      )}
      <AsyncContent resource={visible}>
        {(list) => {
          const period = selected && list.find(({ id }) => id === selected);
          if (period) {
            return (
              <PeriodDetails
                key={`${period.id}-${versi}`}
                id={period.id}
                canPay={canPay}
                onArchived={() => {
                  setSelected(null);
                  resource.reload();
                }}
              />
            );
          }
          if (list.length === 0) return <Card><EmptyState title="Belum ada rekap payroll tersimpan" /></Card>;

          return (
            <Card title="Periode payroll">
              <LocalPaged rows={list}>
                {(pageRows) => (
                  <TableWrap>
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Periode</th>
                          <th>Tanggal</th>
                          <th className="num">Pekerja</th>
                          <th className="num">Total gaji bersih</th>
                          <th>Status</th>
                          <th className="w-0">
                            <span className="sr-only">Aksi</span>
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {pageRows.map((row) => {
                          const [label, tone] = STATUS[row.status] ?? [row.status, 'neutral'];
                          return (
                            <tr key={row.id}>
                              <td className="font-medium text-slate-900">{row.period_name}</td>
                              <td className="whitespace-nowrap">{tanggal(row.start_date)} – {tanggal(row.end_date)}</td>
                              <td className="num">{angka(row.worker_count)} orang</td>
                              <td className="num font-semibold">{rupiah(row.net_total)}</td>
                              <td><Badge tone={tone}>{label}</Badge></td>
                              <td>
                                <Button size="sm" variant="secondary" onClick={() => setSelected(row.id)}>
                                  <Eye className="size-3.5" aria-hidden="true" /> Detail
                                </Button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </TableWrap>
                )}
              </LocalPaged>
            </Card>
          );
        }}
      </AsyncContent>
    </div>
  );
}
