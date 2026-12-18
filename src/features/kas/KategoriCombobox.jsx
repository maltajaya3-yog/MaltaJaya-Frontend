// Pilih kategori kas dengan mencari nama. Baris paling bawah daftar = "Tambah kategori" (form singkat di dalam daftar).
// Kategori buatan yang belum dipakai transaksi bisa dihapus dari daftar. Daftar dirender di dalam field (bukan portal)
// karena form ini ada di dalam Radix Dialog: elemen di luar dialog tidak bisa diklik dan kliknya menutup dialog.
// Daftar melayang di atas isian lain. Posisinya dihitung terhadap panel modal (bukan field), karena area isi modal
// ber-overflow dan akan memotong daftar yang keluar batasnya. Daftar memuat 5 kategori (5 × 36px); sisanya di-scroll,
// baris "Tambah kategori" di luar area scroll sehingga selalu terlihat.

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Plus, Search, Trash2 } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { Button, Input } from '../../components/ui';
import { cleanText } from '../../lib/validate';
import { cx } from '../../lib/cx';
import { api } from '../../services/api';

const normalize = (text) => String(text ?? '').trim().toLowerCase();

/**
 * pilihan: [{ kode, label, buatan, dipakai }] untuk jenis ini. value: kode terpilih.
 * onReload(): muat ulang daftar kategori (mengembalikan Promise).
 * tambah(label) / hapus(kode): default kategori kas; halaman lain (mis. Stok) mengirim API kategorinya sendiri.
 */
