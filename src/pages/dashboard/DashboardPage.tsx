import { AlertTriangle, Bot, CheckCircle2, Clock, Inbox, PlusCircle, Ticket as TicketIcon, Timer } from 'lucide-react'
import { Link, Navigate } from 'react-router-dom'
import { useMyStatsQuery } from '../../api/endpoints/analytics'
import { useTicketsQuery } from '../../api/endpoints/tickets'
import type { Ticket } from '../../api/types'
import { ChartCard, TrendChart } from '../../components/charts/Charts'
import { Button } from '../../components/common/Button'
import { Card, PageHeader, StatCard } from '../../components/common/Card'
import { DateRangeFilter } from '../../components/common/DateRange'
import { EmptyState, ErrorState, Skeleton, SkeletonRows } from '../../components/common/Feedback'
import { PriorityBadge, SlaBadge, StatusBadge } from '../../components/tickets/Badges'
import { CHART } from '../../constants/charts'
import { useAuth } from '../../hooks/useAuth'
import { useRange } from '../../hooks/useRange'
import { formatMinutes, formatPercent, timeAgo } from '../../utils/format'

function TicketMiniList({ items, showSla }: { items: Ticket[]; showSla?: boolean }) {
  return (
    <ul className="divide-y divide-slate-100">
      {items.map((t) => (
        <li key={t.id}>
          <Link to={`/tickets/${t.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-slate-50">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">{t.subject}</p>
              <p className="text-xs text-slate-500">
                <span className="font-mono">{t.ticketNumber}</span> · updated {timeAgo(t.lastActivityAt)}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {showSla ? <SlaBadge sla={t.sla} compact /> : <PriorityBadge priority={t.priority} />}
              <StatusBadge status={t.status} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  )
}

function EmployeeDashboard() {
  const { user, can } = useAuth()
  const open = useTicketsQuery({ requester: 'me', status: 'OPEN,IN_PROGRESS,PENDING,REOPENED', limit: 5, sortBy: 'lastActivityAt' })
  const resolved = useTicketsQuery({ requester: 'me', status: 'RESOLVED', limit: 5, sortBy: 'lastActivityAt' })
  const all = useTicketsQuery({ requester: 'me', limit: 1 })
  return (
    <>
      <PageHeader title={`Hi ${user?.firstName ?? ''} 👋`} description="Get help with IT issues, track your requests and find answers." />
      <div className="mb-6 grid gap-4 md:grid-cols-2">
        {can('ai:chat') && (
          <Link to="/chat" className="group rounded-xl bg-gradient-to-br from-brand-600 to-brand-800 p-6 text-white shadow-sm">
            <Bot className="size-7" />
            <p className="mt-3 text-lg font-semibold">Ask the AI assistant</p>
            <p className="mt-1 text-sm text-brand-100">Instant answers from your company knowledge base, 24/7.</p>
          </Link>
        )}
        <Link to="/tickets/new" className="group rounded-xl bg-white p-6 shadow-sm ring-1 ring-slate-200 hover:ring-brand-300">
          <PlusCircle className="size-7 text-brand-600" />
          <p className="mt-3 text-lg font-semibold text-slate-900">Report an issue</p>
          <p className="mt-1 text-sm text-slate-500">Create a ticket and our IT team will take care of it.</p>
        </Link>
      </div>
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-3">
        <StatCard label="Open requests" value={open.data?.pagination.total ?? '—'} icon={<Inbox className="size-4" />} />
        <StatCard label="Awaiting your confirmation" value={resolved.data?.pagination.total ?? '—'} icon={<CheckCircle2 className="size-4" />} hint="Resolved – please confirm or reopen" />
        <StatCard label="All my tickets" value={all.data?.pagination.total ?? '—'} icon={<TicketIcon className="size-4" />} />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="My open tickets" padded={false} actions={<Link to="/my-tickets" className="text-sm font-medium text-brand-600">View all</Link>}>
          {open.isLoading ? <SkeletonRows rows={3} /> : open.error ? <ErrorState error={open.error} /> : open.data?.items.length ? <TicketMiniList items={open.data.items} /> : <EmptyState title="No open tickets" description="Everything is working – great!" />}
        </Card>
        <Card title="Recently resolved" padded={false}>
          {resolved.isLoading ? <SkeletonRows rows={3} /> : resolved.data?.items.length ? <TicketMiniList items={resolved.data.items} /> : <EmptyState title="Nothing awaiting confirmation" />}
        </Card>
      </div>
    </>
  )
}

function AgentDashboard() {
  const { user } = useAuth()
  const range = useRange('30')
  const stats = useMyStatsQuery(range.query)
  const urgent = useTicketsQuery({ assignee: 'me', status: 'OPEN,IN_PROGRESS,REOPENED,PENDING', sortBy: 'dueAt', sortOrder: 'asc', limit: 6 })
  const unassigned = useTicketsQuery({ assignee: 'none', status: 'OPEN,REOPENED', sortBy: 'createdAt', limit: 5 })
  const s = stats.data
  return (
    <>
      <PageHeader title={`Welcome back, ${user?.firstName ?? ''}`} description="Your workload and performance at a glance." actions={<DateRangeFilter {...range.filter} onChange={range.onChange} />} />
      {stats.error ? (
        <ErrorState error={stats.error} onRetry={() => void stats.refetch()} />
      ) : (
        <>
          <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {!s ? (
              [1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)
            ) : (
              <>
                <StatCard label="Assigned to me" value={s.current.assigned} hint={`${s.current.inProgress} in progress`} icon={<Inbox className="size-4" />} />
                <StatCard label="Pending reply" value={s.current.pending} hint="SLA paused" icon={<Clock className="size-4" />} />
                <StatCard label="SLA breached" value={s.current.breached} tone={s.current.breached ? 'critical' : 'default'} hint={`${s.current.dueSoon} due within 4h`} icon={<AlertTriangle className="size-4" />} />
                <StatCard label="Resolved (period)" value={s.performance?.resolved ?? 0} hint={`SLA met ${formatPercent(s.performance?.slaCompliancePercent)} · avg ${formatMinutes(s.performance?.avgResolutionMinutes)}`} icon={<Timer className="size-4" />} tone="good" />
              </>
            )}
          </div>
          <div className="grid gap-6 xl:grid-cols-3">
            <div className="xl:col-span-2">
              <ChartCard
                title="Tickets I resolved"
                table={{ columns: ['Period', 'Resolved'], rows: (s?.trend ?? []).map((p) => [p.bucket, p.resolved]) }}
                empty={!!s && s.trend.every((p) => p.resolved === 0)}
              >
                {s ? <TrendChart data={s.trend} series={[{ key: 'resolved', label: 'Resolved', color: CHART.primary }]} /> : <Skeleton className="h-64" />}
              </ChartCard>
            </div>
            <Card title="Performance">
              {s?.performance ? (
                <dl className="space-y-3 text-sm">
                  {[
                    ['SLA compliance', formatPercent(s.performance.slaCompliancePercent)],
                    ['Avg. resolution time', formatMinutes(s.performance.avgResolutionMinutes)],
                    ['Avg. first response', formatMinutes(s.performance.avgFirstResponseMinutes)],
                    ['Reopened after resolve', s.performance.reopenedAfterResolve],
                  ].map(([k, v]) => (
                    <div key={k as string} className="flex justify-between">
                      <dt className="text-slate-500">{k}</dt>
                      <dd className="font-semibold tabular-nums text-slate-900">{v}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-sm text-slate-500">No resolved tickets in this period yet.</p>
              )}
            </Card>
          </div>
        </>
      )}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Due next" description="Your open tickets by SLA due date" padded={false} actions={<Link to="/queue" className="text-sm font-medium text-brand-600">My queue</Link>}>
          {urgent.isLoading ? <SkeletonRows rows={3} /> : urgent.data?.items.length ? <TicketMiniList items={urgent.data.items} showSla /> : <EmptyState title="You're all caught up" />}
        </Card>
        <Card title="Waiting for an agent" description="Unassigned tickets you can pick up" padded={false} actions={<Link to="/queue/team?assignee=none" className="text-sm font-medium text-brand-600">Team queue</Link>}>
          {unassigned.isLoading ? (
            <SkeletonRows rows={3} />
          ) : unassigned.data?.items.length ? (
            <TicketMiniList items={unassigned.data.items} showSla />
          ) : (
            <EmptyState title="No unassigned tickets" action={<Link to="/queue/team"><Button variant="secondary" size="sm">Open team queue</Button></Link>} />
          )}
        </Card>
      </div>
    </>
  )
}

export default function DashboardPage() {
  const { role } = useAuth()
  if (role === 'IT_ADMIN') return <Navigate to="/admin" replace />
  return role === 'IT_SUPPORT_AGENT' ? <AgentDashboard /> : <EmployeeDashboard />
}
