import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown } from 'lucide-react';
import { Input, invalidProps } from '../../components/ui';
import { cx } from '../../lib/cx';
import { angka } from '../../lib/format';

const MAX_OPTIONS = 30;
const PANEL_WIDTH = 360;
const PANEL_HEIGHT = 272;
const VIEWPORT_PADDING = 12;
const ANCHOR_GAP = 6;

const normalize = (text) => text.trim().toUpperCase();

function findOptions(products, query) {
  if (!query) return products.slice(0, MAX_OPTIONS);

  const matches = products.filter(({ kode, nama }) => normalize(kode).includes(query) || normalize(nama).includes(query));
  const exactIndex = matches.findIndex(({ kode }) => normalize(kode) === query);
  if (exactIndex > 0) matches.unshift(...matches.splice(exactIndex, 1));
  return matches.slice(0, MAX_OPTIONS);
}

function positionPanel(panel, anchor) {
  const rect = anchor.getBoundingClientRect();
  const viewport = window.visualViewport;
  const top = (viewport?.offsetTop ?? 0) + VIEWPORT_PADDING;
  const left = (viewport?.offsetLeft ?? 0) + VIEWPORT_PADDING;
  const right = left + (viewport?.width ?? window.innerWidth) - 2 * VIEWPORT_PADDING;
  const bottom = top + (viewport?.height ?? window.innerHeight) - 2 * VIEWPORT_PADDING;
  const spaceBelow = bottom - rect.bottom - ANCHOR_GAP;
  const spaceAbove = rect.top - top - ANCHOR_GAP;
  const above = spaceBelow < PANEL_HEIGHT && spaceAbove > spaceBelow;
  const width = Math.min(Math.max(PANEL_WIDTH, rect.width), right - left);

  Object.assign(panel.style, {
    left: `${Math.max(left, Math.min(rect.left, right - width))}px`,
    width: `${width}px`,
    top: above ? 'auto' : `${rect.bottom + ANCHOR_GAP}px`,
    bottom: above ? `${window.innerHeight - rect.top + ANCHOR_GAP}px` : 'auto',
    maxHeight: `${Math.max(0, Math.min(PANEL_HEIGHT, above ? spaceAbove : spaceBelow))}px`,
    visibility: rect.bottom < top || rect.top > bottom ? 'hidden' : 'visible',
  });
}

function StockStatus({ product }) {
  const verified = product.saldoAwalTerverifikasi;
  return (
    <span className={cx(
      'shrink-0 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums',
      !verified ? 'bg-slate-100 text-slate-600' : product.stok === 0 ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800',
    )}>
      {verified ? (product.stok === 0 ? 'Stok habis' : `Stok ${angka(product.stok)}`) : 'Saldo awal belum diverifikasi'}
    </span>
  );
}

