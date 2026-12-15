import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { addDays, isValidISODate } from '../../lib/date';
import { tanggal } from '../../lib/format';
import { Button, Field, Input, Modal } from '../../components/ui';
import { api } from '../../services/api';

export function CreatePayrollDraft({ onClose, onSaved }) {
  const toast = useToast();
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format();
  const maxStart = addDays(today, -14);
  const [start, setStart] = useState('');
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [saving, setSaving] = useState(false);
  const end = isValidISODate(start) ? addDays(start, 13) : null;
  const close = () => { if (!saving) onClose(); };

  async function submit(event) {
    event.preventDefault();
    if (saving || !end || start > maxStart) return;
    setSaving(true);
    try {
      const period = await toast.promise(api.payrollPeriods.createDraft({ requestId, start, end }), {
        loading: 'Menghitung slip gaji…',
        success: 'Draf payroll tersimpan.',
      });
      onSaved(period.id);
    } catch {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={close}
      title="Buat draf payroll"
      description="Pilih awal periode 14 hari yang sudah berakhir."
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={close} disabled={saving}>Batal</Button>
          <Button type="submit" form="payroll-draft-form" loading={saving} disabled={!end || start > maxStart}>Buat draf</Button>
        </>
      }
    >
      <form id="payroll-draft-form" onSubmit={submit} className="space-y-3">
        <Field label="Tanggal mulai periode" htmlFor="payroll-draft-start" required>
          <Input
            id="payroll-draft-start"
            type="date"
            value={start}
            max={maxStart}
            disabled={saving}
            onChange={(event) => {
              setStart(event.target.value);
              setRequestId(crypto.randomUUID());
            }}
          />
        </Field>
        {end && <p className="text-sm text-slate-600">Tanggal selesai {tanggal(end)}</p>}
      </form>
    </Modal>
  );
}
