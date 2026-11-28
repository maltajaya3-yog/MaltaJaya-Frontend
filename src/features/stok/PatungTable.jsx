import { Pencil, SlidersHorizontal, Trash2 } from 'lucide-react';
import { rupiah } from '../../lib/format';
import { Button, Card, TableWrap } from '../../components/ui';
import { PatungFoto } from './PatungFoto';
import { StokValue } from './StokValue';

/** Tampilan tabel daftar patung. Props sama dengan PatungCard. */
export function PatungTable({ rows, perm, on }) {
  return (
    <Card>
      <TableWrap>
        <table className="tbl">
          <thead>
            <tr>
              <th className="w-0">Foto</th>
              <th>Kode</th>
              <th>Nama</th>
              <th>Bahan</th>
              {perm.showPrice && <th className="num">Harga jual</th>}
              {perm.showPrice && <th className="num">Tarif borongan</th>}
              <th className="num">Stok</th>
              {perm.canEdit && <th className="w-0" />}
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id}>
                <td>
                  <PatungFoto patung={p} className="size-10 rounded-md" iconClassName="size-5" />
                </td>
                <td className="font-mono text-xs">{p.kode}</td>
                <td>
                  {p.nama} <span className="text-slate-500">{p.ukuran}</span>
                </td>
                <td className="text-slate-600">{p.bahan || '–'}</td>
                {perm.showPrice && <td className="num">{p.harga == null ? 'Harga belum terverifikasi' : rupiah(p.harga)}</td>}
                {perm.showPrice && <td className="num text-slate-600">{rupiah(p.tarifBorongan)}</td>}
                <td className="num">
                  <StokValue patung={p} />
                </td>
                {perm.canEdit && (
                  <td>
                    <div className="flex justify-end gap-1">
                      <Button variant="ghost" size="sm" onClick={() => on.adjust(p)} title={p.saldoAwalTerverifikasi ? 'Sesuaikan stok' : 'Verifikasi saldo awal'}>
                        <SlidersHorizontal className="size-3.5" aria-hidden="true" /> Sesuaikan
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => on.edit(p)} aria-label={`Ubah ${p.kode}`} title="Ubah data & foto">
                        <Pencil className="size-3.5" aria-hidden="true" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => on.remove(p)} aria-label={`Hapus ${p.kode}`} title="Hapus" className="hover:text-red-600">
                        <Trash2 className="size-3.5" aria-hidden="true" />
                      </Button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </TableWrap>
    </Card>
  );
}
