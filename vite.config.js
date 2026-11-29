import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// CSP hanya untuk `vite preview` (build produksi). Saat dev, plugin React butuh inline script untuk HMR.
// Origin backend (dari VITE_API_BASE_URL) diizinkan di connect-src. Untuk deploy Vercel,
// tambahkan origin API produksi ke connect-src di vercel.json.
const buildCsp = (apiOrigin) =>
  [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self'",
    // Foto produk disajikan backend; blob: untuk pratinjau foto sebelum diunggah.
    `img-src 'self' data: blob: ${apiOrigin}`,
    `connect-src 'self' ${apiOrigin}`,
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, import.meta.dirname, 'VITE_');
  const apiOrigin = new URL(env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1').origin;
  return {
  plugins: [react(), tailwindcss()],
  server: { headers: securityHeaders },
  preview: { headers: { ...securityHeaders, 'Content-Security-Policy': buildCsp(apiOrigin) } },
  build: {
    sourcemap: false,
    // Font tidak boleh di-inline sebagai data: URI, karena CSP hanya mengizinkan font dari 'self'.
    assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
  },
  };
});
