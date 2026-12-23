import { Download } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../../api/axios'
import { useAgentPerformanceQuery, useAiUsageReportQuery, useAnalyticsDistributionQuery, useSlaReportQuery, useTicketReportQuery } from '../../api/endpoints/analytics'
import type { RangeQuery } from '../../api/types'
import { ChartCard, GroupedBarChart, HBarChart, TrendChart } from '../../components/charts/Charts'
import { Button } from '../../components/common/Button'
import { Card, PageHeader, StatCard } from '../../components/common/Card'
import { DateRangeFilter } from '../../components/common/DateRange'
import { Badge, EmptyState, ErrorState, Skeleton, SkeletonRows } from '../../components/common/Feedback'
import { Select } from '../../components/common/Form'
import { DataTable, Pagination } from '../../components/common/Table'
import { Tabs } from '../../components/common/Tabs'
import { CHART, SERIES } from '../../constants/charts'
import { CATEGORIES, PRIORITIES, STATUSES, labelOf } from '../../constants/tickets'
import { useRange } from '../../hooks/useRange'
import { useToast } from '../../hooks/useToast'
import { useUrlState } from '../../hooks/useUrlState'
import { formatDateTime, formatMinutes, formatNumber, formatPercent, humanize } from '../../utils/format'

type Tab = 'tickets' | 'sla' | 'categories' | 'agents' | 'ai'
const EXPORT_TYPE: Record<Tab, string> = { tickets: 'tickets', sla: 'sla', categories: 'categories', agents: 'agents', ai: 'ai-usage' }

const met = (v: boolean | null) => (v === null ? <span className="text-slate-400">—</span> : v ? <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-600/20">Met</Badge> : <Badge className="bg-red-50 text-red-700 ring-red-600/20">Missed</Badge>)

function TicketsReport({ range }: { range: RangeQuery }) {
  const [f, setF] = useUrlState({ page: '1', status: '', priority: '', category: '' })
  const q = useTicketReportQuery({ ...range, page: Number(f.page) || 1, limit: 25, status: f.status || undefined, priority: f.priority || undefined, category: f.category || undefined })
  return (
    <Card padded={false}>
      <div className="flex flex-wrap gap-2 border-b border-slate-100 p-3">
        <Select aria-label="Status" value={f.status} onChange={(e) => setF({ status: e.target.value })} options={STATUSES} placeholder="All statuses" className="w-auto" />
        <Select aria-label="Priority" value={f.priority} onChange={(e) => setF({ priority: e.target.value })} options={PRIORITIES} placeholder="All priorities" className="w-auto" />
        <Select aria-label="Category" value={f.category} onChange={(e) => setF({ category: e.target.value })} options={CATEGORIES} placeholder="All categories" className="w-auto" />
      </div>
      {q.isLoading ? (
        <SkeletonRows />
      ) : q.error ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : !q.data?.items.length ? (
        <EmptyState title="No tickets created in this period" />
      ) : (
        <>
          <DataTable
            caption="Ticket report"
            rows={q.data.items}
            rowKey={(r) => r.id}
            columns={[
              { key: 'n', header: 'Ticket', cell: (r) => <Link to={`/tickets/${r.id}`} className="font-mono text-xs text-brand-600 hover:underline">{r.ticketNumber}</Link> },
              { key: 's', header: 'Subject', cell: (r) => <span className="line-clamp-1 max-w-64">{r.subject}</span> },
              { key: 'st', header: 'Status', cell: (r) => labelOf(STATUSES, r.status) },
              { key: 'p', header: 'Priority', cell: (r) => labelOf(PRIORITIES, r.priority) },
              { key: 'c', header: 'Category', cell: (r) => labelOf(CATEGORIES, r.category) },
              { key: 'a', header: 'Assignee', cell: (r) => r.assignee ?? <span className="text-slate-400">—</span> },
              { key: 'cr', header: 'Created', cell: (r) => <span className="whitespace-nowrap">{formatDateTime(r.createdAt)}</span> },
              { key: 'rt', header: 'Resolution', cell: (r) => formatMinutes(r.resolutionMinutes), align: 'right' },
              { key: 'fr', header: 'First resp.', cell: (r) => met(r.firstResponseSlaMet) },
              { key: 'rs', header: 'Resolution SLA', cell: (r) => met(r.resolutionSlaMet) },
            ]}
          />
          <Pagination meta={q.data.pagination} onPage={(p) => setF({ page: String(p) }, false)} />
        </>
      )}
    </Card>
  )
}

function SlaReportView({ range }: { range: RangeQuery }) {
  const q = useSlaReportQuery(range)
  if (q.isLoading) return <Skeleton className="h-80" />
  if (q.error || !q.data) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />
  const r = q.data
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <StatCard label="Open & breached" value={r.openTickets.breached} tone={r.openTickets.breached ? 'critical' : 'default'} />
        <StatCard label="Due within 4h" value={r.openTickets.atRiskSoon} tone={r.openTickets.atRiskSoon ? 'warning' : 'default'} />
        <StatCard label="Paused (pending)" value={r.openTickets.paused} />
        <StatCard label="Resolution breaches" value={r.events.resolutionBreaches} hint={`${r.events.resolutionWarnings} warnings`} />
        <StatCard label="Escalations" value={r.events.escalations} hint={`${r.events.firstResponseBreaches} first-response breaches`} />
      </div>
      <ChartCard
        title="SLA compliance by priority"
        description="Tickets resolved in the period"
        table={{
          columns: ['Priority', 'Resolved', 'Resolution SLA met', 'First response met', 'Avg. resolution'],
          rows: r.byPriority.map((p) => [labelOf(PRIORITIES, p.priority), p.resolved, formatPercent(p.resolutionCompliancePercent), formatPercent(p.firstResponseCompliancePercent), formatMinutes(p.avgResolutionMinutes)]),
        }}
        empty={r.byPriority.every((p) => !p.resolved)}
      >
        <GroupedBarChart
          unit="%"
          xKey="label"
          data={r.byPriority.map((p) => ({ label: labelOf(PRIORITIES, p.priority), resolution: p.resolutionCompliancePercent, firstResponse: p.firstResponseCompliancePercent }))}
          series={[
            { key: 'resolution', label: 'Resolution SLA met', color: SERIES[0] },
            { key: 'firstResponse', label: 'First response met', color: SERIES[1] },
          ]}
        />
      </ChartCard>
    </div>
  )
}

