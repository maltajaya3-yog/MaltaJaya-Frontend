import { useParams } from 'react-router-dom';
import { Printer } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useResource } from '../hooks/useResource';
import { api } from '../services/api';
import { angka, rupiah, tanggal, tanggalPanjang } from '../lib/format';
import { AsyncContent, Badge, Button, Card, PageHeader, TableWrap } from '../components/ui';
import { NotaStatus } from '../components/StatusBadge';

const MIN_BARIS = 25;
const INVOICE_HEADER = {
  contact: import.meta.env.VITE_INVOICE_CONTACT?.trim() || 'Kontak demo · 0000 0000 0000',
  bank: import.meta.env.VITE_INVOICE_BANK?.trim() || 'Rekening demo · 0000000000',
  address: import.meta.env.VITE_INVOICE_ADDRESS?.trim() || 'Alamat contoh · Bantul',
};
const tglNota = (iso) => {
  if (!iso) return '–';
  const [y, m, d] = iso.slice(0, 10).split('-');
  const bln = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'][Number(m) - 1];
  return `${d}-${bln}-${y.slice(2)}`;
};

/** Logo bulat Studio Malta (bintang mata angin merah). */
function LogoMalta({ className }) {
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <path id="malta-arc-top" d="M 18 50 A 32 32 0 0 1 82 50" />
        <path id="malta-arc-bot" d="M 14 50 A 36 36 0 0 0 86 50" />
      </defs>
      <circle cx="50" cy="50" r="47" fill="none" stroke="#b91c1c" strokeWidth="3" />
      <circle cx="50" cy="50" r="27" fill="none" stroke="#b91c1c" strokeWidth="1.5" />
      <text fontSize="15" fontWeight="900" fill="#b91c1c" letterSpacing="3" fontFamily="Impact, 'Arial Black', sans-serif">
        <textPath href="#malta-arc-top" startOffset="50%" textAnchor="middle">MALTA</textPath>
      </text>
      <text fontSize="8" fontWeight="700" fill="#b91c1c" letterSpacing="1" fontFamily="Arial, sans-serif">
        <textPath href="#malta-arc-bot" startOffset="50%" textAnchor="middle">THE REAL ICON</textPath>
      </text>
      <g fill="#b91c1c" transform="translate(50 50)">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => (
          <path key={r} d={r % 90 === 0 ? 'M0 -24 L4 -4 L0 0 L-4 -4 Z' : 'M0 -15 L3 -3 L0 0 L-3 -3 Z'} transform={`rotate(${r})`} />
        ))}
        <circle r="3" fill="#fff" stroke="#b91c1c" strokeWidth="1" />
      </g>
    </svg>
  );
}

