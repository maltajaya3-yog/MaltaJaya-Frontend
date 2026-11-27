// Modul auth — backend sungguhan: POST /auth/login, GET /auth/me, POST /auth/logout.

import { cleanText } from '../../lib/validate';
import { http } from '../http';

/** Profil dari backend → bentuk yang dipakai komponen FE. */
const toUser = (u) => ({ id: u.id, nama: u.full_name, role: u.role });

export const authApi = {
  /** Login memakai email + password. */
  async login(email, password) {
    const data = await http.post('/auth/login', { email: cleanText(email, 254).toLowerCase(), password });
    return { token: data.access_token, expiresAt: data.expires_at, user: toUser(data.user) };
  },

  /** Token tetap dihapus di browser oleh pemanggil walau request ini gagal. */
  async logout() {
    await http.post('/auth/logout');
  },

  async me() {
    return toUser(await http.get('/auth/me'));
  },
};
