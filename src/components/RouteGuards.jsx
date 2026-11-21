import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import Forbidden from '../pages/Forbidden';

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

/** Hanya izinkan redirect ke path internal (cegah open redirect seperti `//situs-lain.com`). */
export function safeRedirectPath(value) {
  if (typeof value !== 'string') return HOME_PATH;
  if (!value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return HOME_PATH;
  if (value === '/' || value === '/login') return HOME_PATH;
  return value;
}
