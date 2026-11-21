import { ButtonLink } from '../components/ui';

export default function NotFound() {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-14 text-center">
      <p className="text-sm font-medium text-slate-400">404</p>
      <h1 className="text-base font-semibold text-slate-900">Halaman tidak ditemukan</h1>
      <p className="text-sm text-slate-500">Alamat yang dibuka tidak ada atau sudah dipindahkan.</p>
      <ButtonLink to="/beranda" variant="secondary" className="mt-3">
        Kembali ke beranda
      </ButtonLink>
    </div>
  );
}
