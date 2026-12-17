// Master karyawan — backend /employees (hanya Owner & Manajer).
// Perajin borongan dipakai di batch produksi; karyawan harian dipakai di absensi dan payroll.

import { cleanText } from '../../lib/validate';
import { http } from '../http';
import { clearPerajinCache } from './productionQc';

export const JENIS_KARYAWAN = Object.freeze({
  borongan: 'Perajin borongan',
  harian: 'Karyawan harian',
});

// Bagian per jenis pekerja (permintaan PIC). Disimpan di kolom kelompok (team_group); jenis tetap
// `borongan` / `harian`, jadi batch produksi, absensi, dan perhitungan gaji tidak berubah.
export const BAGIAN = Object.freeze({
  borongan: Object.freeze({ Cetak: 'Borongan Cetak', Prodo: 'Borongan Prodo', Cat: 'Borongan Cat' }),
  harian: Object.freeze({ Rias: 'Harian Rias', Plastik: 'Harian Plastik' }),
});

const JENIS_SINGKAT = { borongan: 'Borongan', harian: 'Harian' };

/** Bagian yang cocok dengan kelompok karyawan untuk jenis ini (tanpa beda huruf besar/kecil), atau null. */
export function bagianKaryawan(jenis, kelompok) {
  const k = String(kelompok ?? '').trim().toLowerCase();
  return Object.keys(BAGIAN[jenis] ?? {}).find((b) => b.toLowerCase() === k) ?? null;
}

/** Label jenis untuk ditampilkan, mis. "Borongan Cetak" atau "Harian Rias". */
export function labelJenis(karyawan) {
  const daftar = BAGIAN[karyawan.jenis];
  if (!daftar) return JENIS_KARYAWAN[karyawan.jenis] ?? karyawan.jenis;
  const bagian = bagianKaryawan(karyawan.jenis, karyawan.kelompok);
  return bagian ? daftar[bagian] : `${JENIS_SINGKAT[karyawan.jenis]} (bagian belum diisi)`;
}

const toKaryawan = (row) => ({
  id: row.id,
  kode: row.employee_code,
  nama: row.full_name,
  panggilan: row.alias_name ?? '',
  jenis: row.employment_type,
  kelompok: row.team_group ?? '',
  tarifHarian: row.daily_rate,
  tarifLembur: row.hourly_rate,
  premiHarian: row.craft_bonus_rate,
  aktif: row.is_active,
});

function toBody(input) {
  const body = {};
  if (input.kode !== undefined) body.employee_code = input.kode.trim().toUpperCase();
  if (input.nama !== undefined) body.full_name = cleanText(input.nama, 120);
  if (input.panggilan !== undefined) body.alias_name = cleanText(input.panggilan, 120) || null;
  if (input.jenis !== undefined) body.employment_type = input.jenis;
  if (input.kelompok !== undefined) body.team_group = cleanText(input.kelompok, 50) || null;
  if (input.tarifHarian !== undefined) body.daily_rate = Number(input.tarifHarian) || 0;
  if (input.tarifLembur !== undefined) body.hourly_rate = Number(input.tarifLembur) || 0;
  if (input.premiHarian !== undefined) body.craft_bonus_rate = Number(input.premiHarian) || 0;
  if (input.aktif !== undefined) body.is_active = input.aktif;
  return body;
}

export const PREMI_HARIAN_DEFAULT = 10_000;

/** Usulan tarif lembur per jam: tarif harian ÷ 7 jam, dibulatkan ke atas per Rp100 (pola slip gaji pabrik). */
export function usulanTarifLembur(tarifHarian) {
  const harian = Number(tarifHarian);
  return Number.isFinite(harian) && harian > 0 ? Math.ceil(harian / 7 / 100) * 100 : 0;
}

export const karyawanApi = {
  /** status: active | inactive | all */
  async list({ jenis = '', status = 'all', cari = '' } = {}) {
    const params = { status };
    if (jenis) params.employment_type = jenis;
    if (cari.trim()) params.search = cari.trim();
    return (await http.get('/employees', { params })).map(toKaryawan);
  },

  async create(input) {
    const k = toKaryawan(await http.post('/employees', toBody(input)));
    clearPerajinCache();
    return k;
  },

  async update(id, changes) {
    const k = toKaryawan(await http.patch(`/employees/${encodeURIComponent(id)}`, toBody(changes)));
    clearPerajinCache();
    return k;
  },
};
