// Modul akun — backend sungguhan: /users (hanya Owner & Manajer).

import { cleanText } from '../../lib/validate';
import { http } from '../http';

const toAkun = (u) => ({
  id: u.id,
  nama: u.full_name,
  email: u.email,
  role: u.role,
  aktif: u.is_active,
  loginTerakhir: u.last_login_at,
  dibuat: u.created_at,
});

// Nama field backend → nama field form FE.
const FIELD_FE = { full_name: 'nama', email: 'email', role: 'role', password: 'password' };

async function withFieldErrors(promise) {
  try {
    return await promise;
  } catch (err) {
    const first = err.details?.fields?.find((f) => FIELD_FE[f.field]);
    if (first) err.details.field = FIELD_FE[first.field];
    throw err;
  }
}

function toBody(input) {
  const body = {};
  if (input.nama !== undefined) body.full_name = cleanText(input.nama, 120);
  if (input.email !== undefined) body.email = cleanText(input.email, 254).toLowerCase();
  if (input.role !== undefined) body.role = input.role;
  if (input.aktif !== undefined) body.is_active = input.aktif;
  if (input.password) body.password = input.password;
  return body;
}

export const akunApi = {
  /**
   * GET /users — berhalaman. Filter: role, status (active|inactive|all), q.
   * Hasil: { rows, page, limit, total, totalPages, perRole: { owner_manager: n, ... } }.
   */
  async list({ role = '', status = 'all', q = '', page = 1, limit = 10 } = {}) {
    const params = { status, page, limit };
    if (role) params.role = role;
    if (q) params.search = cleanText(q, 100);
    const { items, meta } = await http.get('/users', { params, withMeta: true });
    return {
      rows: items.map(toAkun),
      page: meta?.page ?? page,
      limit: meta?.limit ?? limit,
      total: meta?.total ?? items.length,
      totalPages: Math.max(1, meta?.total_pages ?? 1),
      perRole: meta?.role_counts ?? {},
    };
  },

  /** POST /users */
  async create(input) {
    return toAkun(await withFieldErrors(http.post('/users', toBody(input))));
  },

  /** PATCH /users/:id — password diisi = reset password. */
  async update(id, input) {
    return toAkun(await withFieldErrors(http.patch(`/users/${encodeURIComponent(id)}`, toBody(input))));
  },

  /** DELETE /users/:id — hasil `mode`: 'deleted' atau 'deactivated' (akun punya riwayat aktivitas). */
  async remove(id) {
    return http.delete(`/users/${encodeURIComponent(id)}`);
  },
};
