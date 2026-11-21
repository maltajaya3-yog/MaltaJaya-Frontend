import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEMO_ACCOUNTS } from '../services/api';
import { ROLE_LABEL } from '../config/roles';
import { safeRedirectPath } from '../components/RouteGuards';
import { Button, Field, Input, Notice } from '../components/ui';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const target = safeRedirectPath(location.state?.from);
  if (user) return <Navigate to={target} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    if (!form.username.trim() || !form.password) {
      setError('Isi username dan password.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      await login(form.username, form.password);
      navigate(target, { replace: true });
    } catch (err) {
      setError(err.message || 'Gagal masuk.');
      setForm((f) => ({ ...f, password: '' }));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex size-11 items-center justify-center rounded-lg bg-brand-700 text-lg font-bold text-brand-50">M</div>
          <h1 className="text-lg font-semibold text-slate-900">Maltajaya</h1>
          <p className="text-sm text-slate-500">Sistem Operasional & Administrasi Internal</p>
        </div>

        <form onSubmit={onSubmit} noValidate className="card space-y-4 p-5">
          {error && <Notice tone="danger">{error}</Notice>}
          <Field label="Username" htmlFor="username">
            <Input
              id="username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={50}
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
            />
          </Field>
          <Field label="Password" htmlFor="password">
            <div className="relative">
              <Input
                id="password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                maxLength={128}
                className="pr-10"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute inset-y-0 right-0 flex items-center px-3 text-slate-400 hover:text-slate-700"
                aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
          </Field>
          <Button type="submit" loading={loading} className="w-full">
            {loading ? 'Memeriksa…' : 'Masuk'}
          </Button>
        </form>

        <div className="mt-4 rounded-lg border border-dashed border-slate-300 bg-white/60 p-4">
          <p className="text-xs font-medium text-slate-600">Akun demo (khusus prototype)</p>
          <p className="mt-0.5 text-xs text-slate-500">
            Password semua akun: <code className="rounded bg-slate-100 px-1">{DEMO_ACCOUNTS[0].password}</code>. Klik untuk mengisi.
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.username}
                type="button"
                onClick={() => {
                  setForm({ username: a.username, password: a.password });
                  setError('');
                }}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-700 hover:border-brand-400 hover:text-brand-800"
              >
                {ROLE_LABEL[a.role]}
              </button>
            ))}
          </div>
        </div>

        <p className="mt-6 text-center">
          <Link to="/" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-800">
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Kembali ke halaman depan
          </Link>
        </p>
      </div>
    </div>
  );
}
