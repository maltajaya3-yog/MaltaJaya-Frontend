import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { useResource } from '../../hooks/useResource';
import { api } from '../../services/api';
import { AsyncContent, Card, Tabs } from '../../components/ui';

// Dasbor Streamlit tim Data Science (repo MaltaJaya-DS) disematkan lewat iframe.
// `embed=true` menyembunyikan menu Streamlit, `compact=true` membuat judul halaman lebih ringkas.
// `token` (dari POST /analytics/ds-token, khusus Owner & Manajer) membuat dasbor membaca data asli
// dari database lewat backend, bukan data contoh. Token baru diminta tiap kali halaman dasbor dibuka.
const DS_URL = (import.meta.env.VITE_DS_DASHBOARD_URL || 'http://localhost:8501').replace(/\/+$/, '');

export const DS_PAGES = [
  { value: 'analisis_piutang', label: 'Piutang toko' },
  { value: 'analisis_penjualan_stok', label: 'Penjualan & stok' },
  { value: 'analisis_kas', label: 'Kas bulanan' },
  // Halaman default Streamlit (default=True) dilayani di "/", bukan "/ringkasan_eksekutif".
  { value: 'ringkasan_eksekutif', label: 'Ringkasan data', path: '' },
];

function dsUrl(page, token, embed) {
  const params = new URLSearchParams({ token });
  if (embed) {
    params.set('embed', 'true');
    params.set('compact', 'true');
  }
  const path = DS_PAGES.find((p) => p.value === page)?.path ?? page;
  return `${DS_URL}/${path}?${params}`;
}

export function DasborDataScience({
  title = 'Analisis data',
  pages = DS_PAGES,
  height = 1100,
  moreLink,
}) {
  const [page, setPage] = useState(pages[0].value);
  const tokenResource = useResource(() => api.analisis.dsToken(), [page]);
  const label = pages.find((p) => p.value === page)?.label;

  return (
    <Card
      title={title}
      actions={
        tokenResource.data && (
          <a
            href={dsUrl(page, tokenResource.data.token, false)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-ink"
          >
            Buka penuh <ExternalLink className="size-3.5" aria-hidden="true" />
            <span className="sr-only">(tab baru)</span>
          </a>
        )
      }
    >
      {pages.length > 1 && (
        <div className="px-5">
          <Tabs tabs={pages} value={page} onChange={setPage} label="Halaman dasbor data" />
        </div>
      )}
      <AsyncContent resource={tokenResource}>
        {({ token }) => (
          <iframe
            key={`${page}:${token}`}
            src={dsUrl(page, token, true)}
            title={`Dasbor data: ${label}`}
            className="block w-full border-0 bg-white"
            style={{ height }}
            loading="lazy"
          />
        )}
      </AsyncContent>
      <p className="flex flex-wrap items-center justify-between gap-2 px-5 py-3 text-xs text-slate-500">
        <span>
          Dasbor tim Data Science, memakai data langsung dari sistem. Bila kosong, pastikan dasbor berjalan di {DS_URL}.
        </span>
        {moreLink && (
          <Link to={moreLink.to} className="font-medium text-slate-700 hover:text-ink">
            {moreLink.label}
          </Link>
        )}
      </p>
    </Card>
  );
}
