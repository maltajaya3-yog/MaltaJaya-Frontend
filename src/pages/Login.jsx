import { useRef, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABEL } from '../config/roles';
import { safeRedirectPath } from '../components/RouteGuards';
import { Button, Notice } from '../components/ui';
import { notify } from '../lib/notify';
import BrandLogo from '../components/BrandLogo';

const inputCls = 'input py-2.5 pl-10 text-[15px] aria-[invalid=true]:border-red-500 aria-[invalid=true]:focus:ring-red-500/20';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const formRef = useRef(null);
  const emailRef = useRef(null);
  const passwordRef = useRef(null);

  // Halaman asal hanya dipakai bila peran yang login berhak membukanya.
  const targetFor = (role) => safeRedirectPath(location.state?.from, role);
  if (user) return <Navigate to={targetFor(user.role)} replace />;

  // Mainkan ulang animasi goyang tanpa me-remount form (fokus input tetap terjaga).
  function shakeForm() {
    const el = formRef.current;
    if (!el) return;
    el.classList.remove('mj-shake');
    void el.offsetWidth;
    el.classList.add('mj-shake');
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (loading) return;
    const email = form.email.trim();
    const next = {};
    if (!email) next.email = 'Email wajib diisi.';
    else if (!EMAIL_PATTERN.test(email)) next.email = 'Format email belum benar, contoh: nama@maltajaya.test.';
    if (!form.password) next.password = 'Password wajib diisi.';
    setErrors(next);
    if (next.email || next.password) {
      shakeForm();
      (next.email ? emailRef : passwordRef).current?.focus();
      return;
    }
    setLoading(true);
    try {
      const u = await login(email, form.password);
      notify.success(`Berhasil masuk sebagai ${ROLE_LABEL[u.role] ?? u.role}.`);
      navigate(targetFor(u.role), { replace: true });
    } catch (err) {
      const wrong = err?.status === 401 || err?.status === 400;
      setErrors({
        form: {
          title: err?.status === 0 ? 'Server tidak dapat dihubungi' : wrong ? 'Email atau password salah' : 'Gagal masuk',
          body:
            err?.status === 0
              ? 'Periksa koneksi internet atau pastikan server sistem sedang berjalan.'
              : wrong
                ? 'Periksa kembali email dan password Anda. Huruf besar dan kecil dibedakan.'
                : err?.message || 'Terjadi kesalahan. Coba lagi sebentar lagi.',
        },
        password: wrong ? ' ' : undefined,
      });
      shakeForm();
      setForm((f) => ({ ...f, password: '' }));
      passwordRef.current?.focus();
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-dvh grid-cols-1 bg-alabaster text-ink lg:grid-cols-[1fr_1.05fr]">
      {/* Kolom kiri: kembali ke situs + form */}
      <div className="flex min-w-0 flex-col px-5 py-6 sm:px-10 lg:px-14">
        <div className="flex h-10 items-center justify-between">
          <Link
            to="/"
            className="group inline-flex min-h-10 items-center gap-1.5 rounded-chip text-sm font-medium text-ink-soft transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
          >
            <ArrowLeft className="size-4 transition-transform duration-200 group-hover:-translate-x-0.5" aria-hidden="true" />
            Halaman depan
          </Link>
          <div className="lg:hidden">
            <BrandLogo />
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-12">
          <div className="hero-enter w-full max-w-sm">
            <h1 className="display text-[2.6rem] text-ink">Masuk</h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
              Sistem operasional &amp; administrasi internal Studio Malta.
            </p>

            <form ref={formRef} onSubmit={onSubmit} noValidate className="mt-8 space-y-5">
              {errors.form && (
                <Notice tone="danger" title={errors.form.title}>
                  {errors.form.body}
                </Notice>
              )}
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-medium text-ink">
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone" aria-hidden="true" />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoComplete="username"
                    autoCapitalize="none"
                    spellCheck={false}
                    maxLength={254}
                    placeholder="nama@maltajaya.test"
                    ref={emailRef}
                    aria-invalid={errors.email ? true : undefined}
                    aria-describedby={errors.email ? 'email-error' : undefined}
                    className={`${inputCls} pr-3`}
                    value={form.email}
                    onChange={(e) => {
                      setForm({ ...form, email: e.target.value });
                      if (errors.email || errors.form) setErrors((x) => ({ ...x, email: undefined, form: undefined }));
                    }}
                  />
                </div>
                {errors.email && (
                  <p id="email-error" className="mj-fade-up mt-1.5 text-[13px] text-red-700">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-ink">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-stone" aria-hidden="true" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    maxLength={128}
                    placeholder="••••••••"
                    ref={passwordRef}
                    aria-invalid={errors.password ? true : undefined}
                    aria-describedby={errors.password?.trim() ? 'password-error' : undefined}
                    className={`${inputCls} pr-11`}
                    value={form.password}
                    onChange={(e) => {
                      setForm({ ...form, password: e.target.value });
                      if (errors.password || errors.form) setErrors((x) => ({ ...x, password: undefined, form: undefined }));
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="btn-press absolute inset-y-1 right-1 flex items-center rounded-chip px-2.5 text-stone hover:bg-ink/[0.05] hover:text-ink focus-visible:outline-2 focus-visible:outline-ink"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {errors.password?.trim() && (
                  <p id="password-error" className="mj-fade-up mt-1.5 text-[13px] text-red-700">
                    {errors.password}
                  </p>
                )}
              </div>

              <Button type="submit" loading={loading} className="h-12 w-full text-[15px]">
                {loading ? 'Memeriksa…' : 'Masuk'}
              </Button>
            </form>

            <p className="mt-6 text-sm leading-relaxed text-stone">
              Email dan password diberikan manajer untuk setiap bagian. Lupa password? Hubungi manajer.
            </p>
          </div>
        </div>
      </div>

      {/* Kolom kanan: bidang malam dengan foto suasana, seperti situs perusahaan */}
      <div className="relative hidden p-3 lg:block">
        <div className="surface-night relative flex h-full flex-col overflow-hidden rounded-card">
          <img
            src="/media/custom-besar.jpg"
            alt=""
            className="absolute inset-0 size-full object-cover opacity-45"
            decoding="async"
          />
          <div className="absolute inset-0 bg-linear-to-t from-night via-night/70 to-night/20" aria-hidden="true" />
          <div className="relative flex justify-end p-8">
            <BrandLogo variant="gold" />
          </div>
          <div className="relative mt-auto max-w-lg p-10">
            <p className="display text-[clamp(2rem,3vw,2.75rem)] text-alabaster">Stok, nota, produksi, dan kas dalam satu tempat.</p>
            <p className="mt-4 text-[15px] text-mist">Kerajinan patung &amp; salib · Bantul, Yogyakarta</p>
          </div>
        </div>
      </div>
    </div>
  );
}
