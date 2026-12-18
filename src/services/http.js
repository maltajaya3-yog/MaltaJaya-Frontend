// Klien Axios ke backend Express `/api/v1`. Respons sukses berbentuk { success, message, data },
// error berbentuk { success: false, error: { code, message } } (API contract T02-D02).

import axios from 'axios';
import { ApiError } from './errors';
import { readSession } from './session';

const baseURL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

export const http = axios.create({ baseURL, timeout: 15_000, headers: { 'Content-Type': 'application/json' } });

let unauthorizedHandler = null;
/** Dipanggil saat API menolak token (401) di luar proses login, supaya sesi di browser ikut diakhiri. */
export function setHttpUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

http.interceptors.request.use((config) => {
  const token = readSession()?.token;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

http.interceptors.response.use(
  // Default: kembalikan `data` saja. Dengan `{ withMeta: true }` di config request,
  // kembalikan juga `meta` paginasi: { items, meta: { page, limit, total, total_pages } }.
  (res) => {
    if (res.config.responseType === 'blob') return res.data;
    return res.config.withMeta ? { items: res.data?.data ?? [], meta: res.data?.meta ?? null } : res.data?.data;
  },
  (err) => {
    if (!err.response) {
      throw new ApiError(0, 'Server tidak dapat dihubungi. Periksa koneksi atau coba lagi nanti.', { code: 'NETWORK_ERROR' });
    }
    const { status, data } = err.response;
    const code = data?.error?.code ?? 'UNKNOWN_ERROR';
    const message = data?.error?.message ?? 'Terjadi kesalahan. Coba lagi.';
    const isAuthCall = /\/auth\/(login|logout)$/.test(err.config.url);
    if (status === 401 && !isAuthCall) unauthorizedHandler?.();
    // `fields`: daftar field yang salah dari backend, mis. [{ field: 'sku_code', message }].
    const fields = Array.isArray(data?.error?.details) ? data.error.details : [];
    throw new ApiError(status, message, { code, fields });
  },
);
