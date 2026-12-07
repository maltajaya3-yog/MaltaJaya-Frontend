import { useState } from 'react';
import { useResource } from './useResource';

/**
 * Data berhalaman dari server. `fetcher({ page, limit })` harus mengembalikan { rows, total, totalPages }.
 * `deps`: filter lain (nilai primitif); halaman kembali ke 1 lewat `setLimit` atau saat pemanggil memanggil `setPage(1)`.
 */
export function usePaged(fetcher, { limit: initialLimit = 5, deps = [] } = {}) {
  const [page, setPage] = useState(1);
  const [limit, setLimitState] = useState(initialLimit);
  // page & limit ikut disimpan di data, supaya teks "Menampilkan x–y" selalu cocok dengan baris yang tampil
  // (saat memuat halaman baru, data lama tetap ditampilkan sampai respons baru datang).
  const resource = useResource(async () => ({ ...(await fetcher({ page, limit })), page, limit }), [page, limit, ...deps]);
  const setLimit = (n) => {
    setLimitState(n);
    setPage(1);
  };
  return { ...resource, page, limit, setPage, setLimit };
}

/** Potong array di sisi klien untuk tabel yang datanya sudah lengkap di browser. */
export function paginate(rows, page, limit) {
  const totalPages = Math.max(1, Math.ceil(rows.length / limit));
  const current = Math.min(page, totalPages);
  return { rows: rows.slice((current - 1) * limit, current * limit), page: current, total: rows.length, totalPages };
}

/**
 * Pagination sisi klien untuk data yang sudah lengkap di browser.
 * Halaman kembali ke 1 saat `resetKey` berubah (mis. filter/pencarian berganti).
 */
export function useLocalPage(rows, { limit: initialLimit = 10, resetKey = '' } = {}) {
  const [page, setPage] = useState(1);
  const [limit, setLimitState] = useState(initialLimit);
  const [lastKey, setLastKey] = useState(resetKey);
  if (lastKey !== resetKey) {
    setLastKey(resetKey);
    setPage(1);
  }
  const setLimit = (n) => {
    setLimitState(n);
    setPage(1);
  };
  return { ...paginate(rows, page, limit), limit, setPage, setLimit };
}
