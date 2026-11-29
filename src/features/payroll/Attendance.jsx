import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useResource } from '../../hooks/useResource';
import { isValidISODate } from '../../lib/date';
import { angka, tanggal } from '../../lib/format';
import { AsyncContent, Button, Card, EmptyState, Field, Input, Modal, Notice, Select, TableWrap } from '../../components/ui';
import { api } from '../../services/api';

function AttendanceForm({ date, employees, entry, onClose, onChanged }) {
  const toast = useToast();
  const [form, setForm] = useState({
    employee_id: entry?.employee_id ?? '',
    work_day_credit: entry?.work_day_credit ?? '1',
    overtime_hours: entry?.overtime_hours ?? '0',
    late_minutes: entry?.late_minutes ?? '0',
    craft_bonus_eligible: entry?.craft_bonus_eligible ?? false,
    notes: entry?.notes ?? '',
  });
  const [saving, setSaving] = useState(false);
  const close = () => { if (!saving) onClose(); };

  function change(event) {
    const { name, type, checked, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: type === 'checkbox' ? checked : value }));
  }

  async function save(event) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    const { employee_id, ...values } = form;
    const input = {
      ...values,
      work_day_credit: Number(values.work_day_credit),
      overtime_hours: Number(values.overtime_hours),
      late_minutes: Number(values.late_minutes),
    };

    try {
      await toast.promise(entry
        ? api.attendance.correct(entry.id, { ...input, revision: entry.revision })
        : api.attendance.create({ ...input, employee_id, attendance_date: date }), {
        loading: 'Menyimpan absensi…',
        success: 'Absensi tersimpan.',
      });
      onChanged();
    } catch (error) {
      if (error.status === 409) onChanged();
      else setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={close}
      title={entry ? 'Koreksi absensi' : 'Tambah absensi'}
      description={entry ? `${entry.full_name} · ${tanggal(date)}` : tanggal(date)}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={saving}>Batal</Button>
          <Button type="submit" form="attendance-form" loading={saving}>Simpan absensi</Button>
        </>
      }
    >
      <form id="attendance-form" onSubmit={save} className="grid gap-4 sm:grid-cols-2">
        {!entry && (
          <Field label="Karyawan" htmlFor="attendance-employee" className="sm:col-span-2" required>
            <Select id="attendance-employee" name="employee_id" required value={form.employee_id} onChange={change}>
              <option value="">Pilih karyawan</option>
              {employees.map((employee) => (
                <option key={employee.id} value={employee.id}>{employee.full_name} · {employee.employee_code}</option>
              ))}
            </Select>
          </Field>
        )}
        <Field label="Kredit hari" htmlFor="attendance-days" required>
          <Input id="attendance-days" name="work_day_credit" type="number" min={0} max={99.99} step={0.01} required value={form.work_day_credit} onChange={change} />
        </Field>
        <Field label="Jam lembur" htmlFor="attendance-overtime" required>
          <Input id="attendance-overtime" name="overtime_hours" type="number" min={0} max={999.99} step={0.01} required value={form.overtime_hours} onChange={change} />
        </Field>
        <Field label="Menit telat" htmlFor="attendance-late" required>
          <Input id="attendance-late" name="late_minutes" type="number" min={0} max={2147483647} step={1} required value={form.late_minutes} onChange={change} />
        </Field>
        <label className="flex items-center gap-2 pt-6 text-sm text-slate-700">
          <input type="checkbox" name="craft_bonus_eligible" checked={form.craft_bonus_eligible} onChange={change} />
          Berhak premi
        </label>
        <Field label="Catatan" htmlFor="attendance-note" className="sm:col-span-2">
          <Input id="attendance-note" name="notes" maxLength={255} value={form.notes} onChange={change} />
        </Field>
        {(Number(form.overtime_hours) > 0 || Number(form.late_minutes) > 0 || form.craft_bonus_eligible) && (
          <div className="sm:col-span-2"><Notice tone="info">Draf payroll menunggu aturan perhitungan untuk lembur, telat, dan premi.</Notice></div>
        )}
      </form>
    </Modal>
  );
}

function AttendanceDay({ date, canEdit }) {
  const resource = useResource(() => Promise.all([api.attendance.day(date), api.attendance.employees()]), [date]);
  const [form, setForm] = useState(null);
  const visible = resource.loading || resource.error ? { ...resource, data: null } : resource;

  return (
    <AsyncContent resource={visible}>
      {([day, roster]) => {
        const editable = canEdit && !day.is_locked;
        const recorded = new Set(day.entries.map((entry) => entry.employee_id));
        const available = roster.filter((employee) => !recorded.has(employee.id));

        return (
          <div className="space-y-4">
            {day.is_locked && <Notice tone="info">Periode payroll untuk tanggal ini sudah dibayar. Absensi terkunci.</Notice>}
            <Card
              title="Absensi karyawan harian"
              actions={editable && available.length > 0 ? <Button onClick={() => setForm({ entry: null })}>Tambah absensi</Button> : null}
            >
              {!day.entries.length ? (
                <EmptyState title={roster.length ? 'Belum ada absensi pada tanggal ini' : 'Belum ada karyawan harian aktif di master'} />
              ) : (
                <TableWrap>
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Karyawan</th>
                        <th className="num">Kredit hari</th>
                        <th className="num">Jam lembur</th>
                        <th className="num">Menit telat</th>
                        <th>Premi</th>
                        {editable && <th aria-label="Aksi" className="w-0" />}
                      </tr>
                    </thead>
                    <tbody>
                      {day.entries.map((entry) => (
                        <tr key={entry.id}>
                          <td>
                            <span className="font-medium">{entry.full_name}</span>
                            <span className="ml-1 text-xs text-slate-500">{entry.employee_code}</span>
                            {entry.notes && <div className="text-xs text-slate-500">{entry.notes}</div>}
                          </td>
                          <td className="num">{angka(entry.work_day_credit)}</td>
                          <td className="num">{angka(entry.overtime_hours)}</td>
                          <td className="num">{angka(entry.late_minutes)}</td>
                          <td>{entry.craft_bonus_eligible ? 'Ya' : '—'}</td>
                          {editable && (
                            <td><Button variant="secondary" size="sm" onClick={() => setForm({ entry })}>Koreksi</Button></td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableWrap>
              )}
            </Card>
            {editable && form && (
              <AttendanceForm
                date={date}
                entry={form.entry}
                employees={available}
                onClose={() => setForm(null)}
                onChanged={() => {
                  setForm(null);
                  resource.reload();
                }}
              />
            )}
          </div>
        );
      }}
    </AsyncContent>
  );
}

export function Attendance({ canEdit }) {
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Jakarta' }).format();
  const [date, setDate] = useState(today);

  return (
    <div className="space-y-4">
      <div className="max-w-xs">
        <Field label="Tanggal absensi" htmlFor="attendance-date">
          <Input id="attendance-date" type="date" max={today} value={date} onChange={(event) => setDate(event.target.value)} />
        </Field>
      </div>
      {isValidISODate(date) && date <= today && <AttendanceDay key={date} date={date} canEdit={canEdit} />}
    </div>
  );
}
