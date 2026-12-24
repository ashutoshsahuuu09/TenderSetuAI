import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Bell, BriefcaseBusiness, Building2, ChevronDown, CircleHelp, LayoutDashboard,
  LogOut, Menu, Moon, Search, Sparkles, Sun, X,
} from 'lucide-react'
import { api } from '../services/api'
import { useAuthStore } from '../store/auth'
import { applyTheme, getInitialTheme, type Theme } from '../theme'

const links = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/tenders', label: 'Find tenders', icon: Search },
  { to: '/workspaces', label: 'My workspaces', icon: BriefcaseBusiness },
  { to: '/company', label: 'Company profile', icon: Building2 },
  { to: '/ai-analysis', label: 'AI analysis', icon: Sparkles },
  { to: '/notifications', label: 'Notifications', icon: Bell },
]

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const location = useLocation()
  const navigate = useNavigate()
  const { email, fullName, clearSession } = useAuthStore()
  const currentLabel = links.find((link) => link.to === location.pathname)?.label || 'Tender details'

  async function logout() {
    try { await api.logout() } catch { /* Local sign-out must still work when the API is offline. */ }
    clearSession()
    navigate('/login')
  }

  function toggleTheme() {
    const nextTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(nextTheme)
    applyTheme(nextTheme)
  }

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        <NavLink to="/" className="brand" onClick={() => setSidebarOpen(false)}>
          <span className="brand-mark">T</span>
          <span className="brand-name">tendersetu<span>AI</span></span>
        </NavLink>
        <div className="workspace-switcher">
          <div className="workspace-avatar">TS</div>
          <div className="workspace-label"><strong>My workspace</strong><small>Free plan</small></div>
          <ChevronDown size={16} />
        </div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="main-nav">
          {links.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setSidebarOpen(false)} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
              {label === 'AI analysis' && <span className="nav-new">NEW</span>}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="help-card"><div className="help-icon"><CircleHelp size={17} /></div><strong>Need a hand?</strong><p>Explore guides to get more from your workspace.</p><a href="mailto:support@tendersetu.ai">Visit help center <span>↗</span></a></div>
          <button className="profile-menu" onClick={logout}>
            <div className="user-avatar">{(fullName || email || 'U').slice(0, 1).toUpperCase()}</div>
            <div className="profile-copy"><strong>{fullName || 'Your account'}</strong><small>{email || 'Signed in'}</small></div>
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      <main className="main-panel">
        <header className="topbar">
          <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setSidebarOpen(true)}><Menu size={20} /></button>
          <div className="breadcrumb">Workspace <span>/</span> <strong>{currentLabel}</strong></div>
          <div className="topbar-right">
            <span className="api-indicator"><i /> Live API</span>
            <button className="topbar-icon" aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`} onClick={toggleTheme}>
              {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
            </button>
            <button className="topbar-icon" aria-label="Notifications" onClick={() => navigate('/notifications')}><Bell size={18} /><i /></button>
            <div className="topbar-avatar">{(fullName || email || 'U').slice(0, 1).toUpperCase()}</div>
            <button className="icon-button topbar-close" aria-label="Close menu" onClick={() => setSidebarOpen(false)}><X size={20} /></button>
          </div>
        </header>
        <div className="content"><Outlet /></div>
      </main>
    </div>
  )
}