export function KategoriCombobox({
  id,
  jenis,
  pilihan,
  value,
  onChange,
  onReload,
  tambah = (label) => api.kas.tambahKategori(jenis, label),
  hapus: hapusApi = (kode) => api.kas.hapusKategori(kode),
  contohBaru = 'Mis. Bahan baku',
  error: fieldError,
}) {
  const toast = useToast();
  const selected = pilihan.find((k) => k.kode === value) ?? null;
  const [text, setText] = useState(null); // null = tampilkan label terpilih
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [menambah, setMenambah] = useState(false);
  const [nama, setNama] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fieldRef = useRef(null);
  const listRef = useRef(null);
  const inputWrapRef = useRef(null);
  const dropRef = useRef(null);
  const listId = `${id}-options`;

  const query = text === null ? '' : normalize(text);
  const options = useMemo(() => pilihan.filter((k) => !query || normalize(k.label).includes(query)), [pilihan, query]);
  // Indeks terakhir (options.length) = baris "Tambah kategori".
  const addIndex = options.length;

  function close() {
    setOpen(false);
    setActiveIndex(-1);
    setText(null);
    setMenambah(false);
    setError('');
  }

  function choose(k) {
    onChange(k.kode);
    close();
  }

  function mulaiTambah() {
    setMenambah(true);
    setNama(text ?? '');
    setError('');
  }

  useLayoutEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => {
      if (!fieldRef.current?.contains(event.target)) close();
    };
    document.addEventListener('pointerdown', closeOutside, true);
    return () => document.removeEventListener('pointerdown', closeOutside, true);
  }, [open]);

  // Tempatkan daftar tepat di bawah input, relatif ke ancestor berposisi terdekat (panel modal).
  useLayoutEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const drop = dropRef.current;
      const anchor = inputWrapRef.current;
      const parent = drop?.offsetParent;
      if (!drop || !anchor || !parent) return;
      const a = anchor.getBoundingClientRect();
      const p = parent.getBoundingClientRect();
      drop.style.top = `${a.bottom - p.top + 6}px`;
      drop.style.left = `${a.left - p.left}px`;
      drop.style.width = `${a.width}px`;
    };
    place();
    window.addEventListener('resize', place);
    document.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      document.removeEventListener('scroll', place, true);
    };
  }, [open, menambah]);

  useLayoutEffect(() => {
    listRef.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  async function simpan() {
    if (busy) return;
    const label = cleanText(nama, 60);
    if (label.length < 2) {
      setError('Nama kategori minimal 2 huruf.');
      return;
    }
    setBusy(true);
    try {
      const baru = await toast.promise(tambah(label), { loading: 'Menambah kategori…', success: `Kategori "${label}" ditambahkan.` });
      await onReload();
      onChange(baru.code);
      close();
      setNama('');
    } catch (err) {
      if (err.status === 409) setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function hapus(k) {
    if (busy) return;
    setBusy(true);
    try {
      await toast.promise(hapusApi(k.kode), { loading: 'Menghapus kategori…', success: `Kategori "${k.label}" dihapus.` });
      await onReload();
      if (k.kode === value) onChange(pilihan.find((p) => p.kode !== k.kode)?.kode ?? '');
    } catch {
      // pesan sudah tampil di toast
    } finally {
      setBusy(false);
    }
  }

  function onKeyDown(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((i) => (event.key === 'ArrowDown' ? Math.min(i + 1, addIndex) : i < 0 ? addIndex : Math.max(i - 1, 0)));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (activeIndex === addIndex) mulaiTambah();
      else {
        const k = options[activeIndex] ?? (options.length === 1 ? options[0] : null);
        if (k) choose(k);
        else setOpen(true);
      }
    } else if (event.key === 'Escape') {
      if (open) {
        event.preventDefault();
        event.stopPropagation();
      }
      close();
    } else if (event.key === 'Tab') {
      close();
    }
  }

  const kosong = text !== null && options.length === 0;

  return (
    <div ref={fieldRef}>
      <div ref={inputWrapRef} className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <Input
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-invalid={fieldError ? true : undefined}
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        value={text ?? selected?.label ?? ''}
        autoComplete="off"
        maxLength={60}
        placeholder="Cari kategori…"
        spellCheck={false}
        className="pr-9 pl-9"
        onFocus={(e) => {
          setOpen(true);
          e.target.select();
        }}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
          setMenambah(false);
          setActiveIndex(-1);
        }}
        onKeyDown={onKeyDown}
      />
      <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      </div>
      {open && (
        <div
          ref={dropRef}
          className="absolute z-30 rounded-xl border border-brand-100 bg-white p-1.5 shadow-lg"
          onMouseDown={(e) => {
            if (e.target.closest('[role="option"], [role="button"]')) e.preventDefault();
          }}
        >
          <ul ref={listRef} id={listId} role="listbox" aria-label="Pilihan kategori" className="max-h-[11.25rem] overflow-y-auto overscroll-contain">
            {options.map((k, i) => (
              <li
                key={k.kode}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={k.kode === value}
                className={cx(
                  'group flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 text-sm hover:bg-brand-50',
                  k.kode === value && 'font-medium text-slate-900',
                  i === activeIndex && 'bg-brand-50 ring-1 ring-inset ring-brand-200',
                )}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  choose(k);
                }}
              >
                <span className="min-w-0 truncate">{k.label}</span>
                {k.buatan && !k.dipakai && (
                  <button
                    type="button"
                    className="shrink-0 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Hapus kategori ${k.label}`}
                    title="Hapus kategori (belum dipakai)"
                    disabled={busy}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      hapus(k);
                    }}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
            {kosong && (
              <li role="status" className="px-3 py-2 text-sm text-slate-500">
                Kategori tidak ditemukan
              </li>
            )}
          </ul>
            {!menambah && (
              <div
                id={`${listId}-${addIndex}`}
                role="button"
                tabIndex={-1}
                className={cx(
                  'mt-1 flex w-full cursor-pointer items-center gap-2 rounded-lg border-t border-slate-100 px-3 py-2 text-sm font-medium text-brand-700 hover:bg-brand-50',
                  activeIndex === addIndex && 'bg-brand-50 ring-1 ring-inset ring-brand-200',
                )}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  mulaiTambah();
                }}
              >
                <Plus className="size-4" aria-hidden="true" />
                {kosong ? `Tambah "${text.trim()}"` : 'Tambah kategori'}
              </div>
            )}
          {menambah && (
            <div className="mt-1 border-t border-slate-100 px-1.5 pt-2 pb-1">
              <div className="flex gap-2">
                <Input
                  id={`${id}-baru`}
                  aria-label="Nama kategori baru"
                  className="min-w-0 flex-1"
                  autoFocus
                  maxLength={60}
                  placeholder={contohBaru}
                  value={nama}
                  onChange={(e) => {
                    setNama(e.target.value);
                    setError('');
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      simpan();
                    }
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      e.stopPropagation();
                      setMenambah(false);
                    }
                  }}
                />
                <Button type="button" size="sm" onClick={simpan} loading={busy}>Simpan</Button>
              </div>
              {error && <p className="mt-1.5 text-xs text-red-600">{error}</p>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
