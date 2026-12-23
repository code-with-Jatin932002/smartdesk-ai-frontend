import { Bot, Building2, Ticket, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { usePlatformAiUsageQuery, usePlatformOrgActivityQuery, usePlatformOverviewQuery, usePlatformTrendsQuery } from '../../api/endpoints/analytics'
import { ChartCard, HBarChart, TrendChart } from '../../components/charts/Charts'
import { Card, PageHeader, StatCard } from '../../components/common/Card'
import { DateRangeFilter } from '../../components/common/DateRange'
import { ErrorState, Skeleton, SkeletonRows } from '../../components/common/Feedback'
import { DataTable } from '../../components/common/Table'
import { CHART, SERIES } from '../../constants/charts'
import { useRange } from '../../hooks/useRange'
import { formatNumber, humanize, timeAgo } from '../../utils/format'

export default function PlatformOverviewPage() {
  const range = useRange('30')
  const o = usePlatformOverviewQuery(range.query)
  const t = usePlatformTrendsQuery(range.query)
  const ai = usePlatformAiUsageQuery(range.query)
  const top = usePlatformOrgActivityQuery({ ...range.query, limit: 5, sort: 'tickets' })
  const d = o.data
  return (
    <>
      <PageHeader title="Platform overview" description="Aggregated usage across all organizations." actions={<DateRangeFilter {...range.filter} onChange={range.onChange} />} />
      {o.error ? (
        <ErrorState error={o.error} onRetry={() => void o.refetch()} />
      ) : (
        <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {!d ? (
            [1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-24" />)
          ) : (
            <>
              <StatCard label="Organizations" value={formatNumber(d.organizations)} hint={`${d.activeOrganizations} active · ${d.newOrganizations} new`} icon={<Building2 className="size-4" />} />
              <StatCard label="Users" value={formatNumber(d.users)} hint={`${d.activeUsers} active in period · ${d.newUsers} new`} icon={<Users className="size-4" />} />
              <StatCard label="Tickets" value={formatNumber(d.tickets)} hint={`${formatNumber(d.ticketsInRange)} in period · ${formatNumber(d.openTickets)} open`} icon={<Ticket className="size-4" />} />
              <StatCard label="AI requests" value={formatNumber(d.aiRequests)} hint={`${formatNumber(d.aiTokens)} tokens · ${formatNumber(d.conversations)} chats`} icon={<Bot className="size-4" />} />
            </>
          )}
        </div>
      )}
      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="Platform activity" table={{ columns: ['Period', 'Tickets', 'New orgs', 'New users'], rows: (t.data?.points ?? []).map((p) => [p.bucket, p.tickets, p.organizations, p.users]) }} empty={!!t.data && t.data.points.every((p) => !p.tickets && !p.users && !p.organizations)}>
          {t.isLoading ? (
            <Skeleton className="h-64" />
          ) : (
            <TrendChart
              data={t.data?.points ?? []}
              series={[
                { key: 'tickets', label: 'Tickets', color: SERIES[0] },
                { key: 'users', label: 'New users', color: SERIES[1] },
                { key: 'organizations', label: 'New organizations', color: SERIES[2] },
              ]}
            />
          )}
        </ChartCard>
        <ChartCard title="AI requests" table={{ columns: ['Period', 'Requests', 'Tokens'], rows: (t.data?.points ?? []).map((p) => [p.bucket, p.aiRequests, p.aiTokens]) }} empty={!!t.data && t.data.points.every((p) => !p.aiRequests)}>
          {t.isLoading ? <Skeleton className="h-64" /> : <TrendChart data={t.data?.points ?? []} series={[{ key: 'aiRequests', label: 'AI requests', color: CHART.primary }]} />}
        </ChartCard>
        <ChartCard title="AI usage by feature" table={{ columns: ['Feature', 'Requests', 'Failures', 'Tokens'], rows: (ai.data?.byOperation ?? []).map((r) => [humanize(r.operation), r.requests, r.failures, r.tokens]) }} empty={!!ai.data && !ai.data.byOperation.length}>
          {ai.isLoading ? <Skeleton className="h-48" /> : <HBarChart valueLabel="Requests" data={(ai.data?.byOperation ?? []).map((r) => ({ label: humanize(r.operation), value: r.requests }))} />}
        </ChartCard>
        <Card title="AI usage by provider" padded={false}>
          {ai.isLoading ? (
            <SkeletonRows rows={3} />
          ) : (
            <DataTable
              caption="AI usage by provider"
              rows={ai.data?.byProvider ?? []}
              rowKey={(r) => `${r.provider}-${r.model}`}
              columns={[
                { key: 'p', header: 'Provider', cell: (r) => <span className="font-medium text-slate-900">{r.provider}</span> },
                { key: 'm', header: 'Model', cell: (r) => <span className="font-mono text-xs">{r.model}</span> },
                { key: 'r', header: 'Requests', cell: (r) => formatNumber(r.requests), align: 'right' },
                { key: 'f', header: 'Failures', cell: (r) => formatNumber(r.failures), align: 'right' },
                { key: 't', header: 'Tokens', cell: (r) => formatNumber(r.tokens), align: 'right' },
              ]}
            />
          )}
        </Card>
      </div>
      <Card className="mt-6" title="Most active organizations" padded={false} actions={<Link to="/platform/organizations" className="text-sm font-medium text-brand-600">All organizations</Link>}>
        {top.isLoading ? (
          <SkeletonRows rows={3} />
        ) : (
          <DataTable
            caption="Most active organizations"
            rows={top.data?.items ?? []}
            rowKey={(r) => r.id}
            columns={[
              { key: 'n', header: 'Organization', cell: (r) => <span className="font-medium text-slate-900">{r.name}</span> },
              { key: 'm', header: 'Members', cell: (r) => r.activeMembers, align: 'right' },
              { key: 't', header: 'Tickets (period)', cell: (r) => r.ticketsInRange, align: 'right' },
              { key: 'a', header: 'AI requests', cell: (r) => formatNumber(r.aiRequests), align: 'right' },
              { key: 'l', header: 'Last activity', cell: (r) => (r.lastActivityAt ? timeAgo(r.lastActivityAt) : '—') },
            ]}
          />
        )}
      </Card>
    </>
  )
}
