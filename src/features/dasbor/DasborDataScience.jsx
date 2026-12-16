import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Card, Tabs } from '../../components/ui';

// Dasbor Streamlit tim Data Science disematkan lewat iframe. `embed=true` menyembunyikan menu Streamlit,
// `compact=true` membuat judul halaman lebih ringkas (lihat MaltaJaya-DS/streamlit_app.py).
const DS_URL = (import.meta.env.VITE_DS_DASHBOARD_URL || 'http://localhost:8501').replace(/\/+$/, '');

const PAGES = [
  { value: 'analisis_piutang', label: 'Piutang toko' },
  { value: 'analisis_penjualan_stok', label: 'Penjualan & stok' },
  { value: 'analisis_kas', label: 'Kas bulanan' },
  { value: 'ringkasan_eksekutif', label: 'Ringkasan data' },
];

export function DasborDataScience() {
  const [page, setPage] = useState(PAGES[0].value);
  const src = `${DS_URL}/${page}?embed=true&compact=true`;
  return (
    <Card
      title="Analisis data"
      actions={
        <a
          href={`${DS_URL}/${page}`}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-ink"
        >
          Buka penuh <ExternalLink className="size-3.5" aria-hidden="true" />
          <span className="sr-only">(tab baru)</span>
        </a>
      }
    >
      <div className="px-5">
        <Tabs tabs={PAGES} value={page} onChange={setPage} label="Halaman dasbor data" />
      </div>
      <iframe
        key={page}
        src={src}
        title={`Dasbor data: ${PAGES.find((p) => p.value === page)?.label}`}
        className="block h-[1100px] w-full border-0 bg-white"
        loading="lazy"
      />
      <p className="px-5 py-3 text-xs text-slate-500">
        Dasbor dibuat tim Data Science (Streamlit). Bila kosong, pastikan dasbor berjalan di {DS_URL}.
      </p>
    </Card>
  );
}