function CategoriesReport({ range }: { range: RangeQuery }) {
  const q = useAnalyticsDistributionQuery(range)
  if (q.isLoading) return <Skeleton className="h-80" />
  if (q.error || !q.data) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />
  const rows = q.data.byCategory
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <ChartCard title="Created by category" table={{ columns: ['Category', 'Created'], rows: rows.map((r) => [labelOf(CATEGORIES, r.key), r.created]) }} empty={rows.every((r) => !r.created)}>
        <HBarChart color={CHART.primary} data={rows.filter((r) => r.created).map((r) => ({ label: labelOf(CATEGORIES, r.key), value: r.created }))} />
      </ChartCard>
      <ChartCard title="Created by priority" table={{ columns: ['Priority', 'Created'], rows: q.data.byPriority.map((r) => [labelOf(PRIORITIES, r.key), r.created]) }} empty={q.data.byPriority.every((r) => !r.created)}>
        <HBarChart color={CHART.primary} data={q.data.byPriority.map((r) => ({ label: labelOf(PRIORITIES, r.key), value: r.created }))} />
      </ChartCard>
      <Card className="lg:col-span-2" padded={false} title="Category breakdown">
        <DataTable
          caption="Category breakdown"
          rows={rows}
          rowKey={(r) => r.key}
          columns={[
            { key: 'k', header: 'Category', cell: (r) => <span className="font-medium text-slate-900">{labelOf(CATEGORIES, r.key)}</span> },
            { key: 'c', header: 'Created', cell: (r) => r.created, align: 'right' },
            { key: 'o', header: 'Still open', cell: (r) => r.open, align: 'right' },
            { key: 'r', header: 'Resolved', cell: (r) => r.resolved, align: 'right' },
            { key: 'a', header: 'Avg. resolution', cell: (r) => formatMinutes(r.avgResolutionMinutes), align: 'right' },
            { key: 's', header: 'SLA met', cell: (r) => formatPercent(r.slaCompliancePercent), align: 'right' },
          ]}
        />
      </Card>
    </div>
  )
}

