import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Forbidden from '../pages/Forbidden';
import { can } from '../config/roles';
import { findNavItem } from './layout/nav';

export function RequireAuth({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return children;
}

/** Menyembunyikan halaman dari peran yang tidak berwenang. Backend tetap wajib menolak request-nya. */
export function RequirePerm({ perm, children }) {
  const { can } = useAuth();
  return can(perm) ? children : <Forbidden />;
}

export const HOME_PATH = '/beranda';

/**
 * Hanya izinkan redirect ke path internal (cegah open redirect seperti `//situs-lain.com`).
 * Bila `role` diberikan, path yang bukan wewenang peran itu diganti Beranda. Contoh: QC logout di /qc,
 * lalu Produksi login di tab yang sama -> Produksi dibawa ke Beranda, bukan ke halaman "Akses tidak diizinkan".
 */
export function safeRedirectPath(value, role) {
  if (typeof value !== 'string') return HOME_PATH;
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return HOME_PATH;
  if (value === '/' || value === '/login') return HOME_PATH;
  if (role !== undefined) {
    const perm = findNavItem(value)?.perm;
    if (perm && !can(role, perm)) return HOME_PATH;
  }
  return value;
}
