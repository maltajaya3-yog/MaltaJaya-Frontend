import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { addDays, parseISO } from '../../lib/date';
import { tanggal } from '../../lib/format';
import { Button, Field, Modal, Select } from '../../components/ui';
import { api } from '../../services/api';

// Minggu premi Studio Malta Sabtu–Jumat, jadi periode 14 hari selalu Sabtu sampai Jumat minggu berikutnya.
const JUMLAH_PILIHAN = 12;

/** Sabtu awal untuk periode 14 hari yang sudah berakhir sebelum hari ini, terbaru dulu. */
function pilihanAwalPeriode(today) {
  const kemarin = addDays(today, -1);
  // Jumat terakhir yang sudah lewat (getDay: Jumat = 5).
  const jumat = addDays(kemarin, -((parseISO(kemarin).getDay() + 2) % 7));
  const sabtuTerakhir = addDays(jumat, -13);
  return Array.from({ length: JUMLAH_PILIHAN }, (_, i) => addDays(sabtuTerakhir, -7 * i));
}

export function CreatePayrollDraft({ onClose, onSaved }) {
  const toast = useToast();
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format();
  const [pilihan] = useState(() => pilihanAwalPeriode(today));
  const [start, setStart] = useState('');
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [saving, setSaving] = useState(false);
  const end = start ? addDays(start, 13) : null;
  const close = () => { if (!saving) onClose(); };

  async function submit(event) {
    event.preventDefault();
    if (saving || !end) return;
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
      description="Periode 14 hari, mulai Sabtu dan selesai Jumat, yang sudah berakhir."
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={close} disabled={saving}>Batal</Button>
          <Button type="submit" form="payroll-draft-form" loading={saving} disabled={!end}>Buat draf</Button>
        </>
      }
    >
      <form id="payroll-draft-form" onSubmit={submit} className="space-y-3">
        <Field label="Periode" htmlFor="payroll-draft-start" required hint="Premi kerajinan dihitung per minggu Sabtu–Jumat di dalam periode ini.">
          <Select
            id="payroll-draft-start"
            value={start}
            disabled={saving}
            onChange={(event) => {
              setStart(event.target.value);
              setRequestId(crypto.randomUUID());
            }}
          >
            <option value="">Pilih periode…</option>
            {pilihan.map((sabtu) => (
              <option key={sabtu} value={sabtu}>Sabtu {tanggal(sabtu)} – Jumat {tanggal(addDays(sabtu, 13))}</option>
            ))}
          </Select>
        </Field>
      </form>
    </Modal>
  );
}
