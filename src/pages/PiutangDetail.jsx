import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { todayISO } from '../lib/date';
import { rupiah, tanggal } from '../lib/format';
import { isIntInRange } from '../lib/validate';
import { AsyncContent, Button, ButtonLink, Card, EmptyState, Field, Input, invalidProps, Modal, PageHeader, StatCard, TableWrap } from '../components/ui';
import { NotaStatus } from '../components/StatusBadge';

function BayarModal({ nota, namaToko, onClose, onSaved }) {
  const toast = useToast();
  const today = todayISO();
  const [form, setForm] = useState({ jumlah: String(nota.sisa), tanggal: today, catatan: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();
    const errs = {};
    if (!isIntInRange(form.jumlah, 1, nota.sisa)) errs.jumlah = `Isi Rp1 sampai ${rupiah(nota.sisa)}.`;
    if (!form.tanggal || form.tanggal > today) errs.tanggal = 'Tanggal tidak boleh di masa depan.';
    else if (form.tanggal < nota.tanggal) errs.tanggal = 'Tidak boleh sebelum tanggal nota.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(true);
    try {
      await toast.promise(api.piutang.bayar({ notaId: nota.id, jumlah: Number(form.jumlah), tanggal: form.tanggal, catatan: form.catatan }), {
        loading: 'Mencatat pembayaran…',
        success: 'Pembayaran tercatat dan kas bertambah.',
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
      title="Catat pembayaran"
      description={`${nota.no} · ${namaToko}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Batal
          </Button>
          <Button type="submit" form="bayar-form" loading={saving}>
            Simpan pembayaran
          </Button>
        </>
      }
    >
      <form id="bayar-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="flex justify-between rounded-md bg-slate-50 px-3 py-2 text-sm">
          <span className="text-slate-500">Sisa tagihan</span>
          <span className="font-semibold tabular-nums">{rupiah(nota.sisa)}</span>
        </div>
        <Field label="Jumlah dibayar (Rp)" htmlFor="p-jumlah" error={errors.jumlah} required>
          <Input id="p-jumlah" type="number" inputMode="numeric" min={1} max={nota.sisa} value={form.jumlah} onChange={(e) => setForm({ ...form, jumlah: e.target.value })} {...invalidProps('p-jumlah', errors.jumlah)} />
        </Field>
        <Field label="Tanggal bayar" htmlFor="p-tanggal" error={errors.tanggal} required>
          <Input id="p-tanggal" type="date" min={nota.tanggal} max={today} value={form.tanggal} onChange={(e) => setForm({ ...form, tanggal: e.target.value })} {...invalidProps('p-tanggal', errors.tanggal)} />
        </Field>
        <Field label="Catatan" htmlFor="p-catatan">
          <Input id="p-catatan" value={form.catatan} maxLength={120} onChange={(e) => setForm({ ...form, catatan: e.target.value })} placeholder="Mis. transfer BCA" />
        </Field>
      </form>
    </Modal>
  );
}

export default function PiutangDetail() {
  const { tokoId } = useParams();
  const { can } = useAuth();
  const [bayar, setBayar] = useState(null);
  const resource = useResource(() => api.piutang.ledger(tokoId), [tokoId]);

  return (
    <>
      <PageHeader
        title={resource.data?.toko.nama ?? 'Buku piutang'}
        description={resource.data ? `${resource.data.toko.kota}${resource.data.toko.telepon ? ` · ${resource.data.toko.telepon}` : ''}` : undefined}
        actions={
          <ButtonLink to="/piutang" variant="ghost">
            <ArrowLeft className="size-4" aria-hidden="true" /> Semua toko
          </ButtonLink>
        }
      />
      <AsyncContent resource={resource}>
        {({ toko, buku, notaTerbuka }) => {
          const sisa = notaTerbuka.reduce((s, n) => s + n.sisa, 0);
          const lewat = notaTerbuka.filter((n) => n.status === 'jatuh_tempo').reduce((s, n) => s + n.sisa, 0);
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                <StatCard label="Sisa piutang" value={rupiah(sisa)} />
                <StatCard label="Lewat jatuh tempo" value={rupiah(lewat)} tone={lewat ? 'danger' : 'default'} />
                <StatCard label="Total debit" value={rupiah(buku.reduce((s, r) => s + r.debit, 0))} />
                <StatCard label="Total kredit" value={rupiah(buku.reduce((s, r) => s + r.kredit, 0))} />
              </div>

              <Card title="Nota belum lunas">
                {notaTerbuka.length === 0 ? (
                  <EmptyState title="Semua nota sudah lunas" />
                ) : (
                  <TableWrap>
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>No. nota</th>
                          <th>Tanggal</th>
                          <th>Jatuh tempo</th>
                          <th className="num">Total</th>
                          <th className="num">Sisa</th>
                          <th>Status</th>
                          {can('keuangan.edit') && <th className="w-0" />}
                        </tr>
                      </thead>
                      <tbody>
                        {notaTerbuka.map((n) => (
                          <tr key={n.id}>
                            <td>
                              <Link to={`/nota/${n.id}`} className="font-mono text-xs font-medium text-brand-700 hover:underline">
                                {n.no}
                              </Link>
                            </td>
                            <td className="whitespace-nowrap">{tanggal(n.tanggal)}</td>
                            <td className="whitespace-nowrap">{tanggal(n.jatuhTempo)}</td>
                            <td className="num">{rupiah(n.total)}</td>
                            <td className="num font-medium">{rupiah(n.sisa)}</td>
                            <td>
                              <NotaStatus status={n.status} />
                            </td>
                            {can('keuangan.edit') && (
                              <td>
                                <Button size="sm" variant="secondary" onClick={() => setBayar(n)}>
                                  Catat pembayaran
                                </Button>
                              </td>
                            )}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                )}
              </Card>

              <Card title="Buku piutang">
                {buku.length === 0 ? (
                  <EmptyState title="Belum ada transaksi tempo dengan toko ini" />
                ) : (
                  <TableWrap>
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Tanggal</th>
                          <th>Uraian</th>
                          <th className="num">Debit</th>
                          <th className="num">Kredit</th>
                          <th className="num">Saldo</th>
                        </tr>
                      </thead>
                      <tbody>
                        {buku.map((r, i) => (
                          <tr key={`${r.ref}-${i}`}>
                            <td className="whitespace-nowrap">{tanggal(r.tanggal)}</td>
                            <td>
                              {r.uraian}
                              {r.jatuhTempo && <span className="text-xs text-slate-500"> · jatuh tempo {tanggal(r.jatuhTempo)}</span>}
                            </td>
                            <td className="num">{r.debit ? rupiah(r.debit) : ''}</td>
                            <td className="num text-emerald-700">{r.kredit ? rupiah(r.kredit) : ''}</td>
                            <td className="num font-medium">{rupiah(r.saldo)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                )}
              </Card>

              {bayar && (
                <BayarModal
                  key={bayar.id}
                  nota={bayar}
                  namaToko={toko.nama}
                  onClose={() => setBayar(null)}
                  onSaved={() => {
                    setBayar(null);
                    resource.reload();
                  }}
                />
              )}
            </div>
          );
        }}
      </AsyncContent>
    </>
  );
}
