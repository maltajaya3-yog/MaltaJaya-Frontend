import { Badge } from './ui';

const NOTA = {
  lunas: ['success', 'Lunas'],
  belum_lunas: ['neutral', 'Belum lunas'],
  sebagian: ['info', 'Dibayar sebagian'],
  jatuh_tempo: ['danger', 'Lewat jatuh tempo'],
};

const BATCH = {
  menunggu_qc: ['warning', 'Menunggu QC'],
  perbaikan: ['danger', 'Perlu perbaikan'],
  selesai: ['success', 'Selesai'],
};

const KEBUTUHAN = {
  menunggu: ['warning', 'Menunggu produksi'],
  diproses: ['info', 'Diproses'],
  selesai: ['success', 'Selesai'],
  dibatalkan: ['neutral', 'Dibatalkan'],
};

const RISIKO = {
  Tinggi: ['danger', 'Risiko tinggi'],
  Sedang: ['warning', 'Risiko sedang'],
  Rendah: ['success', 'Risiko rendah'],
};

function make(map) {
  return function StatusBadge({ status }) {
    const [tone, label] = map[status] ?? ['neutral', status];
    return <Badge tone={tone}>{label}</Badge>;
  };
}

export const NotaStatus = make(NOTA);
export const BatchStatus = make(BATCH);
export const KebutuhanStatus = make(KEBUTUHAN);
export const RisikoBadge = make(RISIKO);

export const NOTA_STATUS_OPTIONS = Object.entries(NOTA).map(([value, [, label]]) => ({ value, label }));
