import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { cleanText } from '../../lib/validate';
import { Button, Field, Input, invalidProps, Modal } from '../../components/ui';

/**
 * Konfirmasi arsipkan (soft delete) dengan alasan wajib. Data disembunyikan dari menu, bisa dipulihkan
 * dari halaman Arsip, dan dihapus permanen otomatis setelah masa simpan bila tidak punya riwayat.
 * jenis: customer | batch | payroll | employee.
 */
export function ArsipkanDialog({ jenis, id, judul, keterangan, catatan, labelAksi = 'Arsipkan', onClose, onDone }) {
  const toast = useToast();
  const [alasan, setAlasan] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    e.stopPropagation(); // dialog bisa dibuka dari dalam form lain (mis. form nota)
    if (saving) return;
    if (cleanText(alasan, 200).length < 3) {
      setError('Alasan wajib diisi (min. 3 huruf) agar bisa ditelusuri.');
      return;
    }
    setSaving(true);
    try {
      await toast.promise(api.arsip.arsipkan(jenis, id, alasan), {
        loading: 'Mengarsipkan…',
        success: `${judul} ${{ Batalkan: 'dibatalkan', Hapus: 'dihapus' }[labelAksi] ?? 'diarsipkan'}.`,
      });
      onDone();
    } catch {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      size="sm"
      title={`${labelAksi} ${judul}?`}
      description={keterangan}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="arsipkan-form" variant="danger" loading={saving}>
            Ya, {labelAksi.toLowerCase()}
          </Button>
        </>
      }
    >
      <form id="arsipkan-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {catatan && <p className="text-sm text-slate-700">{catatan}</p>}
        <Field label="Alasan" htmlFor="arsip-alasan" error={error} required>
          <Input
            id="arsip-alasan"
            value={alasan}
            autoFocus
            maxLength={200}
            placeholder="Mis. salah input"
            onChange={(e) => {
              setAlasan(e.target.value);
              setError('');
            }}
            {...invalidProps('arsip-alasan', error)}
          />
        </Field>
        <p className="text-xs text-slate-500">
          Data masuk ke menu Arsip dan bisa dipulihkan. Setelah masa simpan arsip lewat, data dihapus permanen otomatis bila tidak punya riwayat transaksi.
        </p>
      </form>
    </Modal>
  );
}
