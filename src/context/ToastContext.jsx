// useToast() untuk komponen React. Tampilannya memakai mesin yang sama dengan notify (Toastify),
// jadi seluruh aplikasi hanya punya satu gaya notifikasi. Provider dipertahankan agar API lama
// (toast.success / error / info / promise) tetap bisa dipakai tanpa mengubah halaman.

import { createContext, useContext } from 'react';
import { notify } from '../lib/notify';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  return <ToastContext.Provider value={notify}>{children}</ToastContext.Provider>;
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast harus dipakai di dalam ToastProvider');
  return ctx;
}
