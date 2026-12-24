import { FormEvent, useEffect, useRef, useState } from 'react'
import { ArrowRight, BriefcaseBusiness, Check, FilePlus2, ListChecks, Plus, UploadCloud } from 'lucide-react'
import { Link } from 'react-router-dom'
import { api, ApiError, formatDate, type Workspace } from '../services/api'
import { EmptyState, ErrorBanner, LoadingState, PageHeader, StatusPill } from '../components/ui'

export function WorkspacesPage() {
  const [workspaces, setWorkspaces] = useState<Workspace[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [creating, setCreating] = useState(false)
  const [notice, setNotice] = useState('')
  const [requirements, setRequirements] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<string | null>(null)
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({})

  async function load() {
    setLoading(true); setError('')
    try { setWorkspaces(await api.workspaces()) }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not load workspaces.') }
    finally { setLoading(false) }
  }
  useEffect(() => { void load() }, [])
  async function createWorkspace(event: FormEvent) {
    event.preventDefault()
    setCreating(true); setNotice(''); setError('')
    try {
      await api.createWorkspace({ name: name.trim(), notes: notes.trim() || undefined, status: 'active' })
      setName(''); setNotes(''); setNotice('Your bid workspace is ready.'); await load()
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not create workspace.') }
    finally { setCreating(false) }
  }
  async function upload(id: string, file?: File) {
    if (!file) return
    setBusy(id); setNotice(''); setError('')
    try {
      const uploaded = await api.uploadDocument(id, file)
      setNotice(`${uploaded.filename} uploaded successfully.`)
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not upload this file.') }
    finally { setBusy(null); if (fileRefs.current[id]) fileRefs.current[id]!.value = '' }
  }
  async function makeChecklist(workspace: Workspace) {
    setBusy(workspace.id); setError(''); setNotice('')
    try {
      const input = (requirements[workspace.id] || workspace.notes || '').split(/\n|,/).map((part) => part.trim()).filter(Boolean)
      const result = await api.generateChecklist(input, workspace.tender_id || undefined)
      await api.updateWorkspace(workspace.id, { checklist: result.items.join('\n') })
      setNotice(`Checklist updated for ${workspace.name}.`)
      await load()
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not generate checklist.') }
    finally { setBusy(null) }
  }

  return (
    <>
      <PageHeader eyebrow="YOUR BID DESK" title="My workspaces" description="Bring every opportunity, document and next step together." />
      {error && <ErrorBanner message={error} />}
      {notice && <div className="success-banner"><Check size={17} />{notice}</div>}
      <div className="workspace-layout">
        <section>
          {loading ? <LoadingState label="Loading your workspaces…" /> : workspaces.length ? (
            <div className="workspace-cards">{workspaces.map((workspace, index) => (
              <article className="panel workspace-card" key={workspace.id}>
                <div className="workspace-card-heading"><div className={`workspace-card-icon ${index % 2 ? 'lilac' : 'mint'}`}><BriefcaseBusiness size={19} /></div><div className="workspace-card-title"><h2>{workspace.name}</h2><span>Updated {formatDate(workspace.updated_at)}</span></div><StatusPill value={workspace.status} /></div>
                {workspace.notes && <p className="workspace-notes">{workspace.notes}</p>}
                <div className="workspace-checklist">
                  <div className="checklist-heading"><ListChecks size={17} /><strong>Bid checklist</strong><span>{workspace.checklist ? workspace.checklist.split('\n').filter(Boolean).length : 0} items</span></div>
                  {workspace.checklist ? <ul>{workspace.checklist.split('\n').filter(Boolean).map((item, itemIndex) => <li key={`${item}-${itemIndex}`}><span className="unchecked-box" />{item}</li>)}</ul> : <p className="muted-copy">Create a checklist to organize your submission.</p>}
                </div>
                <textarea className="compact-textarea" rows={2} placeholder="Add requirements, separated by commas or new lines…" value={requirements[workspace.id] || ''} onChange={(event) => setRequirements({ ...requirements, [workspace.id]: event.target.value })} />
                <div className="workspace-card-actions">
                  <button className="button button-secondary button-small" disabled={busy === workspace.id} onClick={() => void makeChecklist(workspace)}><ListChecks size={15} />{busy === workspace.id ? 'Working…' : 'Generate checklist'}</button>
                  <input type="file" className="visually-hidden" ref={(element) => { fileRefs.current[workspace.id] = element }} onChange={(event) => void upload(workspace.id, event.target.files?.[0])} />
                  <button className="button button-ghost button-small" disabled={busy === workspace.id} onClick={() => fileRefs.current[workspace.id]?.click()}><FilePlus2 size={15} /> Add document</button>
                  {workspace.tender_id && <Link className="workspace-tender-link" to={`/tenders/${workspace.tender_id}`}>View tender <ArrowRight size={14} /></Link>}
                </div>
              </article>
            ))}</div>
          ) : <div className="panel"><EmptyState title="Your bid desk is ready" message="Create a workspace to keep a tender’s notes, documents and checklist organized." /></div>}
        </section>
        <aside className="panel create-workspace-panel">
          <div className="create-icon"><Plus size={19} /></div><span className="eyebrow">START A BID</span><h2>New workspace</h2><p>Give your opportunity a home. You can attach a tender and documents later.</p>
          <form onSubmit={createWorkspace} className="stacked-form">
            <label>Workspace name<input required maxLength={200} value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. City hospital supply bid" /></label>
            <label>Notes <span className="optional">(optional)</span><textarea rows={4} value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="What should your team keep in mind?" /></label>
            <button className="button button-primary full-button" disabled={creating}><Plus size={16} />{creating ? 'Creating…' : 'Create workspace'}</button>
          </form>
          <div className="upload-hint"><UploadCloud size={16} /> Upload supporting files directly to a workspace.</div>
        </aside>
      </div>
    </>
  )
}
