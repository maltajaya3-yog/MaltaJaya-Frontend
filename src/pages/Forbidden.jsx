import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { ButtonLink } from '../components/ui';

export default function Forbidden() {
  return (
    <div className="mj-fade-up flex min-h-[60vh] flex-col justify-center px-2 py-16">
      <div className="flex size-14 items-center justify-center rounded-card bg-amber-50 text-amber-700">
        <ShieldAlert className="size-6" aria-hidden="true" />
      </div>
      <h1 className="display mt-6 max-w-xl text-[clamp(2.2rem,4.5vw,3.5rem)] text-ink">Akses tidak diizinkan.</h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-500">
        Halaman ini tidak termasuk wewenang peran Anda. Hubungi Owner atau Manajer bila memerlukan akses.
      </p>
      <div className="mt-8">
        <ButtonLink to="/beranda" variant="secondary">
          <ArrowLeft className="size-4" aria-hidden="true" /> Kembali ke beranda
        </ButtonLink>
      </div>
    </div>
  );
}
