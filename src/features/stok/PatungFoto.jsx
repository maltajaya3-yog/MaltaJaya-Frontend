import { useState } from 'react';
import { Cross, PersonStanding } from 'lucide-react';
import { cx } from '../../lib/cx';
import { useStoredImage } from '../../hooks/useStoredImage';

/** Foto produk; bila belum ada (atau gagal dimuat) tampil ikon pengganti sesuai jenis barang. */
export function PatungFoto({ patung, className, iconClassName = 'size-14' }) {
  const src = useStoredImage(patung.fotoUrl);
  const [failedSrc, setFailedSrc] = useState(null);
  const Icon = patung.kategori === 'salib' || patung.kode?.startsWith('S-') ? Cross : PersonStanding;

  return (
    <div className={cx('flex items-center justify-center overflow-hidden bg-gradient-to-b from-brand-50 to-brand-100/60', className)}>
      {src && failedSrc !== src ? (
        <img src={src} alt={`Foto ${patung.nama}`} loading="lazy" className="size-full object-cover" onError={() => setFailedSrc(src)} />
      ) : (
        <Icon className={cx('text-brand-300', iconClassName)} strokeWidth={1.25} aria-hidden="true" />
      )}
    </div>
  );
}
