import { http } from '../http';

// Modul AI: backend Express meneruskan ke layanan FastAPI MaltaJaya-AI.
// - POST/GET /ai/risk-runs  : skor risiko keterlambatan piutang per toko (Owner & Manajer)
// - POST/GET /ai/summaries  : ringkasan naratif dari angka agregat
// - POST /ai/catalog-analyze: estimasi harga wajar & audit salah ketik harga katalog

const LABEL = { tinggi: 'Tinggi', sedang: 'Sedang', rendah: 'Rendah' };
const KATEGORI_MODEL = { patung: 'PATUNG', salib: 'SALIB' };
const BAHAN_MODEL = { Fiberglass: 'NON_KAYU_RESIN' };

function toRun(r) {
  return {
    id: r.id,
    no: r.run_number,
    waktu: r.created_at,
    oleh: r.requested_by_name,
    model: `${r.model_name} v${r.model_version}`,
    hasil: r.results.map((h) => ({
      tokoId: h.customer_id,
      toko: h.customer_name,
      kota: h.city ?? '',
      skor: h.risk_score,
      label: LABEL[h.risk_label] ?? h.risk_label,
      faktor: h.top_factors ?? [],
      fitur: {
        rataTelat: h.metrics.avg_days_late ?? 0,
        umurTertua: h.metrics.oldest_overdue_days ?? 0,
        rasioLewat: h.metrics.overdue_ratio ?? 0,
        notaTerbuka: h.metrics.open_invoice_count ?? 0,
        sisa: h.metrics.outstanding ?? 0,
      },
    })),
  };
}

function toSummary(s) {
  return {
    id: s.id,
    runId: s.run_id,
    waktu: s.created_at,
    oleh: s.requested_by_name,
    sumber: s.provider,
    cadangan: s.is_fallback,
    teks: s.summary_text,
  };
}

/** "30 cm", "30", "30,5cm" -> 30 / 30.5; selain itu null. */
function parseUkuranCm(ukuran) {
  const m = String(ukuran ?? '').replace(',', '.').match(/(\d+(?:\.\d+)?)/);
  const n = m ? Number(m[1]) : NaN;
  return Number.isFinite(n) && n > 0 ? n : null;
}

export const aiApi = {
  async score() {
    return toRun(await http.post('/ai/risk-runs', undefined, { timeout: 60_000 }));
  },

  async runs() {
    return (await http.get('/ai/risk-runs', { params: { limit: 20 } })).map(toRun);
  },

  async summarize(runId) {
    return toSummary(await http.post('/ai/summaries', { run_id: runId }));
  },

  async summaries() {
    return (await http.get('/ai/summaries', { params: { limit: 50 } })).map(toSummary);
  },

  /** Cek harga wajar sebuah produk. Hasil: { subKategori, yakin, estimasi, rentang:[min,max], anomali, status, catatan[] }. */
  async cekHarga({ nama, kategori, bahan, ukuran, harga }) {
    const d = await http.post('/ai/catalog-analyze', {
      nama_barang: nama,
      // Model katalog dilatih untuk kategori PATUNG & SALIB; kategori lain dibiarkan ditebak dari nama.
      kategori: KATEGORI_MODEL[kategori] ?? null,
      // Jenis kayu tidak dicatat di master produk, jadi hanya fiberglass (resin) yang bisa dipetakan.
      bahan_kayu: BAHAN_MODEL[bahan] ?? null,
      ukuran_cm: parseUkuranCm(ukuran),
      input_price_idr: harga === '' || harga == null ? null : Number(harga),
    });
    return {
      subKategori: d.predicted_sub_category,
      yakin: d.sub_category_confidence,
      estimasi: d.estimated_fair_price_idr,
      rentang: d.fair_price_range_idr,
      anomali: d.price_anomaly_detected,
      status: d.audit_status,
      catatan: d.audit_notes ?? [],
    };
  },
};
