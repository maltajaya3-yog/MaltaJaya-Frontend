import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { cx } from '../../lib/cx';
import { useStoredImage } from '../../hooks/useStoredImage';

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_IMAGE_MB = 3;

/** Cek cepat di browser (kenyamanan saja; server tetap memvalidasi & memproses ulang file). */
export function checkImageFile(file) {
  if (!IMAGE_TYPES.includes(file.type)) return 'Foto harus berformat JPG, PNG, atau WebP.';
  if (file.size > MAX_IMAGE_MB * 1024 * 1024) return `Ukuran foto maksimal ${MAX_IMAGE_MB} MB.`;
  return null;
}

/**
 * Pemilih satu gambar dengan pratinjau.
 * - `file`: File baru yang dipilih (atau null)
 * - `currentUrl`: URL gambar yang sudah tersimpan (mode ubah)
 * - `onChange(file | null, { removed })`: removed = true bila gambar tersimpan ingin dihapus
 */
export function ImagePicker({ file, currentUrl, removed = false, onChange, error, label = 'Foto' }) {
  const inputId = useId();
  const inputRef = useRef(null);
  const [localError, setLocalError] = useState('');

  // URL sementara untuk pratinjau file lokal; dilepas saat file berganti / komponen ditutup.
  const preview = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => preview && URL.revokeObjectURL(preview), [preview]);

  const storedPreview = useStoredImage(removed || file ? null : currentUrl);
  const shown = preview ?? storedPreview;
  const hasPhoto = Boolean(preview || (!removed && currentUrl));
  const message = localError || error;

  function pick(e) {
    const picked = e.target.files?.[0];
    e.target.value = ''; // agar file yang sama bisa dipilih ulang
    if (!picked) return;
    const problem = checkImageFile(picked);
    setLocalError(problem ?? '');
    if (!problem) onChange(picked, { removed: false });
  }

  function clear() {
    setLocalError('');
    onChange(null, { removed: Boolean(currentUrl) });
  }

  return (
    <div>
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className={cx(
            'group relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border-2 border-dashed bg-slate-50 transition-colors',
            message ? 'border-red-300' : 'border-slate-300 hover:border-brand-400 hover:bg-brand-50',
          )}
          aria-label={hasPhoto ? 'Ganti foto' : 'Pilih foto'}
        >
          {shown ? (
            <img src={shown} alt="Pratinjau foto" className="size-full object-cover" />
          ) : (
            <ImagePlus className="size-7 text-slate-400 group-hover:text-brand-600" aria-hidden="true" />
          )}
        </button>
        <div className="min-w-0 space-y-1.5 text-xs text-slate-500">
          <p>JPG, PNG, atau WebP · maks. {MAX_IMAGE_MB} MB.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => inputRef.current?.click()} className="font-medium text-brand-700 hover:underline">
              {hasPhoto ? 'Ganti foto' : 'Pilih foto'}
            </button>
            {hasPhoto && (
              <button type="button" onClick={clear} className="inline-flex items-center gap-1 font-medium text-red-600 hover:underline">
                <Trash2 className="size-3" aria-hidden="true" /> Hapus
              </button>
            )}
          </div>
          {message && <p className="text-red-600">{message}</p>}
        </div>
      </div>
      <input ref={inputRef} id={inputId} type="file" accept={IMAGE_TYPES.join(',')} className="sr-only" onChange={pick} tabIndex={-1} />
    </div>
  );
}
