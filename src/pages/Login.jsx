import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABEL } from '../config/roles';
import { safeRedirectPath } from '../components/RouteGuards';
import { Button } from '../components/ui';
import { notify } from '../lib/notify';
import WarehouseIllustration from '../components/WarehouseIllustration';
import BrandLogo from '../components/BrandLogo';

const inputCls =
  'block w-full rounded-lg border border-slate-300 bg-slate-50 py-2.5 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:ring-2 focus:ring-brand-600/20 focus:outline-none';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Halaman asal hanya dipakai bila peran yang login berhak membukanya.
  const targetFor = (role) => safeRedirectPath(location.state?.from, role);
  if (user) return <Navigate to={targetFor(user.role)} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    if (loading) return;
    const email = form.email.trim();
    if (!email || !form.password) {
      notify.error('Isi email dan password terlebih dahulu.');
      return;
    }
    if (!EMAIL_PATTERN.test(email)) {
      notify.error('Format email tidak valid.');
      return;
    }
    setLoading(true);
    try {
      const u = await login(email, form.password);
      notify.success(`Berhasil masuk sebagai ${ROLE_LABEL[u.role] ?? u.role}.`);
      navigate(targetFor(u.role), { replace: true });
    } catch (err) {
      notify.error(err.message || 'Gagal masuk. Coba lagi.');
      setForm((f) => ({ ...f, password: '' }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative grid min-h-dvh grid-cols-1 bg-white lg:grid-cols-2">
      {/* Kolom kiri: tombol kembali + form */}
      <div className="flex min-w-0 flex-col px-4 py-6 sm:px-10 lg:px-14">
        <div className="flex h-10 items-center justify-between">
          <Link to="/sistem" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-700 hover:text-brand-800">
            <ArrowLeft className="size-4" aria-hidden="true" />
            Halaman depan
          </Link>
          {/* Di layar kecil panel kanan disembunyikan, jadi logo tampil di sini */}
          <div className="lg:hidden">
            <BrandLogo />
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-sm rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_10px_40px_-12px_rgb(27_45_94/0.25)] sm:p-8">
            <p className="text-sm text-slate-500">Selamat datang</p>
            <h1 className="mt-1 text-4xl font-semibold tracking-tight text-slate-900">Masuk</h1>
            <p className="mt-2 text-sm text-slate-500">Sistem Operasional &amp; Administrasi Internal</p>

            <form onSubmit={onSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-700">
                  Email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-brand-700" aria-hidden="true" />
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
                    className={`${inputCls} pr-3`}
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-700">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-brand-700" aria-hidden="true" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    maxLength={128}
                    placeholder="••••••••"
                    className={`${inputCls} pr-10`}
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute inset-y-0 right-0 flex items-center px-3 text-brand-700 hover:text-brand-900"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <p className="text-right text-xs text-slate-500">
                Lupa password? <span className="font-medium text-brand-700">Hubungi manajer</span>
              </p>

              <Button
                type="submit"
                loading={loading}
                className="w-full bg-linear-to-b from-brand-600 to-brand-800 py-2.5 shadow-md shadow-brand-700/25 hover:from-brand-700 hover:to-brand-900"
              >
                {loading ? 'Memeriksa…' : 'Masuk'}
              </Button>
            </form>

            <p className="mt-6 text-center text-xs text-slate-500">
              Email dan password diberikan oleh manajer untuk setiap bagian.
            </p>
          </div>
        </div>

      </div>

      {/* Kolom kanan: ilustrasi */}
      <div className="relative hidden flex-col overflow-hidden bg-brand-50 px-14 py-6 lg:flex">
        <div className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-brand-100/70" aria-hidden="true" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 size-96 rounded-full bg-brand-100/50" aria-hidden="true" />

        <div className="relative flex h-10 items-center justify-end">
          <BrandLogo />
        </div>

        <div className="relative flex flex-1 flex-col items-center justify-center">
          <WarehouseIllustration className="w-full max-w-xl" />
          <div className="mt-4 max-w-md text-center">
            <p className="text-lg font-semibold text-slate-900">Stok, nota, produksi, dan kas dalam satu tempat</p>
            <p className="mt-1 text-sm text-slate-600">Kerajinan patung &amp; salib · Bantul, Yogyakarta</p>
          </div>
        </div>
      </div>

      {/* Garis tipis di bagian bawah seperti referensi */}
      <div className="pointer-events-none absolute inset-x-8 bottom-10 hidden h-px bg-brand-200 lg:block" aria-hidden="true" />
    </div>
  );
}
