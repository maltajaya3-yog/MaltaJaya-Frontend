import { useContext, useEffect, useRef } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cx } from '../../lib/cx';
import { ConfirmContext } from '../../context/confirmContextObject';

const SIZES = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

// Perilaku dialog (fokus terkunci di dalam, Esc, klik latar, kunci scroll, tumpukan dialog, aria) dari
// Radix Dialog yang headless; seluruh tampilan tetap class Tailwind milik sistem desain kita sendiri.
export function Modal({ open, onClose, title, description, size = 'md', footer, children, role = 'dialog' }) {
  const panelRef = useRef(null);
  const confirm = useContext(ConfirmContext);
  // Ditandai saat pengguna mengetik/mengubah isian form di dalam modal. Menutup modal yang
  // sudah diisi (tombol X, Esc, klik latar, atau tombol bertanda data-cancel) meminta konfirmasi dulu.
  const dirtyRef = useRef(false);
  const askingRef = useRef(false);
  const returnFocusRef = useRef(null);

  async function requestClose() {
    if (askingRef.current) return;
    if (dirtyRef.current && confirm) {
      askingRef.current = true;
      const ok = await confirm({
        tone: 'danger',
        title: 'Buang isian yang belum disimpan?',
        message: 'Isian di formulir ini belum disimpan. Kalau ditutup sekarang, isiannya hilang.',
        confirmLabel: 'Buang isian',
        cancelLabel: 'Lanjut mengisi',
      });
      askingRef.current = false;
      if (!ok) return;
    }
    onClose?.();
  }

  useEffect(() => {
    if (open) dirtyRef.current = false;
  }, [open]);

  // Lewat event React (bukan addEventListener) karena isi Radix Portal baru terpasang setelah render pertama.
  const markDirty = (e) => {
    if (e.nativeEvent?.isTrusted && e.target.closest?.('form')) dirtyRef.current = true;
  };

  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && requestClose()}>
      <Dialog.Portal>
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4 print:hidden">
          <Dialog.Overlay className="overlay-in absolute inset-0 bg-ink/40 backdrop-blur-[2px]" />
          <Dialog.Content
            ref={panelRef}
            onCloseAutoFocus={(e) => {
              // Radix hanya mengembalikan fokus ke Dialog.Trigger; modal kita dibuka dari tombol biasa.
              e.preventDefault();
              returnFocusRef.current?.focus?.();
            }}
            onInput={markDirty}
            onChange={markDirty}
            role={role}
            {...(description ? {} : { 'aria-describedby': undefined })}
            onOpenAutoFocus={(e) => {
              // Fokus ke isian pertama; bila tidak ada isian, ke panel itu sendiri (bukan tombol tutup) seperti sebelumnya.
              e.preventDefault();
              returnFocusRef.current = document.activeElement;
              const first = panelRef.current?.querySelector('input:not([disabled]), select:not([disabled]), textarea:not([disabled])');
              (first ?? panelRef.current)?.focus();
            }}
            className={cx(
              'modal-in relative flex max-h-[92vh] w-full flex-col rounded-t-card bg-[#fffdf9] shadow-[0_24px_60px_-20px_rgb(15_34_39/0.35)] outline-none sm:rounded-card',
              SIZES[size],
            )}
          >
            <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-2">
              <div>
                <Dialog.Title className="text-xl font-light tracking-[-0.025em] text-ink">{title}</Dialog.Title>
                {description && <Dialog.Description className="mt-0.5 text-sm text-slate-500">{description}</Dialog.Description>}
              </div>
              <Dialog.Close className="btn-press -m-1 rounded-ctl p-1.5 text-slate-500 hover:bg-ink/[0.05] hover:text-ink" aria-label="Tutup">
                <X className="size-5" />
              </Dialog.Close>
            </div>
            <div className="overflow-y-auto px-5 py-4">{children}</div>
            {footer && (
              <div
                className="flex justify-end gap-2 rounded-b-card bg-paper px-5 py-3"
                onClickCapture={(e) => {
                  if (dirtyRef.current && e.target.closest('[data-cancel]')) {
                    e.preventDefault();
                    e.stopPropagation();
                    requestClose();
                  }
                }}
              >
                {footer}
              </div>
            )}
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
