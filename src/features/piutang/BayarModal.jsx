import { useState } from 'react';
import { useToast } from '../../context/ToastContext';
import { useResource } from '../../hooks/useResource';
import { isValidISODate, todayISO } from '../../lib/date';
import { rupiah, tanggal } from '../../lib/format';
import { isIntInRange } from '../../lib/validate';
import { Button, Field, Input, invalidProps, Loading, Modal, Select } from '../../components/ui';
import { api } from '../../services/api';

const byDue = (a, b) => (a.jatuhTempo ?? '9999').localeCompare(b.jatuhTempo ?? '9999') || a.tanggal.localeCompare(b.tanggal);

/**
 * Catat pembayaran piutang.
 * - `tokoList` (opsional): daftar { id, nama, sisa } untuk memilih toko langsung dari halaman Piutang.
 * - `tokoId`: toko awal. `notaId`: nota awal (mis. dari halaman detail).
 * Nota terbuka dimuat dari buku piutang toko; default nota dengan jatuh tempo paling awal.
 */
export function BayarModal({ tokoList, tokoId: initialTokoId = '', notaId: initialNotaId = '', onClose, onSaved }) {
  const toast = useToast();
  const today = todayISO();
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [tokoId, setTokoId] = useState(initialTokoId);
  const [pilihanNota, setPilihanNota] = useState({ tokoId: initialTokoId, id: initialNotaId });
  const [form, setForm] = useState({ jumlah: '', tanggal: today, metode: '', catatan: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const ledger = useResource(() => (tokoId ? api.piutang.ledger(tokoId) : Promise.resolve(null)), [tokoId]);

  const ready = !ledger.loading && ledger.data && ledger.data.toko.id === tokoId;
  const notaList = ready ? [...ledger.data.notaTerbuka].sort(byDue) : [];
  const nota = notaList.find((n) => n.id === pilihanNota.id && pilihanNota.tokoId === tokoId) ?? notaList[0] ?? null;
  // Jumlah kosong = bayar penuh sisa nota terpilih (ditampilkan sebagai placeholder & nilai awal).
  const jumlah = form.jumlah === '' && nota ? String(nota.sisa) : form.jumlah;

  const close = () => {
    if (!saving) onClose();
  };
  const gantiToko = (id) => {
    setTokoId(id);
    setPilihanNota({ tokoId: id, id: '' });
    setForm((f) => ({ ...f, jumlah: '' }));
    setErrors({});
    setRequestId(crypto.randomUUID());
  };
  const gantiNota = (id) => {
    setPilihanNota({ tokoId, id });
    setForm((f) => ({ ...f, jumlah: '' }));
    setErrors({});
    setRequestId(crypto.randomUUID());
  };

  async function onSubmit(event) {
    event.preventDefault();
    if (saving) return;
    const nextErrors = {};
    if (!tokoId) nextErrors.toko = 'Pilih toko.';
    else if (!nota) nextErrors.nota = 'Toko ini tidak punya nota yang belum lunas.';
    if (nota) {
      if (!isIntInRange(jumlah, 1, nota.sisa)) nextErrors.jumlah = `Isi Rp1 sampai ${rupiah(nota.sisa)}.`;
      if (!isValidISODate(form.tanggal)) nextErrors.tanggal = 'Isi tanggal pembayaran yang valid.';
      else if (form.tanggal < nota.tanggal || form.tanggal > today) nextErrors.tanggal = 'Tanggal harus antara tanggal nota dan hari ini.';
    }
    if (!form.metode) nextErrors.metode = 'Pilih metode pembayaran.';
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length) return;

    setSaving(true);
    try {
      await toast.promise(api.piutang.bayar({ ...form, notaId: nota.id, requestId, jumlah: Number(jumlah) }), {
        loading: 'Mencatat pembayaran…',
        success: Number(jumlah) === nota.sisa ? `${nota.no} lunas. Pemasukan kas tercatat otomatis.` : 'Pembayaran tersimpan. Pemasukan kas tercatat otomatis.',
      });
      onSaved();
    } catch (error) {
      const fields = error.details?.fields ?? [];
      const amountError = fields.find((field) => field.field === 'amount');
      if (amountError) setErrors({ jumlah: amountError.message });
    } finally {
      setSaving(false);
    }
  }

  const sisaSetelah = nota && isIntInRange(jumlah, 1, nota.sisa) ? nota.sisa - Number(jumlah) : null;
  const namaToko = ready ? ledger.data.toko.nama : tokoList?.find((t) => t.id === tokoId)?.nama;

  return (
    <Modal
      open
      onClose={close}
      title="Catat pembayaran piutang"
      description={tokoList ? 'Pembayaran otomatis mengurangi sisa piutang dan masuk ke kas.' : namaToko}
      footer={
        <>
          <Button variant="secondary" onClick={close} disabled={saving}>
            Batal
          </Button>
          <Button type="submit" form="bayar-form" loading={saving} disabled={!nota}>
            Simpan pembayaran
          </Button>
        </>
      }
    >
      <form id="bayar-form" onSubmit={onSubmit} noValidate className="space-y-4">
        {tokoList && (
          <Field label="Toko" htmlFor="p-toko" error={errors.toko} required>
            <Select id="p-toko" value={tokoId} onChange={(e) => gantiToko(e.target.value)} {...invalidProps('p-toko', errors.toko)}>
              <option value="">Pilih toko…</option>
              {tokoList.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nama} — sisa {rupiah(t.sisa)}
                </option>
              ))}
            </Select>
          </Field>
        )}

        {tokoId && !ready && !ledger.error && <Loading label="Memuat nota…" />}
        {ledger.error && <p className="text-sm text-red-700">Gagal memuat nota toko. Tutup lalu coba lagi.</p>}

        {ready && notaList.length === 0 && (
          <p className="rounded-lg bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">Semua nota toko ini sudah lunas.</p>
        )}

        {nota && (
          <>
            <Field label="Nota" htmlFor="p-nota" error={errors.nota} required>
              <Select id="p-nota" value={nota.id} onChange={(e) => gantiNota(e.target.value)} disabled={notaList.length === 1}>
                {notaList.map((n) => (
                  <option key={n.id} value={n.id}>
                    {n.no} · sisa {rupiah(n.sisa)}
                    {n.jatuhTempo ? ` · jatuh tempo ${tanggal(n.jatuhTempo)}` : ''}
                  </option>
                ))}
              </Select>
            </Field>

            <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 text-sm">
              <div className="bg-slate-50 px-3 py-2">
                <dt className="text-xs text-slate-500">Total nota</dt>
                <dd className="font-medium tabular-nums">{rupiah(nota.total)}</dd>
              </div>
              <div className="bg-slate-50 px-3 py-2">
                <dt className="text-xs text-slate-500">Sisa tagihan</dt>
                <dd className="font-semibold tabular-nums">{rupiah(nota.sisa)}</dd>
              </div>
              <div className="bg-slate-50 px-3 py-2">
                <dt className="text-xs text-slate-500">Sisa setelah bayar</dt>
                <dd className={`font-semibold tabular-nums ${sisaSetelah === 0 ? 'text-emerald-700' : ''}`}>
                  {sisaSetelah === null ? '–' : sisaSetelah === 0 ? 'Lunas' : rupiah(sisaSetelah)}
                </dd>
              </div>
            </dl>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Jumlah dibayar (Rp)" htmlFor="p-jumlah" error={errors.jumlah} required>
                <Input id="p-jumlah" type="number" inputMode="numeric" min={1} max={nota.sisa} value={jumlah} onChange={(e) => setForm({ ...form, jumlah: e.target.value })} {...invalidProps('p-jumlah', errors.jumlah)} />
                {Number(jumlah) !== nota.sisa && (
                  <button type="button" onClick={() => setForm({ ...form, jumlah: String(nota.sisa) })} className="mt-1 text-xs font-medium text-brand-700 hover:underline">
                    Bayar lunas ({rupiah(nota.sisa)})
                  </button>
                )}
              </Field>
              <Field label="Tanggal bayar" htmlFor="p-tanggal" error={errors.tanggal} required>
                <Input id="p-tanggal" type="date" min={nota.tanggal} max={today} value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} {...invalidProps('p-tanggal', errors.tanggal)} />
              </Field>
              <Field label="Metode pembayaran" htmlFor="p-metode" error={errors.metode} required>
                <Select id="p-metode" value={form.metode} onChange={(e) => setForm({ ...form, metode: e.target.value })} {...invalidProps('p-metode', errors.metode)}>
                  <option value="">Pilih metode…</option>
                  <option value="tunai">Tunai</option>
                  <option value="transfer_bca">Transfer BCA</option>
                  <option value="transfer_lain">Transfer bank lain</option>
                  <option value="lainnya">Lainnya</option>
                </Select>
              </Field>
              <Field label="Catatan" htmlFor="p-catatan">
                <Input id="p-catatan" value={form.catatan} maxLength={120} onChange={(e) => setForm({ ...form, catatan: e.target.value })} placeholder="Opsional" />
              </Field>
            </div>
          </>
        )}
      </form>
    </Modal>
  );
}
