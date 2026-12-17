import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { PayrollPeriods } from '../features/payroll/PayrollPeriods';
import { Attendance } from '../features/payroll/Attendance';
import { Employees } from '../features/payroll/Employees';
import { PageHeader, Tabs } from '../components/ui';

export default function Payroll() {
  const { can } = useAuth();
  const canPay = can('keuangan.edit');
  const [tab, setTab] = useState('rekap');
  // Periode yang sedang dibuka detailnya; submenu disembunyikan selama detail tampil.
  const [periode, setPeriode] = useState(null);

  return (
    <>
      <PageHeader title="Payroll" description="Tinjau slip gaji per periode dan catat pembayaran di Kas." />
      {!periode && (
        <Tabs label="Data payroll" value={tab} onChange={setTab} tabs={[
          { value: 'rekap', label: 'Rekap tersimpan' },
          { value: 'absensi', label: 'Absensi' },
          ...(canPay ? [{ value: 'karyawan', label: 'Karyawan' }] : []),
        ]} />
      )}
      {tab === 'rekap' && <PayrollPeriods canPay={canPay} selected={periode} onSelect={setPeriode} />}
      {tab === 'absensi' && <Attendance canEdit={canPay} />}
      {tab === 'karyawan' && canPay && <Employees />}
    </>
  );
}
