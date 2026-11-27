import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { can as canRole } from '../config/roles';
import { api, setUnauthorizedHandler } from '../services/api';
import { clearSession, readSession, writeSession } from '../services/session';
import { notify } from '../lib/notify';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => readSession());

  const endSession = useCallback(() => {
    clearSession();
    setSession(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (readSession()) notify.info('Sesi berakhir. Silakan masuk kembali.');
      endSession();
    });
    return () => setUnauthorizedHandler(null);
  }, [endSession]);

  // Sinkronkan profil dengan "server" saat aplikasi dibuka, supaya peran yang dipakai
  // menu selalu berasal dari server, bukan dari data yang bisa diubah di browser.
  const token = session?.token;
  useEffect(() => {
    if (!token) return;
    let alive = true;
    api.auth
      .me()
      .then((user) => {
        if (!alive) return;
        setSession((s) => {
          if (!s || s.token !== token) return s;
          if (s.user.role === user.role && s.user.nama === user.nama) return s;
          const next = { ...s, user };
          writeSession(next);
          return next;
        });
      })
      .catch(() => {
        // 401 sudah ditangani oleh unauthorizedHandler
      });
    return () => {
      alive = false;
    };
  }, [token]);

  // Logout otomatis saat sesi kedaluwarsa.
  useEffect(() => {
    if (!session) return;
    const ms = Math.max(0, session.expiresAt - Date.now());
    const t = setTimeout(endSession, Math.min(ms, 2 ** 31 - 1));
    return () => clearTimeout(t);
  }, [session, endSession]);

  const login = useCallback(async (username, password) => {
    const s = await api.auth.login(username, password);
    writeSession(s);
    setSession(s);
    return s.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.auth.logout();
    } catch {
      // Token tetap dihapus di browser walau server tidak bisa dihubungi.
    } finally {
      endSession();
      notify.success('Berhasil keluar. Sampai jumpa!');
    }
  }, [endSession]);

  const value = useMemo(
    () => ({
      user: session?.user ?? null,
      role: session?.user.role ?? null,
      login,
      logout,
      can: (permission) => canRole(session?.user.role, permission),
    }),
    [session, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam AuthProvider');
  return ctx;
}
