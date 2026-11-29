// Satu-satunya mesin notifikasi aplikasi (Toastify JS): muncul di atas-tengah, punya ikon,
// judul, pesan, tombol tutup, dan garis waktu. Dipakai langsung (notify.success) maupun lewat
// useToast() di React. Teks selalu dipasang dengan textContent, jadi pesan dari server aman.

import Toastify from 'toastify-js';
import 'toastify-js/src/toastify.css';
import '../styles/toast.css';

const DURATION = 3000;

// Ikon SVG statis (gaya lucide). Tidak pernah berisi data dari pengguna.
const ICONS = {
  success: '<path d="M20 6 9 17l-5-5"/>',
  error: '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  loading: '<path d="M21 12a9 9 0 1 1-6.219-8.56"/>',
};

const TITLES = { success: 'Berhasil', error: 'Gagal', info: 'Informasi', loading: 'Memproses' };

function svg(type) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  el.setAttribute('viewBox', '0 0 24 24');
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = ICONS[type];
  return el;
}

function buildNode(type, message, onClose, duration) {
  const root = document.createElement('div');
  root.className = 'mj-toast__body';

  const icon = document.createElement('span');
  icon.className = 'mj-toast__icon';
  icon.append(svg(type));

  const text = document.createElement('div');
  text.className = 'mj-toast__text';
  const title = document.createElement('p');
  title.className = 'mj-toast__title';
  title.textContent = TITLES[type];
  const msg = document.createElement('p');
  msg.className = 'mj-toast__message';
  msg.textContent = message;
  text.append(title, msg);

  root.append(icon, text);

  if (type !== 'loading') {
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'mj-toast__close';
    close.setAttribute('aria-label', 'Tutup notifikasi');
    close.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>';
    close.addEventListener('click', onClose);
    root.append(close);

    const bar = document.createElement('span');
    bar.className = 'mj-toast__progress';
    bar.style.animationDuration = `${duration}ms`;
    root.append(bar);
  }
  return root;
}

function show(type, message, { duration = type === 'loading' ? -1 : DURATION } = {}) {
  let instance;
  const node = buildNode(type, String(message ?? ''), () => instance?.hideToast(), duration);
  instance = Toastify({
    node,
    duration,
    gravity: 'top',
    position: 'center',
    offset: { y: 16 },
    stopOnFocus: true, // jeda saat kursor di atas toast (garis waktu ikut berhenti lewat CSS)
    className: `mj-toast mj-toast--${type}`,
    ariaLive: type === 'error' ? 'assertive' : 'polite',
    style: { background: 'none' },
  });
  instance.showToast();
  return { hide: () => instance.hideToast() };
}

export const notify = {
  success: (message) => show('success', message),
  error: (message) => show('error', message),
  info: (message) => show('info', message),
  /** Toast "sedang diproses" yang tetap tampil sampai .hide() dipanggil. */
  loading: (message) => show('loading', message),
  /** Tampilkan proses → berhasil/gagal. Error dilempar ulang agar pemanggil tetap bisa menanganinya. */
  async promise(promise, { loading = 'Memproses…', success = 'Berhasil.', error = 'Terjadi kesalahan.' } = {}) {
    const pending = show('loading', loading);
    try {
      const result = await promise;
      pending.hide();
      show('success', typeof success === 'function' ? success(result) : success);
      return result;
    } catch (e) {
      pending.hide();
      show('error', e?.message || error);
      throw e;
    }
  },
};
