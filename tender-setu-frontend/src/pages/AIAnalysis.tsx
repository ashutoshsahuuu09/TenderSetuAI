import { FormEvent, useEffect, useState } from 'react'
import { ArrowRight, FileSearch2, Lightbulb, Sparkles } from 'lucide-react'
import { api, ApiError, type Analysis } from '../services/api'
import { EmptyState, ErrorBanner, ErrorState, LoadingState, PageHeader } from '../components/ui'

export function AIAnalysisPage() {
  const [text, setText] = useState('')
  const [documentName, setDocumentName] = useState('')
  const [result, setResult] = useState<Analysis | null>(null)
  const [history, setHistory] = useState<Analysis[]>([])
  const [loading, setLoading] = useState(true)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState('')
  async function loadHistory() {
    setLoading(true); setError('')
    try { setHistory(await api.analyses()) }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not load analyses.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void loadHistory() }, [])
  async function submit(event: FormEvent) {
    event.preventDefault()
    setAnalyzing(true); setError('')
    try {
      const analysis = await api.analyze({ document_text: text.trim(), document_name: documentName.trim() || undefined })
      setResult(analysis); setText(''); setDocumentName('')
      setHistory((items) => [analysis, ...items])
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not analyze this document.') }
    finally { setAnalyzing(false) }
  }
  return (
    <>
      <PageHeader eyebrow="YOUR AI BID ASSISTANT" title="AI document analysis" description="Turn long tender documents into a clear, useful first read." />
      {error && <ErrorBanner message={error} />}
      <div className="analysis-layout">
        <section className="panel analysis-form-panel">
          <div className="analysis-form-heading"><span className="quick-action-icon lilac"><Sparkles size={20} /></span><div><h2>Analyze a document</h2><p>Paste tender text to get a summary and practical takeaways.</p></div></div>
          <form className="stacked-form" onSubmit={submit}>
            <label>Document name <span className="optional">(optional)</span><input value={documentName} onChange={(event) => setDocumentName(event.target.value)} placeholder="e.g. Tender notice — water systems" /></label>
            <label>Document text<textarea className="analysis-textarea" required minLength={1} maxLength={100000} value={text} onChange={(event) => setText(event.target.value)} placeholder="Paste the tender notice, scope of work, or requirements here…" /><span className="input-hint">{text.length.toLocaleString()} / 100,000 characters</span></label>
            <button className="button button-primary" disabled={analyzing || !text.trim()}><Sparkles size={16} />{analyzing ? 'Reading your document…' : 'Analyze document'} {!analyzing && <ArrowRight size={15} />}</button>
          </form>
          <div className="privacy-note"><Lightbulb size={16} /> AI summaries are a helpful starting point. Always confirm important details with the official tender documents.</div>
        </section>
        <section className="analysis-results">
          {result ? <article className="panel result-card"><div className="result-title"><span className="quick-action-icon mint"><FileSearch2 size={19} /></span><div><span className="eyebrow">ANALYSIS COMPLETE</span><h2>{result.document_name || 'Tender document'}</h2></div></div><h3>Executive summary</h3><p className="result-summary">{result.summary}</p>{result.result && <div className="result-detail">{result.result}</div>}{result.eligibility_score != null && <div className="score-box"><span>Eligibility score</span><strong>{Math.round(result.eligibility_score)}%</strong></div>}</article> : (
            <div className="panel result-placeholder"><div className="placeholder-art"><FileSearch2 size={29} /></div><h3>Clarity, without the 40-page read</h3><p>Share a document and your analysis will appear here with the key information in focus.</p></div>
          )}
        </section>
      </div>
      <section className="panel history-panel">
        <div className="panel-heading"><div><span className="eyebrow">YOUR RECENT WORK</span><h2>Analysis history</h2></div></div>
        {loading ? <LoadingState label="Loading your analyses…" /> : error ? <ErrorState message={error} onRetry={() => void loadHistory()} /> : history.length ? <div className="history-list">{history.map((item) => <button className="history-item" key={item.id} onClick={() => setResult(item)}><span className="history-icon"><FileSearch2 size={17} /></span><span className="history-copy"><strong>{item.document_name || 'Tender document'}</strong><small>{item.summary}</small></span>{item.eligibility_score != null && <span className="history-score">{Math.round(item.eligibility_score)}% match</span>}<ArrowRight size={16} /></button>)}</div> : <EmptyState title="No analyses just yet" message="Your completed document analyses will be collected here." />}
      </section>
    </>
  )
}
