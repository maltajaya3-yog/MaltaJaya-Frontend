import { useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useResource } from '../../hooks/useResource';
import { isValidISODate } from '../../lib/date';
import { angka, tanggal } from '../../lib/format';
import { AsyncContent, Badge, Button, Card, EmptyState, Field, Input, LocalPaged, Modal, Notice, Select, TableWrap } from '../../components/ui';
import { api } from '../../services/api';

// Sama dengan backend (CRAFT_BONUS_LATE_TOLERANCE_MINUTES): telat lebih dari ini (0 = telat 1 menit pun)
// menghanguskan premi seminggu (Sabtu–Jumat) karyawan itu.
const TOLERANSI_TELAT_PREMI = 0;
const dapatPremi = (entry) => entry.craft_bonus_eligible && Number(entry.work_day_credit) > 0
  && Number(entry.late_minutes) <= TOLERANSI_TELAT_PREMI;

function AttendanceForm({ date, employees, entry, onClose, onChanged }) {
  const toast = useToast();
  const [form, setForm] = useState({
    employee_id: entry?.employee_id ?? '',
    work_day_credit: entry?.work_day_credit ?? '1',
    overtime_hours: entry?.overtime_hours ?? '0',
    late_minutes: entry?.late_minutes ?? '0',
    craft_bonus_eligible: entry?.craft_bonus_eligible ?? true,
    notes: entry?.notes ?? '',
  });
  const [saving, setSaving] = useState(false);
  const close = () => { if (!saving) onClose(); };

  function change(event) {
    const { name, type, checked, value } = event.target;
    setForm((previous) => {
      const next = { ...previous, [name]: type === 'checkbox' ? checked : value };
      if (name === 'late_minutes' && Number(value) > TOLERANSI_TELAT_PREMI) next.craft_bonus_eligible = false;
      return next;
    });
  }
  const premiGugur = Number(form.late_minutes) > TOLERANSI_TELAT_PREMI || Number(form.work_day_credit) <= 0;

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
      title={entry ? 'Ubah absensi' : 'Tambah absensi'}
      description={entry ? `${entry.full_name} · ${tanggal(date)}` : tanggal(date)}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={close} disabled={saving}>Batal</Button>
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
          <input type="checkbox" name="craft_bonus_eligible" checked={form.craft_bonus_eligible && !premiGugur} disabled={premiGugur} onChange={change} />
          Berhak premi
        </label>
        <Field label="Catatan" htmlFor="attendance-note" className="sm:col-span-2">
          <Input id="attendance-note" name="notes" maxLength={255} value={form.notes} onChange={change} />
        </Field>
        <div className="sm:col-span-2">
          <Notice tone="info">
            Lembur = jam × tarif lembur per jam. Potongan telat = menit × (tarif lembur per jam ÷ 60).
            Premi kerajinan dihitung per minggu Sabtu–Jumat: premi per hari × hari masuk yang dicentang. Telat 1 menit,
            tidak masuk, atau pulang lebih awal dari jam kerja studio hari itu menghanguskan premi seminggu itu (setengah hari
            yang memang dari studio tidak menghanguskan); minggu lainnya tetap dihitung.
          </Notice>
        </div>
      </form>
    </Modal>
  );
}

function DeleteAttendance({ entry, date, onClose, onDeleted }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  async function confirm() {
    setSaving(true);
    try {
      await toast.promise(api.attendance.remove(entry.id), { loading: 'Menghapus absensi…', success: 'Absensi dihapus.' });
      onDeleted();
    } catch {
      setSaving(false);
    }
  }
  return (
    <Modal
      open
      size="sm"
      onClose={() => !saving && onClose()}
      title="Hapus absensi?"
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={saving}>Batal</Button>
          <Button variant="danger" onClick={confirm} loading={saving}>Hapus</Button>
        </>
      }
    >
      <p className="text-sm text-slate-700">
        <strong>{entry.full_name}</strong> · {tanggal(date)} · {angka(entry.work_day_credit)} hari
      </p>
      <p className="mt-2 text-xs text-slate-500">Kalau periode ini sudah punya draf payroll, klik “Hitung ulang draf” setelah menghapus.</p>
    </Modal>
  );
}

function AttendanceDay({ date, canEdit }) {
  const resource = useResource(() => Promise.all([api.attendance.day(date), api.attendance.employees()]), [date]);
  const [form, setForm] = useState(null);
  const [deleting, setDeleting] = useState(null);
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
              actions={
                editable ? (
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-slate-500">
                      {day.entries.length} dari {roster.length} karyawan harian tercatat
                    </span>
                    <Button
                      size="sm"
                      onClick={() => setForm({ entry: null })}
                      disabled={available.length === 0}
                      title={available.length === 0 ? 'Semua karyawan harian aktif sudah diabsen pada tanggal ini' : undefined}
                    >
                      <Plus className="size-4" aria-hidden="true" /> Tambah absensi
                    </Button>
                  </div>
                ) : null
              }
            >
              {!day.entries.length ? (
                <EmptyState title={roster.length ? 'Belum ada absensi pada tanggal ini' : 'Belum ada karyawan harian aktif di master'} />
              ) : (
                <LocalPaged rows={day.entries}>
                  {(pageRows) => (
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
                          {pageRows.map((entry) => (
                            <tr key={entry.id}>
                              <td>
                                <span className="font-medium">{entry.full_name}</span>
                                <span className="ml-1 text-xs text-slate-500">{entry.employee_code}</span>
                                {entry.notes && <div className="text-xs text-slate-500">{entry.notes}</div>}
                              </td>
                              <td className="num">{angka(entry.work_day_credit)}</td>
                              <td className="num">{angka(entry.overtime_hours)}</td>
                              <td className="num">{angka(entry.late_minutes)}</td>
                              <td>{dapatPremi(entry) ? <Badge tone="success">Ya</Badge> : <span className="text-slate-300">–</span>}</td>
                              {editable && (
                                <td>
                              <div className="flex justify-end gap-1">
                                <Button variant="ghost" size="sm" onClick={() => setForm({ entry })} aria-label={`Ubah absensi ${entry.full_name}`} title="Ubah">
                                  <Pencil className="size-3.5" aria-hidden="true" />
                                </Button>
                                <Button variant="dangerGhost" size="sm" onClick={() => setDeleting(entry)} aria-label={`Hapus absensi ${entry.full_name}`} title="Hapus">
                                  <Trash2 className="size-3.5" aria-hidden="true" />
                                </Button>
                              </div>
                            </td>
                              )}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </TableWrap>
                  )}
                </LocalPaged>
              )}
            </Card>
            {editable && deleting && (
              <DeleteAttendance
                entry={deleting}
                date={date}
                onClose={() => setDeleting(null)}
                onDeleted={() => {
                  setDeleting(null);
                  resource.reload();
                }}
              />
            )}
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