function AgentsReport({ range }: { range: RangeQuery }) {
  const [page, setPage] = useState(1)
  const q = useAgentPerformanceQuery({ ...range, page, limit: 20 })
  return (
    <Card padded={false}>
      {q.isLoading ? (
        <SkeletonRows />
      ) : q.error ? (
        <ErrorState error={q.error} onRetry={() => void q.refetch()} />
      ) : !q.data?.items.length ? (
        <EmptyState title="No agents yet" description="Invite IT support agents from the People page." />
      ) : (
        <>
          <DataTable
            caption="Agent performance"
            rows={q.data.items}
            rowKey={(r) => r.membershipId}
            columns={[
              { key: 'n', header: 'Agent', cell: (r) => (<div><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-500">{humanize(r.role)}{r.status !== 'ACTIVE' ? ' · deactivated' : ''}</p></div>) },
              { key: 'a', header: 'Active', cell: (r) => r.activeAssigned, align: 'right' },
              { key: 'p', header: 'Pending', cell: (r) => r.pending, align: 'right' },
              { key: 'r', header: 'Resolved', cell: (r) => r.resolved, align: 'right' },
              { key: 's', header: 'SLA met', cell: (r) => formatPercent(r.slaCompliancePercent), align: 'right' },
              { key: 'ar', header: 'Avg. resolution', cell: (r) => formatMinutes(r.avgResolutionMinutes), align: 'right' },
              { key: 'af', header: 'Avg. first response', cell: (r) => formatMinutes(r.avgFirstResponseMinutes), align: 'right' },
              { key: 'ro', header: 'Reopened', cell: (r) => r.reopenedAfterResolve, align: 'right' },
            ]}
          />
          <Pagination meta={q.data.pagination} onPage={setPage} />
        </>
      )}
    </Card>
  )
}

function AiReport({ range }: { range: RangeQuery }) {
  const q = useAiUsageReportQuery(range)
  if (q.isLoading) return <Skeleton className="h-80" />
  if (q.error || !q.data) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />
  const r = q.data
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="AI requests" value={formatNumber(r.totals.requests)} hint={`${r.totals.failures} failed`} />
        <StatCard label="Tokens" value={formatNumber(r.totals.tokens)} />
        <StatCard label="Self-service rate" value={formatPercent(r.chatbot.selfServiceRatePercent)} hint={`${r.chatbot.resolvedByAi} of ${r.chatbot.conversations} chats solved by AI`} tone="good" />
        <StatCard label="Helpful answers" value={formatPercent(r.chatbot.helpfulPercent)} hint={`${r.chatbot.helpfulFeedback} 👍 · ${r.chatbot.notHelpfulFeedback} 👎`} />
      </div>
      <div className="grid gap-6 xl:grid-cols-2">
        <ChartCard title="AI requests over time" table={{ columns: ['Period', 'Requests', 'Tokens'], rows: r.trend.map((p) => [p.bucket, p.requests, p.tokens]) }} empty={r.trend.every((p) => !p.requests)}>
          <TrendChart data={r.trend} series={[{ key: 'requests', label: 'Requests', color: CHART.primary }]} />
        </ChartCard>
        <ChartCard title="Requests by feature" table={{ columns: ['Feature', 'Requests', 'Failures', 'Tokens', 'Avg. latency (ms)'], rows: r.byOperation.map((o) => [humanize(o.operation), o.requests, o.failures, o.tokens, o.avgLatencyMs ?? '—']) }} empty={!r.byOperation.length}>
          <HBarChart color={CHART.primary} valueLabel="Requests" data={r.byOperation.map((o) => ({ label: humanize(o.operation), value: o.requests }))} />
        </ChartCard>
      </div>
      <Card title="AI suggestions on tickets" description="How agents responded to AI suggestions" padded={false}>
        <DataTable
          caption="AI suggestion decisions"
          rows={r.ticketAi}
          rowKey={(x) => x.kind}
          columns={[
            { key: 'k', header: 'Suggestion', cell: (x) => <span className="font-medium text-slate-900">{humanize(x.kind)}</span> },
            { key: 'g', header: 'Generated', cell: (x) => x.generated, align: 'right' },
            { key: 'a', header: 'Accepted', cell: (x) => x.accepted, align: 'right' },
            { key: 'o', header: 'Overridden', cell: (x) => x.overridden, align: 'right' },
            { key: 'd', header: 'Dismissed', cell: (x) => x.dismissed, align: 'right' },
            { key: 'p', header: 'Acceptance', cell: (x) => formatPercent(x.acceptancePercent), align: 'right' },
          ]}
        />
      </Card>
    </div>
  )
}

export default function ReportsPage() {
  const range = useRange('30')
  const [s, setS] = useUrlState({ tab: 'tickets' })
  const tab = s.tab as Tab
  const [exporting, setExporting] = useState(false)
  const toast = useToast()

  const exportCsv = async () => {
    setExporting(true)
    try {
      const res = await api.get<Blob>(`/analytics/reports/${EXPORT_TYPE[tab]}`, { params: { ...range.query, format: 'csv' }, responseType: 'blob' })
      const url = URL.createObjectURL(res.data)
      const a = document.createElement('a')
      a.href = url
      a.download = `smartdesk-${EXPORT_TYPE[tab]}-${new Date().toISOString().slice(0, 10)}.csv`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 10_000)
    } catch (err) {
      toast.error(err, 'Export failed')
    } finally {
      setExporting(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Reports & analytics"
        description="All figures are limited to your organization."
        actions={
          <>
            <DateRangeFilter {...range.filter} onChange={range.onChange} />
            <Button variant="secondary" icon={<Download className="size-4" />} loading={exporting} onClick={() => void exportCsv()}>
              Export CSV
            </Button>
          </>
        }
      />
      <div className="mb-6">
        <Tabs
          value={tab}
          onChange={(v) => setS({ tab: v })}
          tabs={[
            { value: 'tickets', label: 'Tickets' },
            { value: 'sla', label: 'SLA' },
            { value: 'categories', label: 'Categories' },
            { value: 'agents', label: 'Agent performance' },
            { value: 'ai', label: 'AI usage' },
          ]}
        />
      </div>
      {tab === 'tickets' && <TicketsReport range={range.query} />}
      {tab === 'sla' && <SlaReportView range={range.query} />}
      {tab === 'categories' && <CategoriesReport range={range.query} />}
      {tab === 'agents' && <AgentsReport range={range.query} />}
      {tab === 'ai' && <AiReport range={range.query} />}
    </>
  )
}
