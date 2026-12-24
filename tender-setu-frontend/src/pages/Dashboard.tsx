import { useCallback, useEffect, useState } from 'react'
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, CalendarDays, CircleDollarSign, FileCheck2, Search, Sparkles } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, ApiError, formatCurrency, formatDate, type Tender, type Workspace } from '../services/api'
import { useAuthStore } from '../store/auth'
import { EmptyState, ErrorState, LoadingState, PageHeader, StatusPill } from '../components/ui'

export function DashboardPage() {
  const [tenders, setTenders] = useState<Tender[]>([])
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const name = useAuthStore((state) => state.fullName || state.email?.split('@')[0] || 'there')
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const [tenderData, workspaceData] = await Promise.all([api.listTenders({ page: 1 }), api.workspaces()])
      setTenders(tenderData.items)
      setWorkspaces(workspaceData)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'We could not load your overview.')
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => { void load() }, [load])
  const openCount = tenders.filter((tender) => tender.status?.toLowerCase() === 'open').length

  return (
    <>
      <div className="welcome-strip">
        <div className="welcome-copy"><span className="welcome-date"><CalendarDays size={14} /> YOUR OPPORTUNITY DESK</span><h1>Good morning, {name.split(' ')[0]} <span>✦</span></h1><p>Let’s find your next opportunity and make it count.</p></div>
        <div className="welcome-art" aria-hidden="true"><div className="art-sun" /><div className="art-sheet"><div /><div /><div /></div><div className="art-sparkle">✦</div></div>
      </div>
      <PageHeader eyebrow="YOUR WORKSPACE" title="Overview" description="A clear view of your tenders, bids and what’s next." action={<Link className="button button-primary" to="/tenders"><Search size={16} /> Explore tenders</Link>} />
      {error ? <ErrorState message={error} onRetry={() => void load()} /> : loading ? <LoadingState /> : (
        <>
          <section className="stats-grid">
            <div className="stat-card"><div className="stat-icon mint"><Search size={19} /></div><div className="stat-label">Open opportunities</div><div className="stat-value">{openCount || tenders.length}</div><div className="stat-foot"><span className="trend-up">↑ {tenders.length}</span> tenders found</div></div>
            <div className="stat-card"><div className="stat-icon lilac"><BriefcaseBusiness size={19} /></div><div className="stat-label">Active workspaces</div><div className="stat-value">{workspaces.length}</div><div className="stat-foot">Keep every bid on track</div></div>
            <div className="stat-card"><div className="stat-icon peach"><FileCheck2 size={19} /></div><div className="stat-label">Due this month</div><div className="stat-value">{tenders.filter((item) => item.deadline && new Date(item.deadline).getMonth() === new Date().getMonth()).length}</div><div className="stat-foot">Based on your opportunities</div></div>
            <div className="stat-card"><div className="stat-icon blue"><CircleDollarSign size={19} /></div><div className="stat-label">Potential value</div><div className="stat-value stat-value-small">{formatCurrency(tenders.reduce((sum, item) => sum + (item.estimated_value || 0), 0))}</div><div className="stat-foot">Across listed tenders</div></div>
          </section>
          <div className="dashboard-grid">
            <section className="panel opportunities-panel">
              <div className="panel-heading"><div><span className="eyebrow">FRESH OFF THE PRESS</span><h2>Latest opportunities</h2></div><Link to="/tenders" className="quiet-link">View all <ArrowRight size={15} /></Link></div>
              {tenders.length ? <div className="tender-list">{tenders.slice(0, 4).map((tender) => (
                <Link to={`/tenders/${tender.id}`} className="tender-row" key={tender.id}>
                  <div className="tender-row-icon"><BriefcaseBusiness size={18} /></div>
                  <div className="tender-row-main"><strong>{tender.title}</strong><span>{tender.organization || 'Government procurement'} <b>·</b> {tender.location || tender.category || 'India'}</span></div>
                  <div className="tender-row-meta"><span>{formatDate(tender.deadline)}</span><StatusPill value={tender.status} /></div>
                  <ArrowUpRight className="row-arrow" size={16} />
                </Link>
              ))}</div> : <EmptyState title="No opportunities yet" message="When tenders are available, they’ll show up here." action={<Link to="/tenders" className="button button-secondary">Browse tenders</Link>} />}
            </section>
            <section className="panel quick-panel">
              <div className="panel-heading"><div><span className="eyebrow">A LITTLE HEAD START</span><h2>Quick actions</h2></div></div>
              <Link to="/tenders" className="quick-action"><span className="quick-action-icon peach"><Search size={18} /></span><span><strong>Find a tender</strong><small>Explore live opportunities</small></span><ArrowRight size={16} /></Link>
              <Link to="/ai-analysis" className="quick-action"><span className="quick-action-icon lilac"><Sparkles size={18} /></span><span><strong>Analyze a document</strong><small>Get the important bits, faster</small></span><ArrowRight size={16} /></Link>
              <Link to="/workspaces" className="quick-action"><span className="quick-action-icon mint"><BriefcaseBusiness size={18} /></span><span><strong>Set up your bid</strong><small>Keep tasks in one place</small></span><ArrowRight size={16} /></Link>
              <div className="tip-card"><Sparkles size={16} /><p><strong>Small tip</strong> Add your company details to get a more useful eligibility match.</p><Link to="/company">Complete profile <ArrowRight size={14} /></Link></div>
            </section>
          </div>
        </>
      )}
    </>
  )
}
