import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { angka } from '../../lib/format';
import { cleanText } from '../../lib/validate';
import { Button, Field, Input, invalidProps, Modal } from '../../components/ui';

/**
 * Konfirmasi hapus dengan alasan wajib. Produk diarsipkan di server dan tercatat di tab
 * "Riwayat hapus" (siapa, kapan, alasan), sehingga bisa ditelusuri dan dipulihkan.
 */
export function HapusPatungDialog({ patung, onClose, onDeleted }) {
  const toast = useToast();
  const [alasan, setAlasan] = useState('');
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (cleanText(alasan, 200).length < 3) {
      setError('Alasan wajib diisi (min. 3 huruf) agar bisa ditelusuri.');
      return;
    }
    setDeleting(true);
    try {
      await toast.promise(api.patung.remove(patung.id, alasan), {
        loading: 'Menghapus patung…',
        success: `${patung.kode} dihapus. Lihat di tab Riwayat hapus.`,
      });
      onDeleted();
    } catch (err) {
      if (err.details?.field === 'alasan') setError(err.message);
      setDeleting(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={`Hapus ${patung.kode}?`}
      description={`${patung.nama} ${patung.ukuran}`}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={deleting}>
            Batal
          </Button>
          <Button type="submit" form="hapus-form" variant="danger" loading={deleting}>
            Ya, hapus
          </Button>
        </>
      }
    >
      <form id="hapus-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <p className="text-sm text-slate-700">Patung ini tidak akan muncul lagi di daftar stok dan tidak bisa dipilih di nota baru.</p>
        {patung.saldoAwalTerverifikasi && patung.stok > 0 && (
          <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            Masih ada stok <strong>{angka(patung.stok)} unit</strong>. Jumlah ini ikut tercatat di riwayat hapus.
          </p>
        )}
        <Field label="Alasan hapus" htmlFor="h-alasan" error={error} required>
          <Input
            id="h-alasan"
            value={alasan}
            onChange={(e) => {
              setAlasan(e.target.value);
              setError('');
            }}
            maxLength={200}
            placeholder="Mis. produk tidak diproduksi lagi"
            {...invalidProps('h-alasan', error)}
          />
        </Field>
        <p className="text-xs text-slate-500">Riwayat mutasi dan nota lama tetap tersimpan. Produk bisa dipulihkan dari tab Riwayat hapus.</p>
      </form>
    </Modal>
  );
}
