import { FormEvent, useCallback, useEffect, useState } from 'react'
import { ArrowDownUp, ArrowRight, CalendarDays, MapPin, Search, SlidersHorizontal, Sparkles } from 'lucide-react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, ApiError, formatCurrency, formatDate, type Tender } from '../services/api'
import { ErrorState, LoadingState, PageHeader, StatusPill } from '../components/ui'

export function TendersPage() {
  const [tenders, setTenders] = useState<Tender[]>([])
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('')
  const [category, setCategory] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [total, setTotal] = useState(0)
  const load = useCallback(async (filters: { q?: string; location?: string; category?: string } = {}) => {
    setLoading(true)
    setError('')
    try {
      const result = await api.listTenders(filters)
      setTenders(result.items)
      setTotal(result.total)
    } catch (reason) {
      setError(reason instanceof ApiError ? reason.message : 'Could not load tenders.')
    } finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])
  function search(event: FormEvent) {
    event.preventDefault()
    void load({ q: query.trim(), location: location.trim(), category: category.trim() })
  }
  return (
    <>
      <PageHeader eyebrow="OPPORTUNITIES" title="Find your next tender" description="Discover procurement opportunities that are right for your business." />
      <form className="search-panel" onSubmit={search}>
        <label className="search-field"><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search title, organization, keywords…" /></label>
        <div className="search-divider" />
        <label className="search-filter"><MapPin size={17} /><input value={location} onChange={(event) => setLocation(event.target.value)} placeholder="Location" /></label>
        <div className="search-divider" />
        <label className="search-filter"><SlidersHorizontal size={17} /><input value={category} onChange={(event) => setCategory(event.target.value)} placeholder="Category" /></label>
        <button className="button button-primary search-submit"><Search size={16} /><span>Search tenders</span></button>
      </form>
      <div className="results-toolbar"><div><strong>{loading ? 'Finding opportunities…' : `${total} ${total === 1 ? 'opportunity' : 'opportunities'}`}</strong><span> curated for your business</span></div><button className="sort-button" onClick={() => void load({ q: query, location, category })}><ArrowDownUp size={15} /> Latest first</button></div>
      {error ? <ErrorState message={error} onRetry={() => void load({ q: query, location, category })} /> : loading ? <LoadingState label="Finding tenders…" /> : tenders.length === 0 ? (
        <div className="panel"><div className="empty-state"><div className="empty-icon"><Search size={23} /></div><h3>No tenders found</h3><p>Try a different keyword, category or location.</p><button className="button button-secondary" onClick={() => { setQuery(''); setLocation(''); setCategory(''); void load() }}>Clear filters</button></div></div>
      ) : (
        <div className="tender-cards">{tenders.map((tender) => (
          <article className="tender-card" key={tender.id}>
            <div className="tender-card-top"><div className="tender-card-icon"><span>{(tender.organization || tender.title).slice(0, 1)}</span></div><div className="tender-org"><span>{tender.organization || 'Public sector opportunity'}</span><small>{tender.reference_number || tender.category || 'Tender opportunity'}</small></div><StatusPill value={tender.status} /></div>
            <Link to={`/tenders/${tender.id}`} className="tender-card-title">{tender.title}</Link>
            <p className="tender-card-desc">{tender.description || 'Review this opportunity and see whether it is a fit for your team.'}</p>
            <div className="tender-card-facts"><span><MapPin size={15} />{tender.location || 'India'}</span><span><CalendarDays size={15} />Due {formatDate(tender.deadline)}</span><strong>{formatCurrency(tender.estimated_value, tender.currency)}</strong></div>
            <div className="tender-card-footer"><span><Sparkles size={14} /> AI match available</span><Link to={`/tenders/${tender.id}`} className="quiet-link">View opportunity <ArrowRight size={15} /></Link></div>
          </article>
        ))}</div>
      )}
    </>
  )
}

