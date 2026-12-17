import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { RequireAuth, RequirePerm } from './components/RouteGuards';
import Home from './pages/Home';
import Login from './pages/Login';
import Beranda from './pages/Beranda';
import Stok from './pages/Stok';
import NotaList from './pages/NotaList';
import NotaBaru from './pages/NotaBaru';
import NotaDetail from './pages/NotaDetail';
import Produksi from './pages/Produksi';
import QualityControl from './pages/QualityControl';
import Piutang from './pages/Piutang';
import PiutangDetail from './pages/PiutangDetail';
import Payroll from './pages/Payroll';
import Kas from './pages/Kas';
import Analisis from './pages/Analisis';
import Panduan from './pages/Panduan';
import Akun from './pages/Akun';
import Arsip from './pages/Arsip';
import NotFound from './pages/NotFound';

const guarded = (perm, element) => <RequirePerm perm={perm}>{element}</RequirePerm>;

export default function App() {
  return (
    <Routes>
      <Route index element={<Home />} />
      {/* Landing sistem internal disembunyikan; tautan lama /sistem langsung ke login. */}
      <Route path="/sistem" element={<Navigate to="/login" replace />} />
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <RequireAuth>
            <AppLayout />
          </RequireAuth>
        }
      >
        <Route path="beranda" element={<Beranda />} />
        <Route path="akun" element={guarded('akun.manage', <Akun />)} />
        <Route path="stok" element={guarded('stok.view', <Stok />)} />
        <Route path="nota" element={guarded('nota.view', <NotaList />)} />
        <Route path="nota/baru" element={guarded('nota.create', <NotaBaru />)} />
        <Route path="nota/:id" element={guarded('nota.view', <NotaDetail />)} />
        <Route path="produksi" element={guarded('produksi.view', <Produksi />)} />
        <Route path="qc" element={guarded('qc.view', <QualityControl />)} />
        <Route path="piutang" element={guarded('keuangan.view', <Piutang />)} />
        <Route path="piutang/:tokoId" element={guarded('keuangan.view', <PiutangDetail />)} />
        <Route path="payroll" element={guarded('keuangan.view', <Payroll />)} />
        <Route path="kas" element={guarded('keuangan.view', <Kas />)} />
        <Route path="analisis" element={guarded('analisis.view', <Analisis />)} />
        <Route path="arsip" element={guarded('arsip.manage', <Arsip />)} />
        <Route path="panduan" element={<Panduan />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
