// Halaman Patung & stok. Isinya dirakit dari komponen di src/features/stok/.

import { useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { PageHeader, Tabs } from '../components/ui';
import { DaftarPatung } from '../features/stok/DaftarPatung';
import { RiwayatHapus } from '../features/stok/RiwayatHapus';
import { RiwayatMutasi } from '../features/stok/RiwayatMutasi';

// Tab riwayat (mutasi & hapus) hanya untuk role yang boleh melihat riwayat stok.
const RIWAYAT_TABS = ['mutasi', 'terhapus'];

export default function Stok() {
  const { can } = useAuth();
  const [params, setParams] = useSearchParams();

  const perm = {
    canEdit: can('stok.edit'),
    canEditRate: can('tarif.edit'),
    // Harga jual (Produksi boleh lihat); tarif borongan & nilai stok hanya Owner/Manajer & Inventory.
    showPrice: can('hargaJual.view'),
    showRate: can('harga.view'),
    showMutasi: can('mutasi.view'),
  };
  const requested = params.get('tab');
  const tab = perm.showMutasi && RIWAYAT_TABS.includes(requested) ? requested : 'daftar';

  return (
    <>
      <PageHeader
        title="Patung & stok barang jadi"
        description="Stok berkurang otomatis dari nota dan bertambah dari patung yang lolos QC. Semua perubahan tercatat di riwayat mutasi."
      />
      {perm.showMutasi && (
        <Tabs
          label="Bagian stok"
          value={tab}
          onChange={(v) => setParams(v === 'daftar' ? {} : { tab: v }, { replace: true })}
          tabs={[
            { value: 'daftar', label: 'Daftar patung' },
            { value: 'mutasi', label: 'Riwayat mutasi' },
            { value: 'terhapus', label: 'Riwayat hapus' },
          ]}
        />
      )}
      {tab === 'daftar' && <DaftarPatung perm={perm} />}
      {tab === 'mutasi' && <RiwayatMutasi key={params.get('kode') ?? ''} initialKode={params.get('kode')} />}
      {tab === 'terhapus' && <RiwayatHapus canRestore={perm.canEdit} />}
    </>
  );
}
