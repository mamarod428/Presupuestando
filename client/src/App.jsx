import { Navigate, Route, Routes } from 'react-router-dom'
import './App.css'
import './styles/auth.css'
import './styles/presupuesto-publico.css'
import './styles/presupuestos.css'
import './styles/tickets.css'
import DetallePresupuestoPage from './pages/DetallePresupuestoPage.jsx'
import LoginPage from './pages/LoginPage.jsx'
import NuevoPresupuestoPage from './pages/NuevoPresupuestoPage.jsx'
import PanelPage from './pages/PanelPage.jsx'
import PresupuestoPublicoPage from './pages/PresupuestoPublicoPage.jsx'
import PortadaPage from './pages/PortadaPage.jsx'
import RegisterPage from './pages/RegisterPage.jsx'
import TicketsPage from './pages/TicketsPage.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<PortadaPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registro" element={<RegisterPage />} />
      <Route path="/panel" element={<PanelPage />} />
      <Route path="/presupuestos/:id" element={<DetallePresupuestoPage />} />
      <Route path="/nuevo-presupuesto" element={<NuevoPresupuestoPage />} />
      <Route path="/tickets" element={<TicketsPage />} />
      <Route path="/p/:token" element={<PresupuestoPublicoPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
