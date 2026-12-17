// Pilih perajin di form QC per proses: ketik nama untuk mencari. Hanya perajin dari bagian proses itu
// (mis. Borongan Cetak untuk proses Cetak) yang bisa dipilih — backend menegakkan aturan yang sama. Daftar dirender di dalam field (bukan portal) karena
// form ini ada di dalam Radix Dialog: elemen di luar dialog tidak bisa diklik dan kliknya menutup dialog.

import { memo, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Input } from '../../components/ui';
import { cx } from '../../lib/cx';

const MAX_OPTIONS = 30;

const normalize = (text) => String(text ?? '').trim().toLowerCase();

/**
 * value: id perajin terpilih ('' = belum). onChange(id) dipanggil saat memilih, atau '' saat teks diubah lagi.
 * bagian: nama proses (Cetak/Prodo/Cat); hanya perajin bagian itu yang ditampilkan.
 * dipakai: id perajin (dipisah koma) yang sudah dipilih di baris lain proses ini — tidak ditampilkan.
 */
export const PerajinCombobox = memo(function PerajinCombobox({ id, label, perajin, bagian, value, dipakai = '', onChange }) {
  const selected = perajin.find((w) => w.id === value) ?? null;
  const [text, setText] = useState(selected?.nama ?? '');
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const fieldRef = useRef(null);
  const listRef = useRef(null);
  const listId = `${id}-options`;

  const urut = useMemo(() => {
    const terpakai = new Set(dipakai ? dipakai.split(',') : []);
    return perajin
      .filter((w) => normalize(w.bagian) === normalize(bagian) && !terpakai.has(w.id))
      .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
  }, [perajin, bagian, dipakai]);
  // Saat perajin sudah terpilih dan teks masih namanya, tampilkan semua pilihan (bukan hanya yang cocok namanya).
  const query = selected && text === selected.nama ? '' : normalize(text);
  const options = useMemo(
    () => (open ? urut.filter((w) => !query || normalize(w.nama).includes(query)).slice(0, MAX_OPTIONS) : []),
    [open, urut, query],
  );

  function close() {
    setOpen(false);
    setActiveIndex(-1);
  }

  function choose(w) {
    setText(w.nama);
    onChange(w.id);
    close();
  }

  useLayoutEffect(() => {
    if (!open) return undefined;
    const closeOutside = (event) => {
      if (!fieldRef.current?.contains(event.target)) close();
    };
    document.addEventListener('pointerdown', closeOutside, true);
    return () => document.removeEventListener('pointerdown', closeOutside, true);
  }, [open]);

  useLayoutEffect(() => {
    listRef.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  function onKeyDown(event) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      setOpen(true);
      const last = options.length - 1;
      if (last < 0) return;
      setActiveIndex((i) => (event.key === 'ArrowDown' ? Math.min(i + 1, last) : i < 0 ? last : Math.max(i - 1, 0)));
    } else if (event.key === 'Enter') {
      // Jangan kirim form saat memilih dari daftar.
      event.preventDefault();
      const w = options[activeIndex] ?? (options.length === 1 ? options[0] : null);
      if (w) choose(w);
      else setOpen(true);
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

  return (
    <div ref={fieldRef} className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      <Input
        id={id}
        role="combobox"
        aria-label={label}
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && options[activeIndex] ? `${listId}-${activeIndex}` : undefined}
        value={text}
        autoComplete="off"
        maxLength={120}
        placeholder="Cari nama perajin…"
        className={cx('pl-9', selected && text === selected.nama && 'font-medium')}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          setText(e.target.value);
          if (value) onChange('');
          setOpen(true);
          setActiveIndex(-1);
        }}
        onKeyDown={onKeyDown}
      />
      {open && (
          <div
            className="absolute top-full right-0 left-0 z-20 mt-1.5 max-h-64 min-w-64 overflow-y-auto overscroll-contain rounded-xl border border-brand-100 bg-white p-1.5 shadow-lg"
            onMouseDown={(e) => {
              if (e.target.closest('[role="option"]')) e.preventDefault();
            }}
          >
            <ul ref={listRef} id={listId} role="listbox" aria-label={`Pilihan ${label.toLowerCase()}`}>
              {options.map((w, i) => {
                return (
                  <li
                    key={w.id}
                    id={`${listId}-${i}`}
                    role="option"
                    aria-selected={w.id === value}
                    className={cx(
                      'flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 hover:bg-brand-50',
                      i === activeIndex && 'bg-brand-50 ring-1 ring-inset ring-brand-200',
                    )}
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      choose(w);
                    }}
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-slate-900">{w.nama}</span>
                      <span className="block text-xs text-slate-500">{w.kode}</span>
                    </span>
                    <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-800">
                      Borongan {w.bagian}
                    </span>
                  </li>
                );
              })}
            </ul>
            {options.length === 0 && (
              <p role="status" className="px-3 py-4 text-sm text-slate-600">
                {urut.length > 0
                  ? 'Perajin tidak ditemukan'
                  : dipakai
                    ? `Semua perajin Borongan ${bagian} sudah dipilih di baris lain.`
                    : `Belum ada perajin Borongan ${bagian}. Atur bagiannya di Payroll > Karyawan.`}
              </p>
            )}
          </div>
      )}
    </div>
  );
});
