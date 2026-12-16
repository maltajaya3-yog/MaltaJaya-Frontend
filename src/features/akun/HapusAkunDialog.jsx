import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { Button, Modal } from '../../components/ui';
import { RoleBadge } from './RoleBadge';

/**
 * Konfirmasi hapus akun. Server menghapus permanen bila akun belum punya aktivitas;
 * bila sudah (mis. pernah mencatat mutasi stok), akun dinonaktifkan agar riwayatnya tetap utuh.
 */
export function HapusAkunDialog({ akun, onClose, onDone }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  async function onConfirm() {
    setBusy(true);
    try {
      const res = await api.akun.remove(akun.id);
      if (res?.mode === 'deactivated') {
        toast.info(`${akun.nama} punya riwayat aktivitas, jadi akunnya dinonaktifkan (tidak bisa login).`);
      } else {
        toast.success(`Akun ${akun.nama} dihapus.`);
      }
      onDone();
    } catch (err) {
      toast.error(err.message);
      setBusy(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title="Hapus akun?"
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={busy}>
            Batal
          </Button>
          <Button variant="danger" onClick={onConfirm} loading={busy}>
            Ya, hapus
          </Button>
        </>
      }
    >
      <div className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-slate-900">{akun.nama}</p>
          <p className="truncate text-xs text-slate-500">{akun.email}</p>
        </div>
        <RoleBadge role={akun.role} />
      </div>
      <p className="mt-3 text-sm text-slate-600">Akun ini tidak bisa login lagi. Bila akun sudah pernah mencatat data (mis. mutasi stok), akun hanya dinonaktifkan agar riwayatnya tetap utuh.</p>
    </Modal>
  );
}
