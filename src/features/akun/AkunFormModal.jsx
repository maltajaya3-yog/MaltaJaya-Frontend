import { useState } from 'react';
import { Copy, Eye, EyeOff, Wand2 } from 'lucide-react';
import { ROLE_LABEL, ROLES } from '../../config/roles';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { cleanText } from '../../lib/validate';
import { Button, Field, Input, invalidProps, Modal, Select } from '../../components/ui';
import { checkPassword, generatePassword } from './password';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLE_OPTIONS = [ROLES.OWNER_MANAGER, ROLES.INVENTORY, ROLES.PRODUKSI, ROLES.QC];

function validateForm(form, isEdit) {
  const e = {};
  if (cleanText(form.nama, 120).length < 2) e.nama = 'Nama minimal 2 huruf.';
  if (!EMAIL_PATTERN.test(form.email.trim())) e.email = 'Format email tidak valid.';
  if (!form.role) e.role = 'Pilih role.';
  if (!isEdit || form.password) {
    const problem = checkPassword(form.password);
    if (problem) e.password = problem;
  }
  return e;
}

/** Tambah / ubah akun. Pada mode ubah, password diisi hanya bila ingin di-reset. */
export function AkunFormModal({ initial, defaultRole, isSelf, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = Boolean(initial);
  const [form, setForm] = useState(() => ({
    nama: initial?.nama ?? '',
    email: initial?.email ?? '',
    role: initial?.role ?? defaultRole ?? ROLES.INVENTORY,
    aktif: initial?.aktif ?? true,
    password: '',
  }));
  const [showPw, setShowPw] = useState(false);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  function acak() {
    setForm({ ...form, password: generatePassword() });
    setShowPw(true);
    setErrors({ ...errors, password: undefined });
  }

  async function salin() {
    try {
      await navigator.clipboard.writeText(form.password);
      toast.info('Password disalin. Berikan ke karyawan lewat jalur pribadi.');
    } catch {
      toast.error('Tidak bisa menyalin otomatis. Salin manual dari kolom password.');
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    const errs = validateForm(form, isEdit);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    const payload = { nama: form.nama, email: form.email, password: form.password || undefined };
    if (!isSelf) {
      payload.role = form.role;
      if (isEdit) payload.aktif = form.aktif;
    }
    try {
      await toast.promise(isEdit ? api.akun.update(initial.id, payload) : api.akun.create(payload), {
        loading: isEdit ? 'Menyimpan perubahan akun…' : 'Membuat akun…',
        success: isEdit ? (form.password ? 'Akun diperbarui dan password direset.' : 'Akun diperbarui.') : `Akun ${ROLE_LABEL[form.role]} dibuat.`,
      });
      onSaved();
    } catch (err) {
      if (err.details?.field) setErrors({ [err.details.field]: err.message });
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? `Ubah akun ${initial.nama}` : 'Tambah akun'}
      description={isEdit ? 'Kosongkan password bila tidak ingin mengubahnya.' : 'Karyawan login memakai email dan password ini.'}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="akun-form" loading={saving}>
            {isEdit ? 'Simpan' : 'Buat akun'}
          </Button>
        </>
      }
    >
      <form id="akun-form" onSubmit={onSubmit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Nama lengkap" htmlFor="u-nama" error={errors.nama} required className="sm:col-span-2">
          <Input id="u-nama" value={form.nama} onChange={set('nama')} maxLength={120} autoComplete="off" {...invalidProps('u-nama', errors.nama)} />
        </Field>
        <Field label="Email" htmlFor="u-email" error={errors.email} required className="sm:col-span-2">
          <Input id="u-email" type="email" inputMode="email" value={form.email} onChange={set('email')} maxLength={254} autoComplete="off" placeholder="nama@maltajaya.test" {...invalidProps('u-email', errors.email)} />
        </Field>
        <Field label="Role" htmlFor="u-role" error={errors.role} required hint={isSelf ? 'Role akun sendiri tidak bisa diubah.' : undefined}>
          <Select id="u-role" value={form.role} onChange={set('role')} disabled={isSelf}>
            {ROLE_OPTIONS.map((r) => (
              <option key={r} value={r}>
                {ROLE_LABEL[r]}
              </option>
            ))}
          </Select>
        </Field>
        {isEdit && (
          <Field label="Status" htmlFor="u-status" hint={isSelf ? 'Akun sendiri tidak bisa dinonaktifkan.' : 'Akun nonaktif tidak bisa login.'}>
            <Select id="u-status" value={form.aktif ? 'aktif' : 'nonaktif'} onChange={(e) => setForm({ ...form, aktif: e.target.value === 'aktif' })} disabled={isSelf}>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Nonaktif</option>
            </Select>
          </Field>
        )}
        <Field
          label={isEdit ? 'Password baru' : 'Password'}
          htmlFor="u-password"
          error={errors.password}
          required={!isEdit}
          hint="Min. 8 karakter, berisi huruf dan angka."
          className="sm:col-span-2"
        >
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input
                id="u-password"
                type={showPw ? 'text' : 'password'}
                value={form.password}
                onChange={set('password')}
                maxLength={72}
                autoComplete="new-password"
                placeholder={isEdit ? 'Biarkan kosong bila tidak diubah' : ''}
                className="pr-10 font-mono"
                {...invalidProps('u-password', errors.password)}
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
                aria-label={showPw ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPw ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <Button variant="secondary" onClick={acak} title="Buat password acak">
              <Wand2 className="size-4" aria-hidden="true" /> Acak
            </Button>
            {form.password && (
              <Button variant="secondary" onClick={salin} aria-label="Salin password" title="Salin password">
                <Copy className="size-4" aria-hidden="true" />
              </Button>
            )}
          </div>
        </Field>
      </form>
    </Modal>
  );
}
