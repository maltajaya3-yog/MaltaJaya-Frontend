import { useState } from 'react';
import { Cross, PersonStanding } from 'lucide-react';
import { cx } from '../../lib/cx';

/** Foto produk; bila belum ada (atau gagal dimuat) tampil ikon pengganti sesuai jenis barang. */
export function PatungFoto({ patung, className, iconClassName = 'size-14' }) {
  const [failed, setFailed] = useState(false);
  const Icon = patung.kategori === 'salib' || patung.kode?.startsWith('S-') ? Cross : PersonStanding;

  return (
    <div className={cx('flex items-center justify-center overflow-hidden bg-gradient-to-b from-brand-50 to-brand-100/60', className)}>
      {patung.fotoUrl && !failed ? (
        <img src={patung.fotoUrl} alt={`Foto ${patung.nama}`} loading="lazy" className="size-full object-cover" onError={() => setFailed(true)} />
      ) : (
        <Icon className={cx('text-brand-300', iconClassName)} strokeWidth={1.25} aria-hidden="true" />
      )}
    </div>
  );
}
