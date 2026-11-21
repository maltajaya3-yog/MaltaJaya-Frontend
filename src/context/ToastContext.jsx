import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, Info, LoaderCircle, X } from 'lucide-react';
import { cx } from '../lib/cx';

const ToastContext = createContext(null);
const DURATION = 4500;

const STYLE = {
  success: { icon: CircleCheck, cls: 'text-emerald-600' },
  error: { icon: CircleAlert, cls: 'text-red-600' },
  info: { icon: Info, cls: 'text-sky-600' },
  loading: { icon: LoaderCircle, cls: 'animate-spin text-slate-500' },
};

export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const seq = useRef(0);

  const dismiss = useCallback((id) => setItems((s) => s.filter((t) => t.id !== id)), []);

  const scheduleDismiss = useCallback((id) => setTimeout(() => dismiss(id), DURATION), [dismiss]);

  const push = useCallback(
    (type, message) => {
      const id = ++seq.current;
      setItems((s) => [...s.slice(-3), { id, type, message }]);
      if (type !== 'loading') scheduleDismiss(id);
      return id;
    },
    [scheduleDismiss],
  );

  const resolve = useCallback(
    (id, type, message) => {
      setItems((s) => s.map((t) => (t.id === id ? { ...t, type, message } : t)));
      scheduleDismiss(id);
    },
    [scheduleDismiss],
  );

  const api = useMemo(
    () => ({
      success: (m) => push('success', m),
      error: (m) => push('error', m),
      info: (m) => push('info', m),
      /** Menampilkan status "sedang diproses" lalu berhasil/gagal. Error tetap dilempar ulang. */
      async promise(promise, { loading = 'Memproses…', success = 'Berhasil.', error = 'Terjadi kesalahan.' } = {}) {
        const id = push('loading', loading);
        try {
          const result = await promise;
          resolve(id, 'success', typeof success === 'function' ? success(result) : success);
          return result;
        } catch (e) {
          resolve(id, 'error', e?.message || error);
          throw e;
        }
      },
    }),
    [push, resolve],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex flex-col items-center gap-2 p-4 sm:items-end print:hidden"
      >
        {items.map((t) => {
          const { icon: Icon, cls } = STYLE[t.type];
          return (
            <div
              key={t.id}
              role={t.type === 'error' ? 'alert' : 'status'}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm shadow-lg"
            >
              <Icon className={cx('mt-0.5 size-4 shrink-0', cls)} aria-hidden="true" />
              <p className="flex-1 text-slate-800">{t.message}</p>
              {t.type !== 'loading' && (
                <button
                  type="button"
                  onClick={() => dismiss(t.id)}
                  className="-m-1 rounded p-1 text-slate-400 hover:text-slate-700"
                  aria-label="Tutup notifikasi"
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast harus dipakai di dalam ToastProvider');
  return ctx;
}
