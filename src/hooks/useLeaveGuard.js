import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useConfirm } from '../context/ConfirmContext';

/**
 * Peringatan saat meninggalkan halaman yang isiannya belum disimpan:
 * - klik tautan di dalam aplikasi (menu samping, breadcrumb, tombol Batal) → dialog konfirmasi situs;
 * - muat ulang / tutup tab → dialog bawaan browser.
 * Tombol Back browser tidak bisa dicegat di BrowserRouter, jadi tidak tercakup.
 */
export function useLeaveGuard(dirty) {
  const confirm = useConfirm();
  const navigate = useNavigate();
  const dirtyRef = useRef(dirty);
  useEffect(() => {
    dirtyRef.current = dirty;
  });

  useEffect(() => {
    const onBeforeUnload = (e) => {
      if (!dirtyRef.current) return;
      e.preventDefault();
      e.returnValue = '';
    };
    const onClick = async (e) => {
      if (!dirtyRef.current || e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = e.target.closest?.('a[href]');
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      const url = new URL(a.href, window.location.href);
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      e.preventDefault();
      e.stopPropagation();
      const ok = await confirm({
        tone: 'warning',
        title: 'Tinggalkan halaman ini?',
        message: 'Isian di halaman ini belum disimpan. Kalau pindah sekarang, isiannya hilang.',
        confirmLabel: 'Tinggalkan',
        cancelLabel: 'Tetap di sini',
      });
      if (ok) {
        dirtyRef.current = false;
        navigate(url.pathname + url.search + url.hash);
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    document.addEventListener('click', onClick, true);
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload);
      document.removeEventListener('click', onClick, true);
    };
  }, [confirm, navigate]);
}