export default function KodeBarangCombobox({ id, label, value, products, inputRef, error, onChange, onSelect }) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const fieldRef = useRef(null);
  const fieldInputRef = useRef(null);
  const panelRef = useRef(null);
  const listRef = useRef(null);
  const query = normalize(value);
  const options = useMemo(() => (open ? findOptions(products, query) : []), [open, products, query]);
  const listId = `${id}-options`;
  const optionId = (index) => `${listId}-${index}`;

  function close() {
    setOpen(false);
    setActiveIndex(-1);
  }

  useLayoutEffect(() => {
    if (!open) return undefined;
    const panel = panelRef.current;
    const field = fieldRef.current;
    const viewport = window.visualViewport;
    const updatePosition = (event) => {
      if (event?.target instanceof Node && panel.contains(event.target)) return;
      positionPanel(panel, field);
    };
    const closeOutside = (event) => {
      if (!field.contains(event.target) && !panel.contains(event.target)) {
        setOpen(false);
        setActiveIndex(-1);
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    viewport?.addEventListener('resize', updatePosition);
    viewport?.addEventListener('scroll', updatePosition);
    document.addEventListener('pointerdown', closeOutside, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
      viewport?.removeEventListener('resize', updatePosition);
      viewport?.removeEventListener('scroll', updatePosition);
      document.removeEventListener('pointerdown', closeOutside, true);
    };
  }, [open]);

  useLayoutEffect(() => {
    listRef.current?.children[activeIndex]?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex]);

  function choose(product) {
    close();
    onSelect(product);
  }

  function handleKeyDown(event) {
    if (event.nativeEvent.isComposing) return;
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        const available = open ? options : findOptions(products, query);
        const last = available.length - 1;
        setOpen(true);
        if (last < 0) return;
        setActiveIndex((index) => (event.key === 'ArrowDown' ? Math.min(index + 1, last) : index < 0 ? last : Math.max(index - 1, 0)));
        break;
      }
      case 'Enter': {
        event.preventDefault();
        const product = options[activeIndex] ?? products.find(({ kode }) => normalize(kode) === query);
        if (product) choose(product);
        else setOpen(true);
        break;
      }
      case 'Escape':
        if (open) event.preventDefault();
        close();
        break;
      case 'Tab':
        close();
        break;
    }
  }

  return (
    <div
      ref={fieldRef}
      className="relative"
      onBlur={(event) => {
        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <Input
        ref={(node) => {
          fieldInputRef.current = node;
          inputRef(node);
        }}
        id={id}
        role="combobox"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-activedescendant={open && options[activeIndex] ? optionId(activeIndex) : undefined}
        value={value}
        maxLength={50}
        autoComplete="off"
        placeholder="P-001"
        className="pr-9"
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(event) => {
          onChange(event.target.value);
          setOpen(true);
          setActiveIndex(-1);
          if (panelRef.current) panelRef.current.scrollTop = 0;
        }}
        onKeyDown={handleKeyDown}
        {...invalidProps(id, error)}
      />
      <button
        type="button"
        tabIndex={-1}
        aria-label={`${open ? 'Tutup' : 'Tampilkan'} pilihan ${label.toLowerCase()}`}
        className="absolute inset-y-px right-px flex w-9 items-center justify-center rounded-r-lg text-slate-500 hover:bg-brand-50 hover:text-brand-700"
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          fieldInputRef.current?.focus();
          if (open) close();
          else setOpen(true);
        }}
      >
        <ChevronDown aria-hidden="true" className={cx('size-4', open && 'rotate-180 text-brand-700')} />
      </button>
      {open && createPortal(
        <div
          ref={panelRef}
          className="invisible fixed z-20 overflow-y-auto overscroll-contain rounded-xl border border-brand-100 bg-white p-1.5 shadow-lg"
          onMouseDown={(event) => {
            if (event.target.closest('[role="option"]')) event.preventDefault();
          }}
        >
          <ul ref={listRef} id={listId} role="listbox" aria-label={`Pilihan ${label.toLowerCase()}`}>
            {options.map((product, index) => (
              <li
                key={product.id}
                id={optionId(index)}
                role="option"
                aria-selected={index === activeIndex}
                className={cx(
                  'flex min-h-12 cursor-pointer flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg px-3 py-2 hover:bg-brand-50',
                  index === activeIndex && 'bg-brand-50 ring-1 ring-inset ring-brand-200',
                )}
                onClick={() => choose(product)}
              >
                <span className="min-w-0 flex-1 basis-32">
                  <span className="block text-sm font-semibold break-words text-brand-800">{product.kode}</span>
                  <span className="block text-xs break-words text-slate-600">{[product.nama, product.ukuran].filter(Boolean).join(' · ')}</span>
                </span>
                <StockStatus product={product} />
              </li>
            ))}
          </ul>
          {options.length === 0 && <p role="status" className="px-3 py-4 text-sm text-slate-600">Barang tidak ditemukan</p>}
        </div>,
        document.body,
      )}
    </div>
  );
}
