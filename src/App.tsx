import { useEffect } from 'react'
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useNavigate,
} from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import { registerUnauthorizedHandler } from './lib/http'
import { LandingPage } from './pages/LandingPage'
import { LoginPage } from './pages/LoginPage'
import { PreviewPage } from './pages/PreviewPage'
import { WorkspacePage } from './pages/WorkspacePage'

function AppRoutes() {
  const navigate = useNavigate()

  useEffect(() => {
    registerUnauthorizedHandler(() => {
      navigate('/login', { replace: true, state: { sessionExpired: true } })
    })
  }, [navigate])

  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/preview" element={<PreviewPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<WorkspacePage />} />
      </Route>
      <Route path="/workspace" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  )
}

export default App