function NotaSheet({ nota }) {
  const baris = nota.items.map((it) => ({ key: it.id, qty: angka(it.qty), kode: it.kode, nama: it.nama, harga: angka(it.harga), jumlah: angka(it.subtotal) }));
  // Ongkir nota baru ditagihkan lewat piutang toko, jadi tidak dicetak. Nota lama yang ongkirnya ikut total tetap dicetak.
  const ongkirDicetak = nota.ongkir > 0 && !nota.ongkirPiutang;
  if (ongkirDicetak) baris.push({ key: 'ongkir', qty: '', kode: '', nama: 'ONGKOS KIRIM', harga: '', jumlah: angka(nota.ongkir) });
  const totalCetak = ongkirDicetak ? nota.total : nota.subtotal;
  const kosong = Math.max(0, MIN_BARIS - baris.length);
  const cell = 'border border-slate-900 px-1.5 py-[3px]';

  return (
    <article className="nota-doc mx-auto w-full max-w-[210mm] bg-white p-6 text-[12.5px] leading-tight text-slate-900 sm:p-10 print:max-w-none print:p-0">
      <header className="grid grid-cols-[64px_minmax(0,1fr)_76px] border border-slate-900 sm:grid-cols-[110px_minmax(0,1fr)_150px] print:grid-cols-[110px_minmax(0,1fr)_150px]">
        <div className="flex items-center justify-center border-r border-slate-900 p-1.5">
          <LogoMalta className="size-12 sm:size-[88px] print:size-[88px]" />
        </div>
        <div className="px-1 py-1.5 text-center">
          {/* Hanya judul memakai huruf tebal sempit seperti kop nota kertas; rincian di bawahnya Arial agar mudah dibaca. */}
          <p className="text-base leading-none tracking-wide sm:text-[30px] print:text-[30px]" style={{ fontFamily: "Impact, 'Arial Narrow', sans-serif" }}>
            STUDIO MALTA
          </p>
          <p className="mt-1 text-[11px] break-words">{INVOICE_HEADER.contact}</p>
          <p className="text-[11px] break-words">{INVOICE_HEADER.bank}</p>
          <p className="text-[11px] break-words">{INVOICE_HEADER.address}</p>
        </div>
        <div className="flex flex-col items-center justify-center border-l border-slate-900 p-1.5 text-center">
          <p className="text-[10px] text-slate-500">Kode pelanggan</p>
          <p className="max-w-full break-words px-1 font-mono text-sm font-bold sm:text-xl print:text-base">{nota.toko?.kode || ''}</p>
        </div>
      </header>

      <section className="mt-1 flex items-start justify-between gap-4">
        <div className="flex items-start gap-2">
          <span className="pt-0.5">Nama :</span>
          <div className="font-bold uppercase">
            <p className="text-[14px]">{nota.pembeli}</p>
            {nota.toko?.kota && <p className="text-[14px]">{nota.toko.kota}</p>}
          </div>
        </div>
        <div className="text-right">
          <p>Ganjuran, {tglNota(nota.tanggal)}</p>
          <p className="font-mono text-[10px] text-slate-500">{nota.no}</p>
        </div>
      </section>

      <table className="mt-2 w-full border-collapse [&_tr]:break-inside-avoid">
        <thead>
          <tr className="text-center font-normal">
            <th className={`${cell} w-[60px] font-normal`}>Banyak<br />nya</th>
            <th className={`${cell} w-[70px] font-normal`}>KODE</th>
            <th className={`${cell} font-normal`}>NAMA BARANG</th>
            <th className={`${cell} w-[90px] font-normal`}>HARGA<br />SATUAN</th>
            <th className={`${cell} w-[110px] font-normal`}>JUMLAH (Rp)</th>
          </tr>
        </thead>
        <tbody>
          {baris.map((b) => (
            <tr key={b.key}>
              <td className={`${cell} text-center tabular-nums`}>{b.qty}</td>
              <td className={`${cell} text-center font-mono text-[11px]`}>{b.kode}</td>
              <td className={`${cell} uppercase`}>{b.nama}</td>
              <td className={`${cell} text-right tabular-nums`}>{b.harga}</td>
              <td className={`${cell} text-right tabular-nums`}>{b.jumlah}</td>
            </tr>
          ))}
          {Array.from({ length: kosong }, (_, i) => (
            <tr key={`kosong-${i}`}>
              <td className={cell}>&nbsp;</td>
              <td className={cell} />
              <td className={cell} />
              <td className={cell} />
              <td className={`${cell} text-right`}>-</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-2 flex break-inside-avoid items-start justify-between gap-4">
        <div className="text-[11px] text-slate-600">
          {nota.metode === 'tempo' && <p>Pembayaran tempo, jatuh tempo {tanggalPanjang(nota.jatuhTempo)}</p>}
          {!ongkirDicetak && <p className="font-medium text-slate-900">NB : Total belum termasuk ongkos kirim</p>}
          {nota.catatan && <p>Catatan: {nota.catatan}</p>}
        </div>
        <p className="min-w-[110px] border-2 border-slate-900 px-2 py-0.5 text-right text-[14px] tabular-nums">{angka(totalCetak)}</p>
      </div>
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
        back={{ to: '/nota', label: 'Daftar nota' }}
        actions={
          resource.data && (
            <Button onClick={() => window.print()}>
              <Printer className="size-4" aria-hidden="true" /> Cetak A4
            </Button>
          )
        }
      />
      <AsyncContent resource={resource}>
        {(nota) => (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2 print:hidden">
              <NotaStatus status={nota.status} />
              <Badge tone={nota.metode === 'tempo' ? 'brand' : 'neutral'}>{nota.metode === 'tempo' ? 'Tempo' : 'Tunai'}</Badge>
              {(nota.metode === 'tempo' || nota.ongkirPiutang) && can('keuangan.view') && (
                <span className="text-sm text-slate-600">
                  Sisa piutang <strong className="tabular-nums">{rupiah(nota.sisa)}</strong>
                </span>
              )}
              {nota.ongkirPiutang && (
                <span className="text-sm text-slate-600">
                  · Ongkir <strong className="tabular-nums">{rupiah(nota.ongkir)}</strong> masuk piutang pembeli (tidak dicetak di nota)
                </span>
              )}
            </div>

            <div className="overflow-x-auto rounded-lg border border-slate-200 shadow-sm print:overflow-visible print:rounded-none print:border-0 print:shadow-none">
              <NotaSheet nota={nota} />
            </div>

            {(nota.metode === 'tempo' || nota.ongkirPiutang) && can('keuangan.view') && (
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