export function TenderDetailPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [tender, setTender] = useState<Tender | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [saving, setSaving] = useState(false)
  const [match, setMatch] = useState<{ eligible: boolean; score: number; reasons: string[] } | null>(null)
  const [matchError, setMatchError] = useState('')
  const [matching, setMatching] = useState(false)
  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    try { setTender(await api.tender(id)) }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not load this tender.') }
    finally { setLoading(false) }
  }, [id])
  useEffect(() => { void load() }, [load])
  async function toggleSave() {
    setSaving(true)
    try {
      const result = saved ? await api.unsaveTender(id) : await api.saveTender(id)
      setSaved(result.saved)
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not update saved status.') }
    finally { setSaving(false) }
  }
  async function checkMatch() {
    setMatching(true); setMatchError('')
    try { setMatch(await api.eligibility(id)) }
    catch (reason) { setMatchError(reason instanceof ApiError ? reason.message : 'Could not calculate eligibility.') }
    finally { setMatching(false) }
  }
  if (loading) return <LoadingState label="Loading opportunity…" />
  if (error || !tender) return <ErrorState message={error || 'Tender not found.'} onRetry={() => void load()} />
  return (
    <>
      <button className="back-link" onClick={() => navigate('/tenders')}>← Back to opportunities</button>
      <div className="detail-hero">
        <div className="detail-org-mark">{(tender.organization || tender.title).slice(0, 1)}</div>
        <div className="detail-hero-copy"><span className="eyebrow">{tender.organization || 'PUBLIC PROCUREMENT'} {tender.reference_number && ` · ${tender.reference_number}`}</span><h1>{tender.title}</h1><p>{tender.category || 'Tender opportunity'} <span>·</span> {tender.location || 'India'}</p></div>
        <StatusPill value={tender.status} />
      </div>
      <div className="detail-grid">
        <div className="detail-main">
          <section className="panel detail-section"><span className="eyebrow">ABOUT THIS OPPORTUNITY</span><h2>Overview</h2><p className="detail-description">{tender.description || 'No detailed description has been provided for this tender yet. Check the source listing for official terms and requirements.'}</p>
            {tender.source_url && <a className="button button-secondary source-button" href={tender.source_url} target="_blank" rel="noreferrer">View official tender <ArrowRight size={15} /></a>}
          </section>
          <section className="panel match-panel"><div className="match-heading"><span className="quick-action-icon lilac"><Sparkles size={19} /></span><div><h2>Is this right for you?</h2><p>Get an AI-powered eligibility check using your company profile.</p></div></div>
            {matchError && <p className="inline-error">{matchError}</p>}
            {match && <div className={`match-result ${match.eligible ? 'match-yes' : 'match-no'}`}><strong>{Math.round(match.score)}% match · {match.eligible ? 'Looks promising' : 'Review requirements'}</strong>{match.reasons.map((reason) => <span key={reason}>• {reason}</span>)}</div>}
            <button className="button button-secondary" onClick={() => void checkMatch()} disabled={matching}>{matching ? 'Checking…' : 'Check my eligibility'} <ArrowRight size={15} /></button>
          </section>
        </div>
        <aside className="panel detail-aside"><span className="eyebrow">AT A GLANCE</span><h2>Key details</h2>
          <div className="detail-fact"><span>Estimated value</span><strong>{formatCurrency(tender.estimated_value, tender.currency)}</strong></div>
          <div className="detail-fact"><span>Submission deadline</span><strong>{formatDate(tender.deadline)}</strong></div>
          <div className="detail-fact"><span>Location</span><strong>{tender.location || 'India'}</strong></div>
          <div className="detail-fact"><span>Category</span><strong>{tender.category || 'General'}</strong></div>
          <button className={`button ${saved ? 'button-secondary' : 'button-primary'} full-button`} onClick={() => void toggleSave()} disabled={saving}>{saving ? 'Saving…' : saved ? 'Saved to your list' : 'Save this tender'}</button>
          <p className="aside-note">Save opportunities to come back to them anytime.</p>
        </aside>
      </div>
    </>
  )
}
