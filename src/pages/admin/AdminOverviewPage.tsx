import { AlertTriangle, CheckCircle2, Clock, Flame, Inbox, Loader, Timer, UserX } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAgentPerformanceQuery, useAnalyticsDistributionQuery, useAnalyticsOverviewQuery, useAnalyticsTrendsQuery } from '../../api/endpoints/analytics'
import { ChartCard, HBarChart, TrendChart } from '../../components/charts/Charts'
import { Card, PageHeader, StatCard } from '../../components/common/Card'
import { DateRangeFilter } from '../../components/common/DateRange'
import { ErrorState, Skeleton, SkeletonRows } from '../../components/common/Feedback'
import { DataTable } from '../../components/common/Table'
import { CHART, SERIES } from '../../constants/charts'
import { CATEGORIES, labelOf } from '../../constants/tickets'
import { useRange } from '../../hooks/useRange'
import { formatMinutes, formatPercent } from '../../utils/format'

export default function AdminOverviewPage() {
  const range = useRange('30')
  const overview = useAnalyticsOverviewQuery(range.query)
  const trends = useAnalyticsTrendsQuery(range.query)
  const dist = useAnalyticsDistributionQuery(range.query)
  const agents = useAgentPerformanceQuery({ ...range.query, limit: 5 })
  const o = overview.data

  return (
    <>
      <PageHeader title="Service desk overview" description="Live workload, SLA health and trends for your organization." actions={<DateRangeFilter {...range.filter} onChange={range.onChange} />} />
      {overview.error ? (
        <ErrorState error={overview.error} onRetry={() => void overview.refetch()} />
      ) : (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {!o ? (
            Array.from({ length: 8 }, (_, i) => <Skeleton key={i} className="h-24" />)
          ) : (
            <>
              <StatCard label="Total tickets" value={o.tickets.total} hint={`${o.tickets.createdInRange} created in period`} icon={<Inbox className="size-4" />} />
              <StatCard label="Open" value={o.tickets.open + o.tickets.reopened} hint={`${o.tickets.pending} pending requester`} icon={<Clock className="size-4" />} />
              <StatCard label="In progress" value={o.tickets.inProgress} icon={<Loader className="size-4" />} />
              <StatCard label="Resolved" value={o.tickets.resolved} hint={`${o.tickets.resolvedInRange} in period`} icon={<CheckCircle2 className="size-4" />} tone="good" />
              <StatCard label="Critical open" value={o.tickets.criticalOpen} icon={<Flame className="size-4" />} tone={o.tickets.criticalOpen ? 'critical' : 'default'} />
              <StatCard label="SLA breached (open)" value={o.tickets.breachedOpen} icon={<AlertTriangle className="size-4" />} tone={o.tickets.breachedOpen ? 'warning' : 'default'} />
              <StatCard label="SLA compliance" value={formatPercent(o.sla.resolutionCompliancePercent)} hint={`First response ${formatPercent(o.sla.firstResponseCompliancePercent)}`} icon={<Timer className="size-4" />} />
              <StatCard label="Avg. resolution" value={formatMinutes(o.sla.avgResolutionMinutes)} hint={`${o.tickets.unassigned} unassigned open`} icon={<UserX className="size-4" />} />
            </>
          )}
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <ChartCard
            title="Ticket volume"
            description={trends.data ? `Per ${trends.data.range.interval} · ${trends.data.timezone}` : undefined}
            table={{ columns: ['Period', 'Created', 'Resolved', 'SLA breaches'], rows: (trends.data?.points ?? []).map((p) => [p.bucket, p.created, p.resolved, p.breached]) }}
            empty={!!trends.data && trends.data.points.every((p) => !p.created && !p.resolved)}
          >
            {trends.isLoading ? (
              <Skeleton className="h-64" />
            ) : trends.error ? (
              <ErrorState error={trends.error} />
            ) : (
              <TrendChart
                data={trends.data?.points ?? []}
                series={[
                  { key: 'created', label: 'Created', color: SERIES[0] },
                  { key: 'resolved', label: 'Resolved', color: SERIES[1] },
                  { key: 'breached', label: 'SLA breaches', color: SERIES[2] },
                ]}
              />
            )}
          </ChartCard>
        </div>
        <ChartCard
          title="Tickets by category"
          description="Created in period"
          table={{ columns: ['Category', 'Created', 'Open', 'Resolved', 'SLA met'], rows: (dist.data?.byCategory ?? []).map((r) => [labelOf(CATEGORIES, r.key), r.created, r.open, r.resolved, formatPercent(r.slaCompliancePercent)]) }}
          empty={!!dist.data && dist.data.byCategory.every((r) => !r.created)}
        >
          {dist.isLoading ? <Skeleton className="h-64" /> : <HBarChart color={CHART.primary} data={(dist.data?.byCategory ?? []).filter((r) => r.created).map((r) => ({ label: labelOf(CATEGORIES, r.key), value: r.created }))} />}
        </ChartCard>
      </div>
      <Card className="mt-6" title="Top agents" description="By tickets resolved in the period" padded={false} actions={<Link to="/admin/reports?tab=agents" className="text-sm font-medium text-brand-600">Full report</Link>}>
        {agents.isLoading ? (
          <SkeletonRows rows={3} />
        ) : agents.error ? (
          <ErrorState error={agents.error} />
        ) : (
          <DataTable
            caption="Agent performance"
            rows={agents.data?.items ?? []}
            rowKey={(r) => r.membershipId}
            columns={[
              { key: 'name', header: 'Agent', cell: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
              { key: 'active', header: 'Active', cell: (r) => r.activeAssigned, align: 'right' },
              { key: 'resolved', header: 'Resolved', cell: (r) => r.resolved, align: 'right' },
              { key: 'sla', header: 'SLA met', cell: (r) => formatPercent(r.slaCompliancePercent), align: 'right' },
              { key: 'avg', header: 'Avg. resolution', cell: (r) => formatMinutes(r.avgResolutionMinutes), align: 'right' },
            ]}
          />
        )}
      </Card>
    </>
  )
}
