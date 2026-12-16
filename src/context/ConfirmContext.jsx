// Dialog konfirmasi untuk aksi yang berisiko (keluar, hapus, nonaktifkan, simpan yang tidak bisa dibatalkan).
// Pemakaian: const confirm = useConfirm(); if (!(await confirm({ title, message, confirmLabel, tone }))) return;

import { useCallback, useContext, useRef, useState } from 'react';
import { CircleCheck, CircleHelp, LogOut, TriangleAlert } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Modal } from '../components/ui/Modal';
import { cx } from '../lib/cx';
import { ConfirmContext } from './confirmContextObject';

// Ikon, kotak ikon, dan tombol konfirmasi selalu satu warna supaya artinya terbaca sekilas.
const TONES = {
  danger: { icon: TriangleAlert, box: 'bg-red-50 text-red-700', button: 'danger' },
  logout: { icon: LogOut, box: 'bg-red-50 text-red-700', button: 'danger' },
  warning: { icon: TriangleAlert, box: 'bg-amber-50 text-amber-700', button: 'warning' },
  success: { icon: CircleCheck, box: 'bg-emerald-50 text-emerald-700', button: 'success' },
  default: { icon: CircleHelp, box: 'bg-ink/[0.06] text-ink', button: 'primary' },
};

export function ConfirmProvider({ children }) {
  const [dialog, setDialog] = useState(null);
  const resolver = useRef(null);

  const confirm = useCallback(
    (options) =>
      new Promise((resolve) => {
        resolver.current?.(false);
        resolver.current = resolve;
        setDialog(options);
      }),
    [],
  );

  function close(result) {
    resolver.current?.(result);
    resolver.current = null;
    setDialog(null);
  }

  const tone = TONES[dialog?.tone] ?? TONES.default;
  const Icon = tone.icon;

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <Modal
        open={Boolean(dialog)}
        onClose={() => close(false)}
        size="sm"
        role="alertdialog"
        title={dialog?.title}
        footer={
          <>
            <Button variant="secondary" onClick={() => close(false)}>
              {dialog?.cancelLabel ?? 'Batal'}
            </Button>
            <Button variant={tone.button} onClick={() => close(true)}>
              {dialog?.confirmLabel ?? 'Ya, lanjutkan'}
            </Button>
          </>
        }
      >
        {dialog && (
          <div className="flex gap-4">
            <div className={cx('flex size-11 shrink-0 items-center justify-center rounded-ctl', tone.box)}>
              <Icon className="size-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 text-sm leading-relaxed text-slate-600">
              {dialog.message && <p>{dialog.message}</p>}
              {dialog.details?.length > 0 && (
                <dl className="mt-3 divide-y divide-ink/10 rounded-ctl border border-ink/10 text-[13px]">
                  {dialog.details.map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-4 px-3 py-2">
                      <dt className="text-slate-500">{label}</dt>
                      <dd className="text-right font-medium text-ink tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {dialog.note && <p className="mt-3 text-[13px] text-slate-500">{dialog.note}</p>}
            </div>
          </div>
        )}
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm() {
  const ctx = useContext(ConfirmContext);
  if (!ctx) throw new Error('useConfirm harus dipakai di dalam ConfirmProvider');
  return ctx;
}
