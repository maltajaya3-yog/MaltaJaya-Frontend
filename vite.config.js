import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const securityHeaders = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

// CSP hanya untuk `vite preview` (build produksi). Saat dev, plugin React butuh inline script untuk HMR.
// Saat backend sudah ada, tambahkan origin API ke connect-src.
const csp = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { headers: securityHeaders },
  preview: { headers: { ...securityHeaders, 'Content-Security-Policy': csp } },
  build: {
    sourcemap: false,
    // Font tidak boleh di-inline sebagai data: URI, karena CSP hanya mengizinkan font dari 'self'.
    assetsInlineLimit: (file) => (/\.(woff2?|ttf|otf)$/.test(file) ? false : undefined),
  },
});
