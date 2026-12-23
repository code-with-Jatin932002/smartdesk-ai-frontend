import { Bell, CheckCheck } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useMarkAllReadMutation, useMarkReadMutation, useNotificationsQuery } from '../../api/endpoints/notifications'
import { Button } from '../../components/common/Button'
import { Card, PageHeader } from '../../components/common/Card'
import { EmptyState, ErrorState, SkeletonRows } from '../../components/common/Feedback'
import { Pagination } from '../../components/common/Table'
import { Tabs } from '../../components/common/Tabs'
import { NOTIFICATION_TYPES, labelOf } from '../../constants/tickets'
import { useToast } from '../../hooks/useToast'
import { useUrlState } from '../../hooks/useUrlState'
import { cn, formatDateTime, timeAgo } from '../../utils/format'

const URGENT = new Set(['SLA_BREACHED', 'TICKET_ESCALATED', 'SLA_APPROACHING'])

export default function NotificationsPage() {
  const [f, setF] = useUrlState({ page: '1', filter: 'all' })
  const q = useNotificationsQuery({ page: Number(f.page) || 1, limit: 20, unread: f.filter === 'unread' })
  const [markRead] = useMarkReadMutation()
  const [markAll, markAllState] = useMarkAllReadMutation()
  const navigate = useNavigate()
  const toast = useToast()
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notifications"
        description="Updates about your tickets. Manage email notifications in your profile."
        actions={
          <Button variant="secondary" icon={<CheckCheck className="size-4" />} disabled={!q.data?.unread} loading={markAllState.isLoading} onClick={() => void markAll().unwrap().then(() => toast.success('All caught up')).catch((e: unknown) => toast.error(e))}>
            Mark all as read
          </Button>
        }
      />
      <div className="mb-4">
        <Tabs value={f.filter as 'all' | 'unread'} onChange={(v) => setF({ filter: v })} tabs={[{ value: 'all', label: 'All' }, { value: 'unread', label: 'Unread', count: q.data?.unread }]} />
      </div>
      <Card padded={false}>
        {q.isLoading ? (
          <SkeletonRows />
        ) : q.error ? (
          <ErrorState error={q.error} onRetry={() => void q.refetch()} />
        ) : !q.data?.items.length ? (
          <EmptyState icon={<Bell className="size-6 text-slate-400" />} title={f.filter === 'unread' ? 'No unread notifications' : 'No notifications yet'} />
        ) : (
          <>
            <ul className="divide-y divide-slate-100">
              {q.data.items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    onClick={() => {
                      if (!n.readAt) void markRead(n.id)
                      if (n.ticketId) navigate(`/tickets/${n.ticketId}`)
                    }}
                    className={cn('flex w-full gap-3 px-5 py-4 text-left hover:bg-slate-50', !n.readAt && 'bg-brand-50/40')}
                  >
                    <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.readAt ? 'bg-transparent' : URGENT.has(n.type) ? 'bg-red-500' : 'bg-brand-500')} aria-label={n.readAt ? undefined : 'Unread'} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <p className={cn('text-sm', n.readAt ? 'text-slate-700' : 'font-semibold text-slate-900')}>{n.title}</p>
                        <time className="text-xs text-slate-400" dateTime={n.createdAt} title={formatDateTime(n.createdAt)}>{timeAgo(n.createdAt)}</time>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-sm text-slate-600">{n.body}</p>
                      <p className="mt-1 text-xs text-slate-400">{labelOf(NOTIFICATION_TYPES, n.type)}</p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
            <Pagination meta={q.data.pagination} onPage={(p) => setF({ page: String(p) }, false)} />
          </>
        )}
      </Card>
    </div>
  )
}
