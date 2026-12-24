const API_BASE = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000').replace(/\/$/, '')
const API_PREFIX = '/api/v1'

type TokenPair = { access_token: string; refresh_token: string; token_type: string }

let tokenReader: () => { accessToken: string | null; refreshToken: string | null } = () => ({
  accessToken: null,
  refreshToken: null,
})
let tokenWriter: (tokens: { accessToken: string; refreshToken: string }) => void = () => undefined
let tokenClearer: () => void = () => undefined
let refreshRequest: Promise<boolean> | null = null

export function attachAuthHandlers(handlers: {
  read: typeof tokenReader
  write: typeof tokenWriter
  clear: typeof tokenClearer
}) {
  tokenReader = handlers.read
  tokenWriter = handlers.write
  tokenClearer = handlers.clear
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function refreshAccessToken(): Promise<boolean> {
  const { refreshToken } = tokenReader()
  if (!refreshToken) return false
  if (!refreshRequest) {
    refreshRequest = fetch(`${API_BASE}${API_PREFIX}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: refreshToken }),
    })
      .then(async (response) => {
        if (!response.ok) return false
        const tokens = (await response.json()) as TokenPair
        tokenWriter({ accessToken: tokens.access_token, refreshToken: tokens.refresh_token })
        return true
      })
      .catch(() => false)
      .finally(() => {
        refreshRequest = null
      })
  }
  return refreshRequest
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  retryAuth = true,
): Promise<T> {
  const { accessToken } = tokenReader()
  const headers = new Headers(options.headers)
  if (!(options.body instanceof FormData) && options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }
  if (accessToken) headers.set('Authorization', `Bearer ${accessToken}`)
  let response: Response
  try {
    response = await fetch(`${API_BASE}${API_PREFIX}${path}`, { ...options, headers })
  } catch {
    throw new ApiError('Unable to connect to the API. Check your connection and try again.')
  }
  if (response.status === 401 && retryAuth && !path.startsWith('/auth/')) {
    if (await refreshAccessToken()) return request<T>(path, options, false)
    tokenClearer()
  }
  if (!response.ok) {
    let message = `Request failed (${response.status})`
    try {
      const body = await response.json()
      if (typeof body.detail === 'string') {
        message = body.detail
      } else if (Array.isArray(body.detail)) {
        message = body.detail
          .map((item: { loc?: Array<string | number>; msg?: string }) => {
            const location = item.loc
            const field = location?.[location.length - 1]
            const friendlyField = field === 'password' ? 'Password' : field
            return `${friendlyField ? `${friendlyField}: ` : ''}${item.msg || 'Invalid value'}`
          })
          .join('\n')
      } else {
        message = JSON.stringify(body.detail ?? body)
      }
    } catch {
      // Keep the HTTP status message when the response has no JSON body.
    }
    throw new ApiError(message, response.status)
  }
  if (response.status === 204) return undefined as T
  return (await response.json()) as T
}

const json = (method: string, body?: unknown): RequestInit => ({
  method,
  ...(body === undefined ? {} : { body: JSON.stringify(body) }),
})

export interface User {
  id: string
  email: string
  full_name: string
  role: string
  is_active: boolean
}
export interface Tender {
  id: string
  title: string
  reference_number?: string | null
  description?: string | null
  organization?: string | null
  category?: string | null
  location?: string | null
  estimated_value?: number | null
  currency?: string
  deadline?: string | null
  status?: string
  source_url?: string | null
  created_at?: string
}
export interface TenderList { items: Tender[]; total: number; page: number; page_size: number }
export interface Workspace {
  id: string
  name: string
  tender_id?: string | null
  status: string
  notes?: string | null
  checklist?: string | null
  created_at?: string
  updated_at?: string
}
export interface Company {
  id?: string
  name: string
  registration_number?: string | null
  industry?: string | null
  website?: string | null
  description?: string | null
  address?: string | null
  annual_turnover?: number | null
  employee_count?: number | null
}
export interface Analysis {
  id: string
  tender_id?: string | null
  document_name?: string | null
  summary: string
  eligibility_score?: number | null
  result?: string | null
}
export interface Notification {
  id: string
  title: string
  message: string
  is_read: boolean
  created_at?: string
}

export const api = {
  login: (email: string, password: string) =>
    request<TokenPair>('/auth/login', json('POST', { email, password })),
  register: (full_name: string, email: string, password: string) =>
    request<User>('/auth/register', json('POST', { full_name, email, password })),
  logout: () => request<{ message: string }>('/auth/logout', json('POST')),
  listTenders: (params: { q?: string; category?: string; location?: string; page?: number } = {}) => {
    const query = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => value && query.set(key, String(value)))
    return request<TenderList>(`/tenders${query.size ? `?${query}` : ''}`)
  },
  tender: (id: string) => request<Tender>(`/tenders/${id}`),
  saveTender: (id: string) => request<{ tender_id: string; saved: boolean }>(`/tenders/${id}/save`, json('POST')),
  unsaveTender: (id: string) => request<{ tender_id: string; saved: boolean }>(`/tenders/${id}/save`, json('DELETE')),
  company: () => request<Company>('/companies/me'),
  createCompany: (body: Company) => request<Company>('/companies', json('POST', body)),
  updateCompany: (body: Partial<Company>) => request<Company>('/companies/me', json('PUT', body)),
  workspaces: () => request<Workspace[]>('/workspaces'),
  createWorkspace: (body: { name: string; tender_id?: string; status: string; notes?: string }) =>
    request<Workspace>('/workspaces', json('POST', body)),
  updateWorkspace: (id: string, body: Partial<Workspace>) => request<Workspace>(`/workspaces/${id}`, json('PUT', body)),
  uploadDocument: (id: string, file: File) => {
    const body = new FormData()
    body.append('file', file)
    return request<{ id: string; filename: string; size_bytes: number }>(`/workspaces/${id}/documents`, { method: 'POST', body })
  },
  generateChecklist: (requirements: string[], tender_id?: string) =>
    request<{ items: string[] }>('/ai/generate-checklist', json('POST', { requirements, tender_id })),
  analyses: () => request<Analysis[]>('/ai/analyses'),
  analyze: (body: { document_text: string; document_name?: string; tender_id?: string }) =>
    request<Analysis>('/ai/analyse-tender', json('POST', body)),
  eligibility: (tender_id: string) =>
    request<{ eligible: boolean; score: number; reasons: string[] }>('/ai/eligibility-match', json('POST', { tender_id })),
  notifications: () => request<Notification[]>('/notifications'),
  markNotificationRead: (id: string) => request<Notification>(`/notifications/${id}/read`, json('PUT')),
}

export function formatCurrency(value?: number | null, currency = 'INR') {
  if (value == null) return 'Not disclosed'
  try {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
      notation: value >= 10000000 ? 'compact' : 'standard',
    }).format(value)
  } catch {
    return `${currency} ${value.toLocaleString('en-IN')}`
  }
}

export function formatDate(value?: string | null) {
  if (!value) return 'To be announced'
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? 'To be announced' : date.toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  })
}
