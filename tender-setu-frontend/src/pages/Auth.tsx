import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { ArrowRight, Check, Moon, ShieldCheck, Sparkles, Sun } from 'lucide-react'
import { api, ApiError } from '../services/api'
import { useAuthStore } from '../store/auth'
import { ErrorBanner } from '../components/ui'
import { applyTheme, getInitialTheme, type Theme } from '../theme'

export function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const isRegister = mode === 'register'
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const setSession = useAuthStore((state) => state.setSession)
  const accessToken = useAuthStore((state) => state.accessToken)
  const navigate = useNavigate()
  if (accessToken) return <Navigate to="/" replace />

  function toggleTheme() {
    const nextTheme = theme === 'light' ? 'dark' : 'light'
    setTheme(nextTheme)
    applyTheme(nextTheme)
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (isRegister && password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setLoading(true)
    try {
      if (isRegister) await api.register(name.trim(), email.trim(), password)
      const tokens = await api.login(email.trim(), password)
      setSession(tokens.access_token, tokens.refresh_token, email.trim(), isRegister ? name.trim() : undefined)
      navigate('/', { replace: true })
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <section className="auth-showcase">
        <Link to="/login" className="brand auth-brand"><span className="brand-mark">T</span><span className="brand-name">tendersetu<span>AI</span></span></Link>
        <div className="showcase-content">
          <span className="showcase-kicker"><Sparkles size={15} /> YOUR NEXT BIG OPPORTUNITY</span>
          <h1>Better bids.<br /><span>Bigger impact.</span></h1>
          <p>One calm, clear workspace for discovering opportunities and putting your best proposal forward.</p>
          <div className="showcase-points">
            <div><Check size={16} /> Discover tenders that fit your business</div>
            <div><Check size={16} /> Turn complex documents into clear next steps</div>
            <div><Check size={16} /> Keep every bid organized in one place</div>
          </div>
        </div>
        <div className="showcase-footer"><ShieldCheck size={15} /> Built for ambitious teams across India</div>
        <div className="showcase-decor decor-one" /><div className="showcase-decor decor-two" />
      </section>
      <section className="auth-form-side">
        <button className="auth-theme-toggle" type="button" aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`} onClick={toggleTheme}>
          {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
        </button>
        <div className="auth-form-wrap">
          <div className="auth-mobile-brand"><span className="brand-mark">T</span><span className="brand-name">tendersetu<span>AI</span></span></div>
          <span className="eyebrow">{isRegister ? 'GET STARTED' : 'WELCOME BACK'}</span>
          <h2>{isRegister ? 'Create your account' : 'Good to see you again'}</h2>
          <p className="auth-subtitle">{isRegister ? 'Start finding opportunities made for your team.' : 'Sign in to pick up where you left off.'}</p>
          <form className="auth-form" onSubmit={submit}>
            {error && <ErrorBanner message={error} />}
            {isRegister && <label>Full name<input autoComplete="name" required maxLength={160} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Aanya Sharma" /></label>}
            <label>Email address<input type="email" autoComplete="email" required value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@company.com" /></label>
            <label>Password<input type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} required minLength={isRegister ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'} /></label>
            {!isRegister && <div className="forgot-link"><span>Secure sign-in</span><span><ShieldCheck size={14} /> Protected</span></div>}
            <button className="button button-primary auth-submit" disabled={loading}>{loading ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'} {!loading && <ArrowRight size={17} />}</button>
          </form>
          <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to TenderSetu?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></p>
          <p className="auth-terms">By continuing, you agree to our <a href="mailto:legal@tendersetu.ai">Terms of Service</a> and <a href="mailto:privacy@tendersetu.ai">Privacy Policy</a>.</p>
        </div>
      </section>
    </div>
  )
}
