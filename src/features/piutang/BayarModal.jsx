import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { isValidISODate, todayISO } from '../../lib/date';
import { rupiah } from '../../lib/format';
import { isIntInRange } from '../../lib/validate';
import { Button, Field, Input, invalidProps, Modal, Select } from '../../components/ui';
import { api } from '../../services/api';

export function BayarModal({ nota, namaToko, onClose, onSaved }) {
  const toast = useToast();
  const today = todayISO();
  const [requestId] = useState(() => crypto.randomUUID());
  const [form, setForm] = useState({ jumlah: String(nota.sisa), tanggal: today, metode: '', catatan: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const close = () => {
    if (!saving) onClose();
  };

  async function onSubmit(event) {
    event.preventDefault();
    if (saving) return;
    const nextErrors = {};
    if (!isIntInRange(form.jumlah, 1, nota.sisa)) nextErrors.jumlah = `Isi Rp1 sampai ${rupiah(nota.sisa)}.`;
    if (!isValidISODate(form.tanggal)) nextErrors.tanggal = 'Isi tanggal pembayaran yang valid.';
    else if (form.tanggal < nota.tanggal || form.tanggal > today) nextErrors.tanggal = 'Tanggal harus antara tanggal nota dan hari ini.';
    if (!form.metode) nextErrors.metode = 'Pilih metode pembayaran.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      await toast.promise(api.piutang.bayar({ ...form, notaId: nota.id, requestId, jumlah: Number(form.jumlah) }), {
        loading: 'Mencatat pembayaran…',
        success: 'Pembayaran tersimpan sebagai kredit piutang dan pemasukan kas.',
      });
      onSaved();
    } catch (error) {
      const fields = error.details?.fields ?? [];
      const qtyError = fields.find((field) => field.field === 'amount');
      if (qtyError) setErrors({ jumlah: qtyError.message });
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={close}
      size="sm"
      title="Catat pembayaran"
      description={`${nota.no} · ${namaToko}`}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={saving}>Batal</Button>
          <Button type="submit" form="bayar-form" loading={saving}>Simpan pembayaran</Button>
        </>
      }
    >
      <form id="bayar-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="flex justify-between rounded-md bg-slate-50 px-3 py-2 text-sm">
          <span className="text-slate-500">Sisa tagihan</span>
          <span className="font-semibold tabular-nums">{rupiah(nota.sisa)}</span>
        </div>
        <Field label="Jumlah dibayar (Rp)" htmlFor="p-jumlah" error={errors.jumlah} required>
          <Input id="p-jumlah" type="number" inputMode="numeric" min={1} max={nota.sisa} value={form.jumlah} onChange={(e) => setForm({ ...form, jumlah: e.target.value })} {...invalidProps('p-jumlah', errors.jumlah)} />
        </Field>
        <Field label="Tanggal bayar" htmlFor="p-tanggal" error={errors.tanggal} required>
          <Input id="p-tanggal" type="date" min={nota.tanggal} max={today} value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} {...invalidProps('p-tanggal', errors.tanggal)} />
        </Field>
        <Field label="Metode pembayaran" htmlFor="p-metode" error={errors.metode} required>
          <Select id="p-metode" value={form.metode} onChange={(e) => setForm({ ...form, metode: e.target.value })} {...invalidProps('p-metode', errors.metode)}>
            <option value="">Pilih metode…</option>
            <option value="tunai">Tunai</option>
            <option value="transfer_bca">Transfer BCA</option>
            <option value="transfer_lain">Transfer bank lain</option>
            <option value="lainnya">Lainnya</option>
          </Select>
        </Field>
        <Field label="Catatan" htmlFor="p-catatan">
          <Input id="p-catatan" value={form.catatan} maxLength={120} onChange={(e) => setForm({ ...form, catatan: e.target.value })} />
        </Field>
      </form>
    </Modal>
  );
}
