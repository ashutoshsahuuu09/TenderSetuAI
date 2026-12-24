import { Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from './components/Layout'
import { useAuthStore } from './store/auth'
import { AuthPage } from './pages/Auth'
import { DashboardPage } from './pages/Dashboard'
import { TendersPage, TenderDetailPage } from './pages/Tenders'
import { CompanyPage } from './pages/Company'
import { WorkspacesPage } from './pages/Workspaces'
import { AIAnalysisPage } from './pages/AIAnalysis'
import { NotificationsPage } from './pages/Notifications'

function ProtectedRoutes() {
  const accessToken = useAuthStore((state) => state.accessToken)
  if (!accessToken) return <Navigate to="/login" replace />
  return (
    <AppLayout />
  )
}

export default function App() {
  const accessToken = useAuthStore((state) => state.accessToken)
  return (
    <Routes>
      <Route path="/login" element={<AuthPage mode="login" />} />
      <Route path="/register" element={<AuthPage mode="register" />} />
      <Route element={<ProtectedRoutes />}>
        <Route index element={<DashboardPage />} />
        <Route path="/tenders" element={<TendersPage />} />
        <Route path="/tenders/:id" element={<TenderDetailPage />} />
        <Route path="/company" element={<CompanyPage />} />
        <Route path="/workspaces" element={<WorkspacesPage />} />
        <Route path="/ai-analysis" element={<AIAnalysisPage />} />
        <Route path="/notifications" element={<NotificationsPage />} />
      </Route>
      <Route path="*" element={<Navigate to={accessToken ? '/' : '/login'} replace />} />
    </Routes>
  )
}
