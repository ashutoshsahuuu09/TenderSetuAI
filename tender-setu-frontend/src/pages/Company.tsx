import { FormEvent, useEffect, useState } from 'react'
import { Building2, CheckCircle2, Save } from 'lucide-react'
import { api, ApiError, type Company } from '../services/api'
import { ErrorBanner, LoadingState, PageHeader } from '../components/ui'

const blankCompany: Company = { name: '', registration_number: '', industry: '', website: '', description: '', address: '', annual_turnover: null, employee_count: null }

export function CompanyPage() {
  const [company, setCompany] = useState<Company>(blankCompany)
  const [exists, setExists] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  useEffect(() => {
    api.company().then((data) => { setCompany({ ...blankCompany, ...data }); setExists(true) })
      .catch((reason: unknown) => {
        if (reason instanceof ApiError && reason.status === 404) setCompany(blankCompany)
        else setError(reason instanceof ApiError ? reason.message : 'Could not load your profile.')
      }).finally(() => setLoading(false))
  }, [])
  function update<K extends keyof Company>(key: K, value: Company[K]) {
    setCompany((current) => ({ ...current, [key]: value }))
  }
  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true); setError(''); setNotice('')
    const body: Company = {
      ...company,
      annual_turnover: company.annual_turnover ? Number(company.annual_turnover) : null,
      employee_count: company.employee_count ? Number(company.employee_count) : null,
    }
    try {
      const result = exists ? await api.updateCompany(body) : await api.createCompany(body)
      setCompany({ ...blankCompany, ...result }); setExists(true); setNotice('Your company profile is up to date.')
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not save your company profile.') }
    finally { setSaving(false) }
  }
  if (loading) return <LoadingState label="Loading company profile…" />
  return (
    <>
      <PageHeader eyebrow="YOUR BUSINESS" title="Company profile" description="Help TenderSetu surface better opportunities and more relevant eligibility insights." />
      <div className="profile-layout">
        <section className="panel profile-form-panel">
          <div className="section-title"><span className="section-icon mint"><Building2 size={19} /></span><div><h2>Business details</h2><p>Keep these details current for better matching.</p></div></div>
          {error && <ErrorBanner message={error} />}
          {notice && <div className="success-banner"><CheckCircle2 size={17} />{notice}</div>}
          <form onSubmit={submit} className="form-grid">
            <label className="field-span">Company name<input required maxLength={200} value={company.name} onChange={(event) => update('name', event.target.value)} placeholder="Your registered business name" /></label>
            <label>Registration number<input value={company.registration_number || ''} onChange={(event) => update('registration_number', event.target.value)} placeholder="CIN, GSTIN or equivalent" /></label>
            <label>Industry<input value={company.industry || ''} onChange={(event) => update('industry', event.target.value)} placeholder="e.g. Infrastructure" /></label>
            <label>Website<input type="url" value={company.website || ''} onChange={(event) => update('website', event.target.value)} placeholder="https://yourcompany.in" /></label>
            <label>Employee count<input type="number" min="0" value={company.employee_count ?? ''} onChange={(event) => update('employee_count', event.target.value ? Number(event.target.value) : null)} placeholder="Number of employees" /></label>
            <label>Annual turnover (₹)<input type="number" min="0" value={company.annual_turnover ?? ''} onChange={(event) => update('annual_turnover', event.target.value ? Number(event.target.value) : null)} placeholder="e.g. 25000000" /></label>
            <label className="field-span">Business address<textarea rows={2} value={company.address || ''} onChange={(event) => update('address', event.target.value)} placeholder="Registered office address" /></label>
            <label className="field-span">About your company<textarea rows={4} value={company.description || ''} onChange={(event) => update('description', event.target.value)} placeholder="Share your specializations, experience and the work you do best…" /></label>
            <div className="form-actions field-span"><span>Only you can see your business profile.</span><button className="button button-primary" disabled={saving}><Save size={16} />{saving ? 'Saving…' : 'Save changes'}</button></div>
          </form>
        </section>
        <aside className="panel profile-tip"><span className="quick-action-icon lilac"><CheckCircle2 size={20} /></span><h3>A little more detail goes a long way</h3><p>Eligibility checks use your company profile to help you spot relevant requirements and potential gaps.</p><div className="profile-progress"><div><span>Profile completion</span><strong>{company.name ? company.industry && company.registration_number ? '75%' : '40%' : '0%'}</strong></div><div className="progress-track"><span style={{ width: company.name ? company.industry && company.registration_number ? '75%' : '40%' : '0%' }} /></div></div></aside>
      </div>
    </>
  )
}
