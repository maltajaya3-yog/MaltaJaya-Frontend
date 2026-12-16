import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { angka } from '../../lib/format';
import { cleanText, isIntInRange } from '../../lib/validate';
import { Button, Field, Input, invalidProps, Modal } from '../../components/ui';

/** Stok opname: isi jumlah fisik; selisihnya dicatat server sebagai mutasi penyesuaian. */
export function AdjustModal({ patung, onClose, onSaved }) {
  const toast = useToast();
  const isInitial = !patung.saldoAwalTerverifikasi;
  const [stokFisik, setStokFisik] = useState(isInitial ? '' : String(patung.stok));
  const [alasan, setAlasan] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const selisih = isIntInRange(stokFisik, 0, 100_000) ? Number(stokFisik) - patung.stok : null;

  async function onSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!isIntInRange(stokFisik, 0, 100_000)) errs.stokFisik = 'Isi jumlah fisik (0 atau lebih).';
    else if (!isInitial && selisih === 0) errs.stokFisik = 'Sama dengan stok sistem.';
    if (cleanText(alasan, 120).length < 3) errs.alasan = 'Alasan wajib diisi (min. 3 huruf) agar bisa ditelusuri.';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const save = isInitial ? api.patung.initialize : api.patung.adjust;
      await toast.promise(save(patung.id, { stokFisik: Number(stokFisik), alasan }), {
        loading: 'Menyesuaikan stok…',
        success: isInitial ? 'Saldo awal terverifikasi.' : 'Stok disesuaikan dan tercatat di riwayat mutasi.',
      });
      onSaved();
    } catch {
      // pesan sudah ditampilkan oleh toast
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={isInitial ? 'Verifikasi saldo awal' : 'Penyesuaian stok'}
      description={`${patung.kode} · ${patung.nama} ${patung.ukuran}`}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="adjust-form" loading={saving}>
            {isInitial ? 'Simpan saldo awal' : 'Simpan penyesuaian'}
          </Button>
        </>
      }
    >
      <form id="adjust-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="flex justify-between rounded-md bg-slate-50 px-3 py-2 text-sm">
          <span className="text-slate-500">Stok di sistem</span>
          <span className="font-semibold tabular-nums">{isInitial ? 'Belum ada saldo awal' : angka(patung.stok)}</span>
        </div>
        <Field label="Jumlah fisik di gudang" htmlFor="a-fisik" error={errors.stokFisik} hint={!isInitial && selisih ? `Selisih ${selisih > 0 ? '+' : ''}${selisih}` : undefined} required>
          <Input id="a-fisik" type="number" inputMode="numeric" min={0} value={stokFisik} onChange={(e) => setStokFisik(e.target.value)} {...invalidProps('a-fisik', errors.stokFisik)} />
        </Field>
        <Field label="Alasan" htmlFor="a-alasan" error={errors.alasan} required>
          <Input id="a-alasan" value={alasan} onChange={(e) => setAlasan(e.target.value)} maxLength={120} placeholder="Mis. hasil hitung ulang rak B" {...invalidProps('a-alasan', errors.alasan)} />
        </Field>
      </form>
    </Modal>
  );
}
