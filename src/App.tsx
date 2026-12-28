import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
} from 'react-router-dom'
import { TooltipProvider } from '@/components/ui/tooltip'
import { DevCommentOverlay } from './components/DevCommentOverlay'
import { AppShell } from './components/Layout/AppShell'
import { ApprovalsPage } from './pages/ApprovalsPage'
import { DashboardPage } from './pages/DashboardPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { OrdersPage } from './pages/OrdersPage'
import { ReportsPage } from './pages/ReportsPage'
import { StockBankPage } from './pages/StockBankPage'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />

      <Route element={<AppShell />}>
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/pesanan" element={<OrdersPage />} />
        <Route path="/persetujuan" element={<ApprovalsPage />} />
        <Route path="/stok" element={<StockBankPage />} />
        <Route path="/laporan" element={<ReportsPage />} />
      </Route>

      <Route path="/workspace" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  )
}

function App() {
  return (
    <TooltipProvider>
      <BrowserRouter>
        <AppRoutes />
        {import.meta.env.DEV && <DevCommentOverlay />}
      </BrowserRouter>
    </TooltipProvider>
  )
}

export default App
