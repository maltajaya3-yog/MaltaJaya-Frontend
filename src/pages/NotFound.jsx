import { ArrowLeft } from 'lucide-react';
import { ButtonLink } from '../components/ui';

export default function NotFound() {
  return (
    <div className="mj-fade-up flex min-h-[60vh] flex-col justify-center px-2 py-16">
      <p className="text-[13px] text-stone">Kode 404</p>
      <h1 className="display mt-4 max-w-xl text-[clamp(2.4rem,5vw,4rem)] text-ink">Halaman ini tidak ditemukan.</h1>
      <p className="mt-4 max-w-md text-[15px] leading-relaxed text-slate-500">
        Alamat yang dibuka tidak ada atau sudah dipindahkan. Pilih menu di samping atau kembali ke beranda.
      </p>
      <div className="mt-8">
        <ButtonLink to="/beranda" variant="secondary">
          <ArrowLeft className="size-4" aria-hidden="true" /> Kembali ke beranda
        </ButtonLink>
      </div>
    </div>
  );
}
