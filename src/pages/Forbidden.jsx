import { ShieldAlert } from 'lucide-react';
import { ButtonLink } from '../components/ui';

export default function Forbidden() {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-14 text-center">
      <ShieldAlert className="size-8 text-slate-400" aria-hidden="true" />
      <h1 className="text-base font-semibold text-slate-900">Akses tidak diizinkan</h1>
      <p className="max-w-sm text-sm text-slate-500">Halaman ini tidak termasuk wewenang peran Anda. Hubungi Owner atau Manajer bila perlu akses.</p>
      <ButtonLink to="/beranda" variant="secondary" className="mt-3">
        Kembali ke beranda
      </ButtonLink>
    </div>
  );
}
