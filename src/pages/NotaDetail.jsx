import { useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { angka, rupiah, tanggal, tanggalPanjang, terbilang } from '../lib/format';
import { AsyncContent, Badge, Button, ButtonLink, Card, PageHeader, TableWrap } from '../components/ui';
import { NotaStatus } from '../components/StatusBadge';

function NotaSheet({ nota }) {
  return (
    <article className="mx-auto w-full max-w-[210mm] bg-white p-6 text-[13px] leading-snug text-slate-900 sm:p-10 print:max-w-none print:p-0">
      <header className="flex flex-col gap-4 border-b-2 border-slate-900 pb-4 sm:flex-row sm:items-start sm:justify-between print:flex-row">
        <div>
          <p className="text-xl font-bold tracking-wide">MALTAJAYA</p>
          <p className="text-xs text-slate-600">Kerajinan Patung & Salib Fiberglass dan Kayu</p>
          <p className="text-xs text-slate-600">Patalan, Jetis, Bantul, Daerah Istimewa Yogyakarta</p>
        </div>
        <div className="sm:text-right print:text-right">
          <p className="text-base font-semibold">NOTA PENJUALAN</p>
          <p className="font-mono text-xs">{nota.no}</p>
          <p className="text-xs text-slate-600">{tanggalPanjang(nota.tanggal)}</p>
          {nota.toko?.kode && <p className="mt-1 text-xs font-semibold">Kode pelanggan {nota.toko.kode}</p>}
        </div>
      </header>

      <section className="grid gap-4 py-4 sm:grid-cols-2 print:grid-cols-2">
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase">Kepada</p>
          <p className="font-semibold">{nota.pembeli}</p>
          {nota.toko && (
            <p className="text-xs text-slate-600">
              {nota.toko.kota}
              {nota.toko.telepon && ` · ${nota.toko.telepon}`}
            </p>
          )}
        </div>
        <div className="sm:text-right print:text-right">
          <p className="text-xs font-medium text-slate-500 uppercase">Pembayaran</p>
          <p className="font-semibold">{nota.metode === 'tempo' ? 'Tempo' : 'Tunai'}</p>
          {nota.metode === 'tempo' && <p className="text-xs text-slate-600">Jatuh tempo {tanggalPanjang(nota.jatuhTempo)}</p>}
        </div>
      </section>

      <table className="w-full border-collapse text-[13px]">
        <thead>
          <tr className="border-y border-slate-900 text-left text-xs uppercase">
            <th className="w-8 py-1.5 pr-2 font-semibold">No</th>
            <th className="py-1.5 pr-2 font-semibold">Kode</th>
            <th className="py-1.5 pr-2 font-semibold">Nama barang</th>
            <th className="py-1.5 pr-2 text-right font-semibold">Qty</th>
            <th className="py-1.5 pr-2 text-right font-semibold">Harga</th>
            <th className="py-1.5 pr-2 text-right font-semibold">Jumlah</th>
            <th className="w-12 py-1.5 text-center font-semibold">Cek</th>
          </tr>
        </thead>
        <tbody>
          {nota.items.map((it, i) => (
            <tr key={it.id} className="border-b border-slate-300">
              <td className="py-1.5 pr-2 align-top">{i + 1}</td>
              <td className="py-1.5 pr-2 align-top font-mono text-xs">{it.kode}</td>
              <td className="py-1.5 pr-2 align-top">
                {it.nama}
              </td>
              <td className="py-1.5 pr-2 text-right align-top tabular-nums">{angka(it.qty)}</td>
              <td className="py-1.5 pr-2 text-right align-top tabular-nums whitespace-nowrap">{rupiah(it.harga)}</td>
              <td className="py-1.5 pr-2 text-right align-top tabular-nums whitespace-nowrap">{rupiah(it.subtotal)}</td>
              <td className="py-1.5 text-center align-top">
                <span className="inline-block size-3.5 border border-slate-500" aria-label="Kotak centang packing" />
              </td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          {nota.ongkir > 0 && (
            <>
              <tr><td colSpan={5} className="pt-2 pr-2 text-right">Subtotal barang</td><td className="pt-2 pr-2 text-right">{rupiah(nota.subtotal)}</td><td /></tr>
              <tr><td colSpan={5} className="pr-2 text-right">Ongkir</td><td className="pr-2 text-right">{rupiah(nota.ongkir)}</td><td /></tr>
            </>
          )}
          <tr>
            <td colSpan={3} className="pt-2 text-xs text-slate-600">
              Total {angka(nota.items.reduce((s, i) => s + i.qty, 0))} pcs
            </td>
            <td colSpan={2} className="pt-2 pr-2 text-right font-semibold">
              TOTAL
            </td>
            <td className="pt-2 pr-2 text-right font-bold tabular-nums whitespace-nowrap">{rupiah(nota.total)}</td>
            <td />
          </tr>
        </tfoot>
      </table>

      <p className="mt-2 text-xs italic text-slate-600">Terbilang: {terbilang(nota.total)}</p>
      {nota.catatan && (
        <p className="mt-3 rounded border border-slate-300 px-2 py-1.5 text-xs">
          <span className="font-semibold">Catatan:</span> {nota.catatan}
        </p>
      )}

      <section className="mt-10 grid grid-cols-3 gap-4 text-center text-xs">
        {['Penerima', 'Bagian packing', 'Hormat kami'].map((label) => (
          <div key={label}>
            <p>{label}</p>
            <div className="mx-auto mt-14 w-4/5 border-t border-slate-500" />
          </div>
        ))}
      </section>

      <p className="mt-8 text-[10px] text-slate-400">Dibuat oleh {nota.oleh}</p>
    </article>
  );
}

export default function NotaDetail() {
  const { id } = useParams();
  const { can } = useAuth();
  const resource = useResource(() => api.nota.get(id), [id]);

  return (
    <>
      <PageHeader
        title="Detail nota"
        actions={
          <>
            <ButtonLink to="/nota" variant="ghost">
              <ArrowLeft className="size-4" aria-hidden="true" /> Daftar nota
            </ButtonLink>
            {resource.data && (
              <Button onClick={() => window.print()}>
                <Printer className="size-4" aria-hidden="true" /> Cetak A4
              </Button>
            )}
          </>
        }
      />
      <AsyncContent resource={resource}>
        {(nota) => (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <NotaStatus status={nota.status} />
              <Badge tone={nota.metode === 'tempo' ? 'brand' : 'neutral'}>{nota.metode === 'tempo' ? 'Tempo' : 'Tunai'}</Badge>
              {nota.metode === 'tempo' && can('keuangan.view') && (
                <span className="text-sm text-slate-600">
                  Sisa piutang <strong className="tabular-nums">{rupiah(nota.sisa)}</strong>
                </span>
              )}

            </div>

            <div className="overflow-hidden rounded-lg border border-slate-200 shadow-sm print:overflow-visible print:rounded-none print:border-0 print:shadow-none">
              <NotaSheet nota={nota} />
            </div>

            {nota.metode === 'tempo' && can('keuangan.view') && (
              <Card title="Riwayat pembayaran" className="print:hidden">
                {nota.pembayaran.length === 0 ? (
                  <p className="px-4 py-6 text-center text-sm text-slate-500">Belum ada pembayaran untuk nota ini.</p>
                ) : (
                  <TableWrap>
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Tanggal</th>
                          <th>Catatan</th>
                          <th>Dicatat oleh</th>
                          <th className="num">Jumlah</th>
                        </tr>
                      </thead>
                      <tbody>
                        {nota.pembayaran.map((p) => (
                          <tr key={p.id}>
                            <td>{tanggal(p.tanggal)}</td>
                            <td className="text-slate-600">{p.catatan || '–'}</td>
                            <td className="text-slate-500">{p.oleh}</td>
                            <td className="num font-medium">{rupiah(p.jumlah)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableWrap>
                )}
              </Card>
            )}
          </div>
        )}
      </AsyncContent>
    </>
  );
}
