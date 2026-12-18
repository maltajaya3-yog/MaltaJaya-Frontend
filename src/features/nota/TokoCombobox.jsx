// Pilih toko rekanan dengan mencari kode, nama, atau kota. Tiap baris punya ikon hapus (bila `onHapus` diberikan),
// yang membuka dialog arsip di halaman induk. Daftar melayang tepat di bawah input (form nota bukan modal,
// dan kartu induknya tidak memotong isi yang keluar batas).

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Pencil, Search, Trash2 } from 'lucide-react';
import { Input, invalidProps } from '../../components/ui';
import { cx } from '../../lib/cx';

const normalize = (text) => String(text ?? '').trim().toLowerCase();
const labelToko = (t) => `${t.kode} — ${t.nama}${t.kota ? ` · ${t.kota}` : ''}`;

/**
 * toko: [{ id, kode, nama, kota }]. value: id terpilih (''= belum).
 * onUbah(toko) / onHapus(toko): opsional, memunculkan ikon ubah / hapus di tiap baris.
 */
export function TokoCombobox({ id, toko, value, onChange, onUbah, onHapus, error }) {
  const selected = toko.find((t) => t.id === value) ?? null;
  const [text, setText] = useState(null); // null = tampilkan toko terpilih
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const fieldRef = useRef(null);
  const listRef = useRef(null);
  const listId = `${id}-options`;

  const query = text === null ? '' : normalize(text);
  const options = useMemo(
    () => toko.filter((t) => !query || [t.kode, t.nama, t.kota].some((v) => normalize(v).includes(query))),
    [toko, query],
  );

  function close() {
    setOpen(false);
    setActiveIndex(-1);
    setText(null);
  }

  function choose(t) {
    onChange(t.id);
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
      setActiveIndex((i) => (event.key === 'ArrowDown' ? Math.min(i + 1, last) : i < 0 ? last : Math.max(i - 1, 0)));
    } else if (event.key === 'Enter') {
      event.preventDefault(); // jangan submit form nota
      const t = options[activeIndex] ?? (options.length === 1 ? options[0] : null);
      if (t) choose(t);
      else setOpen(true);
    } else if (event.key === 'Escape') {
      if (open) event.preventDefault();
      close();
    } else if (event.key === 'Tab') {
      close();
    }
  }

  return (
    <div ref={fieldRef} className="relative w-full">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
        <Input
          id={id}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
          value={text ?? (selected ? labelToko(selected) : '')}
          autoComplete="off"
          maxLength={80}
          placeholder="Cari kode, nama, atau kota toko…"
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
            setActiveIndex(-1);
          }}
          onKeyDown={onKeyDown}
          {...invalidProps(id, error)}
        />
        <ChevronDown className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
      </div>
      {open && (
        <div
          className="absolute top-full right-0 left-0 z-30 mt-1.5 rounded-xl border border-brand-100 bg-white p-1.5 shadow-lg"
          onMouseDown={(e) => {
            if (e.target.closest('[role="option"]')) e.preventDefault();
          }}
        >
          <ul ref={listRef} id={listId} role="listbox" aria-label="Pilihan toko" className="max-h-64 overflow-y-auto overscroll-contain">
            {options.map((t, i) => (
              <li
                key={t.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={t.id === value}
                className={cx(
                  'flex cursor-pointer items-center gap-1 rounded-lg px-3 py-2 text-sm hover:bg-brand-50',
                  t.id === value && 'font-medium text-slate-900',
                  i === activeIndex && 'bg-brand-50 ring-1 ring-inset ring-brand-200',
                )}
                onClick={() => choose(t)}
              >
                <span className="min-w-0 flex-1 truncate">{labelToko(t)}</span>
                {onUbah && (
                  <button
                    type="button"
                    className="shrink-0 rounded p-1 text-slate-400 hover:bg-brand-50 hover:text-brand-700"
                    aria-label={`Ubah toko ${t.nama}`}
                    title="Ubah toko"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      close();
                      onUbah(t);
                    }}
                  >
                    <Pencil className="size-3.5" aria-hidden="true" />
                  </button>
                )}
                {onHapus && (
                  <button
                    type="button"
                    className="shrink-0 rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    aria-label={`Hapus toko ${t.nama}`}
                    title="Hapus toko"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      close();
                      onHapus(t);
                    }}
                  >
                    <Trash2 className="size-3.5" aria-hidden="true" />
                  </button>
                )}
              </li>
            ))}
            {options.length === 0 && (
              <li role="status" className="px-3 py-2 text-sm text-slate-500">
                {toko.length ? 'Toko tidak ditemukan' : 'Belum ada toko rekanan'}
              </li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
