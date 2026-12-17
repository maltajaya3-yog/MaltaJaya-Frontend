import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { useResource } from '../../hooks/useResource';
import { angka, rupiah, tanggal } from '../../lib/format';
import { isIntInRange } from '../../lib/validate';
import { AsyncContent, Badge, Button, ButtonLink, Card, EmptyState, Field, Input, invalidProps, LocalPaged, Modal, Notice, Select, TableWrap } from '../../components/ui';
import { api } from '../../services/api';
import { CreatePayrollDraft } from './CreatePayrollDraft';

const STATUS = {
  draft: ['Draf', 'neutral'],
  finalized: ['Siap bayar', 'info'],
  paid: ['Dibayar', 'success'],
};
// 'prodo' hanya untuk slip lama; jenis pekerja Prodo sudah dilebur ke Borongan Prodo.
const TYPES = { harian: 'Harian', borongan: 'Borongan', prodo: 'Prodo' };

function SlipBasis({ item }) {
  const source = item.source_details;
  if (!source) return '—';
  if (source.products) {
    return source.products.map(({ sku, rate, quantity }) => (
      <div key={sku}>{sku} · {angka(quantity)} unit × {rupiah(rate)}</div>
    ));
  }
  const kali = (rate) => (rate ? ` × ${rupiah(rate)}` : '');
  return (
    <>
      <div>{angka(item.days_worked)} hari × {rupiah(source.daily_rate)} = {rupiah(item.base_pay)}</div>
      {Number(item.overtime_hours) > 0 && (
        <div>Lembur {angka(item.overtime_hours)} jam{kali(source.hourly_rate)} = +{rupiah(item.overtime_pay)}</div>
      )}
      {item.craft_bonus_days > 0 && (
        <div>Premi {angka(item.craft_bonus_days)} hari{kali(source.craft_bonus_rate)} = +{rupiah(item.craft_bonus_pay)}</div>
      )}
      {item.late_minutes > 0 && (
        <div className="text-rose-700">Telat {angka(item.late_minutes)} menit = −{rupiah(item.late_deduction)}</div>
      )}
    </>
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

function PeriodDetails({ id, canPay }) {
  const toast = useToast();
  const resource = useResource(() => api.payrollPeriods.detail(id), [id]);
  const [confirming, setConfirming] = useState(null);
  const [bon, setBon] = useState(null);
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
            <Card title="Slip gaji periode">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm text-slate-500">Total gaji bersih</div>
                  <div className="text-xl font-semibold tabular-nums">{rupiah(period.net_total)}</div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={tone}>{label}</Badge>
                  {canPay && period.can_recalculate && (
                    <Button variant="secondary" onClick={recalculate} loading={recalculating}>Hitung ulang draf</Button>
                  )}
                  {canPay && !period.payment_blocked_reason && (
                    <Button onClick={() => setConfirming(period)} disabled={recalculating}>Catat pembayaran periode</Button>
                  )}
                  {cash && <ButtonLink to="/kas" variant="secondary">Buka Kas</ButtonLink>}
                </div>
              </div>
              {cash && (
                <div className="mb-4">
                  <Notice tone="info">Pengeluaran kas tercatat pada {tanggal(cash.transaction_date)} sebesar {rupiah(cash.amount)}.</Notice>
                </div>
              )}
              {!cash && period.payment_blocked_reason && (
                <div className="mb-4">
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
                            <th>Dasar hitung</th>
                            <th className="num">Bon</th>
                            <th className="num">Gaji bersih</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pageRows.map((item) => (
                            <tr key={item.id}>
                              <td>{item.full_name} <span className="text-xs text-slate-500">{item.employee_code}</span></td>
                              <td>{TYPES[item.payroll_type]}</td>
                              <td className="text-xs"><SlipBasis item={item} /></td>
                              <td className="num whitespace-nowrap">
                                {item.cash_advance_deduction > 0 ? <span className="text-rose-700">−{rupiah(item.cash_advance_deduction)}</span> : <span className="text-slate-300">–</span>}
                                {editBon && (
                                  <Button size="sm" variant="ghost" className="ml-1" onClick={() => setBon(item)} aria-label={`Ubah bon ${item.full_name}`}>
                                    <Pencil className="size-3.5" aria-hidden="true" />
                                  </Button>
                                )}
                              </td>
                              <td className="num">{rupiah(item.net_pay)}</td>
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

export function PayrollPeriods({ canPay }) {
  const resource = useResource(api.payrollPeriods.periods, []);
  const [selected, setSelected] = useState(null);
  const [creating, setCreating] = useState(false);
  const visible = resource.loading || resource.error ? { ...resource, data: null } : resource;

  return (
    <div className="space-y-4">
      {canPay && (
        <div className="flex justify-end">
          <Button onClick={() => setCreating(true)}>Buat draf payroll</Button>
        </div>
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
          const period = list.find(({ id }) => id === selected) ?? list[0];
          if (!period) return <Card><EmptyState title="Belum ada rekap payroll tersimpan" /></Card>;

          return (
            <div className="space-y-4">
              <div className="max-w-sm">
                <Field label="Periode payroll" htmlFor="payroll-period">
                  <Select id="payroll-period" value={period.id} onChange={(event) => setSelected(event.target.value)}>
                    {list.map((row) => (
                      <option key={row.id} value={row.id}>{row.period_name} · {tanggal(row.start_date)} – {tanggal(row.end_date)}</option>
                    ))}
                  </Select>
                </Field>
              </div>
              <PeriodDetails key={period.id} id={period.id} canPay={canPay} />
            </div>
          );
        }}
      </AsyncContent>
    </div>
  );
}
