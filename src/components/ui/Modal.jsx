import { useContext, useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cx } from '../../lib/cx';
import { ConfirmContext } from '../../context/confirmContextObject';

const SIZES = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl' };

// Kunci scroll halaman selama ada modal terbuka. Lebar scrollbar yang hilang diganti padding-right
// supaya isi halaman tidak bergeser/melebar. Dihitung bertingkat agar modal di atas modal aman.
let lockCount = 0;
let saved = null;

function lockScroll() {
  if (lockCount++ > 0) return;
  const { style } = document.body;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  saved = { overflow: style.overflow, paddingRight: style.paddingRight };
  if (scrollbar > 0) {
    const current = parseFloat(getComputedStyle(document.body).paddingRight) || 0;
    style.paddingRight = `${current + scrollbar}px`;
  }
  style.overflow = 'hidden';
}

function unlockScroll() {
  if (lockCount === 0 || --lockCount > 0) return;
  document.body.style.overflow = saved?.overflow ?? '';
  document.body.style.paddingRight = saved?.paddingRight ?? '';
  saved = null;
}

export function Modal({ open, onClose, title, description, size = 'md', footer, children, role = 'dialog' }) {
  const panelRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const confirm = useContext(ConfirmContext);
  // Ditandai saat pengguna mengetik/mengubah isian form di dalam modal. Menutup modal yang
  // sudah diisi (tombol X, Esc, klik latar, atau tombol bertanda data-cancel) meminta konfirmasi dulu.
  const dirtyRef = useRef(false);
  const askingRef = useRef(false);

  async function requestClose() {
    if (askingRef.current) return;
    if (dirtyRef.current && confirm) {
      askingRef.current = true;
      const ok = await confirm({
        tone: 'warning',
        title: 'Buang isian yang belum disimpan?',
        message: 'Isian di formulir ini belum disimpan. Kalau ditutup sekarang, isiannya hilang.',
        confirmLabel: 'Buang isian',
        cancelLabel: 'Lanjut mengisi',
      });
      askingRef.current = false;
      if (!ok) return;
    }
    onCloseRef.current?.();
  }
  const requestCloseRef = useRef(requestClose);
  useEffect(() => {
    requestCloseRef.current = requestClose;
  });

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    if (!open) return undefined;
    dirtyRef.current = false;
    const previouslyFocused = document.activeElement;
    const panel = panelRef.current;
    const markDirty = (e) => {
      if (e.isTrusted && e.target.closest?.('form')) dirtyRef.current = true;
    };
    panel?.addEventListener('input', markDirty);
    panel?.addEventListener('change', markDirty);
    const first = panel?.querySelector('input:not([disabled]), select:not([disabled]), textarea:not([disabled])');
    (first ?? panel)?.focus();

    const onKey = (e) => {
      // Bila ada modal bertumpuk (mis. konfirmasi di atas form), hanya modal teratas yang merespons tombol.
      const dialogs = document.querySelectorAll('[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"]');
      if (dialogs[dialogs.length - 1] !== panel) return;
      if (e.key === 'Escape') requestCloseRef.current();
      if (e.key === 'Tab' && panel) {
        // Jaga fokus tetap di dalam modal
        const nodes = panel.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])');
        if (nodes.length === 0) return;
        const firstNode = nodes[0];
        const lastNode = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === firstNode) {
          e.preventDefault();
          lastNode.focus();
        } else if (!e.shiftKey && document.activeElement === lastNode) {
          e.preventDefault();
          firstNode.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    lockScroll();
    return () => {
      document.removeEventListener('keydown', onKey);
      panel?.removeEventListener('input', markDirty);
      panel?.removeEventListener('change', markDirty);
      unlockScroll();
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4 print:hidden">
      <div className="overlay-in absolute inset-0 bg-ink/40 backdrop-blur-[2px]" onClick={() => requestCloseRef.current()} aria-hidden="true" />
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cx(
          'modal-in relative flex max-h-[92vh] w-full flex-col rounded-t-card bg-[#fffdf9] shadow-[0_24px_60px_-20px_rgb(15_34_39/0.35)] outline-none sm:rounded-card',
          SIZES[size],
        )}
      >
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-2">
          <div>
            <h2 id={titleId} className="text-xl font-light tracking-[-0.025em] text-ink">
              {title}
            </h2>
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <button
            type="button"
            onClick={() => requestCloseRef.current()}
            className="btn-press -m-1 rounded-ctl p-1.5 text-slate-500 hover:bg-ink/[0.05] hover:text-ink"
            aria-label="Tutup"
          >
            <X className="size-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div
            className="flex justify-end gap-2 rounded-b-card bg-paper px-5 py-3"
            onClickCapture={(e) => {
              if (dirtyRef.current && e.target.closest('[data-cancel]')) {
                e.preventDefault();
                e.stopPropagation();
                requestCloseRef.current();
              }
            }}
          >
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
