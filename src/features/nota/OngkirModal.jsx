import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { api } from '../../services/api';
import { isIntInRange } from '../../lib/validate';
import { rupiah } from '../../lib/format';
import { Button, Field, Input, invalidProps, Modal, Select } from '../../components/ui';

/**
 * Catat/ubah ongkir setelah barang dikirim. Ongkir tidak dicetak di nota dan selalu
 * masuk piutang pelanggan; pembeli umum didaftarkan otomatis sebagai pelanggan.
 */
export function OngkirModal({ nota, onClose, onSaved }) {
  const toast = useToast();
  const ubah = nota.ongkir > 0;
  const [nilai, setNilai] = useState(ubah ? String(nota.ongkir) : '');
  const [jenis, setJenis] = useState('perorangan');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const umum = !nota.toko;

  async function onSubmit(e) {
    e.preventDefault();
    if (saving) return;
    const min = ubah ? 0 : 1;
    if (!isIntInRange(nilai, min, 1_000_000_000)) {
      setError(ubah ? 'Isi ongkir 0 atau lebih (0 = hapus ongkir).' : 'Isi ongkir lebih dari 0.');
      return;
    }
    setSaving(true);
    try {
      await toast.promise(api.nota.catatOngkir(nota.id, Number(nilai), umum ? jenis : undefined), {
        loading: 'Mencatat ongkir…',
        success: Number(nilai) > 0 ? `Ongkir ${rupiah(Number(nilai))} masuk piutang ${nota.pembeli}.` : 'Ongkir dihapus.',
      });
      onSaved();
    } catch {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={() => !saving && onClose()}
      size="sm"
      title={`${ubah ? 'Ubah' : 'Catat'} ongkir ${nota.no}`}
      description={`Pembeli: ${nota.pembeli}. Ongkir tidak dicetak di nota dan masuk piutang pembeli.`}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="ongkir-form" loading={saving}>
            Simpan ongkir
          </Button>
        </>
      }
    >
      <form id="ongkir-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <Field label="Ongkir (Rp)" htmlFor="ongkir-nilai" error={error} required hint={ubah ? 'Isi 0 untuk menghapus ongkir.' : undefined}>
          <Input
            id="ongkir-nilai"
            type="number"
            inputMode="numeric"
            min={0}
            step={1}
            autoFocus
            placeholder="Mis. 25000"
            value={nilai}
            onChange={(e) => {
              setNilai(e.target.value);
              setError('');
            }}
            {...invalidProps('ongkir-nilai', error)}
          />
        </Field>
        {umum && (
          <Field label="Jenis pembeli" htmlFor="ongkir-jenis" hint="Pembeli umum didaftarkan otomatis sebagai pelanggan agar ongkirnya bisa ditagih.">
            <Select id="ongkir-jenis" value={jenis} onChange={(e) => setJenis(e.target.value)}>
              <option value="perorangan">Perorangan</option>
              <option value="gereja">Gereja</option>
            </Select>
          </Field>
        )}
      </form>
    </Modal>
  );
}
