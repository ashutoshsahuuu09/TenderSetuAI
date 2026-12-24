import { useCallback, useEffect, useState } from 'react'
import { Bell, Check, CheckCheck, Clock3 } from 'lucide-react'
import { api, ApiError, formatDate, type Notification } from '../services/api'
import { EmptyState, ErrorState, LoadingState, PageHeader } from '../components/ui'

export function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const load = useCallback(async () => {
    setLoading(true); setError('')
    try { setItems(await api.notifications()) }
    catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not load notifications.') }
    finally { setLoading(false) }
  }, [])
  useEffect(() => { void load() }, [load])
  async function markRead(item: Notification) {
    if (item.is_read) return
    setBusy(item.id)
    try {
      const updated = await api.markNotificationRead(item.id)
      setItems((current) => current.map((notice) => notice.id === item.id ? updated : notice))
    } catch (reason) { setError(reason instanceof ApiError ? reason.message : 'Could not update notification.') }
    finally { setBusy(null) }
  }
  const unread = items.filter((item) => !item.is_read).length
  return (
    <>
      <PageHeader eyebrow="STAY IN THE LOOP" title="Notifications" description="Important updates and reminders, all in one place." action={<span className="notification-count"><Bell size={16} />{unread} unread</span>} />
      {error && <div className="notification-error">{error}</div>}
      <section className="panel notification-panel">
        <div className="notification-toolbar"><div><strong>All updates</strong><span>{items.length} total</span></div>{unread > 0 && <span className="unread-label"><i /> {unread} need your attention</span>}</div>
        {loading ? <LoadingState label="Checking your notifications…" /> : error && !items.length ? <ErrorState message={error} onRetry={() => void load()} /> : items.length ? <div className="notifications-list">{items.map((item) => (
          <article className={`notification-item ${item.is_read ? '' : 'notification-unread'}`} key={item.id}>
            <div className={`notification-icon ${item.is_read ? '' : 'unread-icon'}`}><Bell size={17} /></div>
            <div className="notification-copy"><div><strong>{item.title}</strong>{!item.is_read && <span className="unread-dot" />}</div><p>{item.message}</p><small><Clock3 size={13} />{formatDate(item.created_at)}</small></div>
            {!item.is_read && <button className="mark-read" disabled={busy === item.id} onClick={() => void markRead(item)}><Check size={15} /><span>{busy === item.id ? 'Saving' : 'Mark read'}</span></button>}
          </article>
        ))}</div> : <EmptyState title="All caught up" message="When there’s news to share, you’ll find it here." action={<span className="caught-up"><CheckCheck size={17} /> You’re all set</span>} />}
      </section>
    </>
  )
}
