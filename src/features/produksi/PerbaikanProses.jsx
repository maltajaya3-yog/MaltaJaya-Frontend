// Menu Produksi > Perbaikan: unit yang dikembalikan QC per proses (Cetak, Prodo, Cat, Rias, Plastik).
// Setelah diperbaiki, unit kembali bisa diperiksa QC di proses yang sama.

import { useState } from 'react';
import { Eye, Wrench } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useLocalPage } from '../../hooks/usePaged';
import { api } from '../../services/api';
import { angka, waktu } from '../../lib/format';
import { todayISO } from '../../lib/date';
import { isIntInRange } from '../../lib/validate';
import { Button, Card, EmptyState, Field, Input, invalidProps, Modal, TablePager, TableWrap } from '../../components/ui';
import { DetailProsesModal } from '../qc/ProsesQc';

function SelesaiModal({ item, onClose, onSaved }) {
  const toast = useToast();
  const [qty, setQty] = useState(String(item.qty));
  const [action] = useState(() => ({ request_id: crypto.randomUUID(), operation_date: todayISO() }));
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    if (!isIntInRange(qty, 1, item.qty)) {
      setError(`Isi angka 1–${item.qty}.`);
      return;
    }
    setError('');
    setSaving(true);
    try {
      await toast.promise(api.produksi.finishStageRepair(item.batchId, item.proses, Number(qty), action), {
        loading: 'Menyimpan…',
        success: `${qty} unit ${item.prosesLabel} kembali ke antrean QC.`,
      });
      onSaved();
    } catch {
      // ditampilkan oleh toast
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="sm"
      title={`Selesai diperbaiki · ${item.prosesLabel}`}
      description={`${item.nama} ${item.ukuran} · ${item.no}`}
      footer={
        <>
          <Button variant="secondary" data-cancel onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="perbaikan-proses-form" loading={saving}>
            Kirim ke QC
          </Button>
        </>
      }
    >
      <form id="perbaikan-proses-form" onSubmit={onSubmit} noValidate className="space-y-3">
        {item.catatan && <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">Catatan QC: {item.catatan}</p>}
        <Field label="Jumlah selesai diperbaiki" htmlFor="pp-qty" error={error} hint={`Sedang diperbaiki ${item.qty} unit. Unit ini diperiksa ulang QC di proses ${item.prosesLabel}.`}>
          <Input id="pp-qty" type="number" inputMode="numeric" min={1} max={item.qty} value={qty} onChange={(e) => setQty(e.target.value)} {...invalidProps('pp-qty', error)} />
        </Field>
      </form>
    </Modal>
  );
}

export function PerbaikanProses({ data, onChanged }) {
  const [selesai, setSelesai] = useState(null);
  const [detail, setDetail] = useState(null);
  const pager = useLocalPage(data, { limit: 10 });

  return (
    <Card title="Perbaikan per proses">
      {data.length === 0 ? (
        <EmptyState icon={Wrench} title="Tidak ada unit yang perlu diperbaiki" description="Unit yang dikembalikan QC (Cetak, Prodo, Cat, Rias, Plastik) muncul di sini." />
      ) : (
        <TableWrap>
          <table className="tbl">
            <thead>
              <tr>
                <th>Batch</th>
                <th>Patung</th>
                <th>Proses</th>
                <th className="num">Perlu diperbaiki</th>
                <th>Catatan QC</th>
                <th>Sejak</th>
                <th className="w-0" />
              </tr>
            </thead>
            <tbody>
              {pager.rows.map((r) => (
                <tr key={r.id}>
                  <td className="font-mono text-xs break-all">
                    {r.no}
                    {r.kebutuhanNo && <span className="block text-slate-500">untuk {r.kebutuhanNo}</span>}
                  </td>
                  <td>
                    <span className="font-mono text-xs text-slate-500">{r.kode}</span> {r.nama} <span className="text-slate-500">{r.ukuran}</span>
                  </td>
                  <td className="font-medium">{r.prosesLabel}</td>
                  <td className="num font-medium text-amber-700">{angka(r.qty)}</td>
                  <td className="max-w-[16rem] text-slate-600">
                    <p className="truncate" title={r.catatan ?? ''}>
                      {r.catatan || '–'}
                    </p>
                  </td>
                  <td className="whitespace-nowrap text-slate-500">{waktu(r.sejak)}</td>
                  <td>
                    <div className="flex justify-end gap-1.5">
                      <Button size="sm" variant="ghost" onClick={() => setDetail(r.batchId)} aria-label={`Detail ${r.no}`}>
                        <Eye className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => setSelesai(r)}>
                        <Wrench className="size-3.5" aria-hidden="true" /> Selesai diperbaiki
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableWrap>
      )}
      <TablePager pager={pager} />
      {selesai && (
        <SelesaiModal
          key={selesai.id}
          item={selesai}
          onClose={() => setSelesai(null)}
          onSaved={() => {
            setSelesai(null);
            onChanged();
          }}
        />
      )}
      {detail && <DetailProsesModal batchId={detail} onClose={() => setDetail(null)} />}
    </Card>
  );
}
