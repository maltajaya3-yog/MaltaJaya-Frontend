import { useEffect, useState } from 'react';
import { http } from '../services/http';

// Endpoint foto privat harus berada di API yang dikonfigurasi. Token tidak dikirim ke URL eksternal.
function privateImagePath(url) {
  if (!url) return null;
  const api = new URL(http.defaults.baseURL, window.location.origin);
  const image = new URL(url, window.location.origin);
  const prefix = api.pathname.replace(/\/$/, '');
  const relativePath = image.pathname.slice(prefix.length);
  if (image.origin !== api.origin || !image.pathname.startsWith(`${prefix}/`)) return null;
  if (!/^\/products\/[0-9a-f-]{36}\/image$/.test(relativePath)) return null;
  return relativePath + image.search;
}

/** Ambil foto privat menggunakan sesi aplikasi; foto lokal lama dapat dimuat langsung. */
export function useStoredImage(url) {
  const requestPath = privateImagePath(url);
  const [stored, setStored] = useState(null);

  useEffect(() => {
    if (!requestPath) return;
    const controller = new AbortController();
    let objectUrl;
    http.get(requestPath, { responseType: 'blob', signal: controller.signal })
      .then((image) => {
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(image);
        setStored({ source: url, objectUrl });
      })
      .catch(() => {
        if (!controller.signal.aborted) setStored({ source: url, objectUrl: null });
      });
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [requestPath, url]);

  return requestPath ? (stored?.source === url ? stored.objectUrl : null) : url;
}
