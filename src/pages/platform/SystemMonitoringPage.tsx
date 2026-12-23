import { CheckCircle2, Database, Mail, RefreshCw, Server, TriangleAlert, Cpu, Layers } from 'lucide-react'
import { useState } from 'react'
import { usePlatformAuditLogsQuery, useSystemStatusQuery } from '../../api/endpoints/analytics'
import type { AuditLog } from '../../api/types'
import { Button } from '../../components/common/Button'
import { Card, PageHeader } from '../../components/common/Card'
import { Badge, EmptyState, ErrorState, PageLoader, SkeletonRows } from '../../components/common/Feedback'
import { Pagination } from '../../components/common/Table'
import { formatDateTime, formatNumber } from '../../utils/format'
import { AuditDetail, AuditTable } from '../admin/AuditLogPage'

const ok = (good: boolean, label: string) =>
  good ? (
    <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-600/20"><CheckCircle2 className="size-3" /> {label}</Badge>
  ) : (
    <Badge className="bg-amber-50 text-amber-800 ring-amber-600/20"><TriangleAlert className="size-3" /> {label}</Badge>
  )

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between py-1.5 text-sm">
      <dt className="text-slate-500">{k}</dt>
      <dd className="font-medium tabular-nums text-slate-800">{v}</dd>
    </div>
  )
}

function uptime(s: number) {
  const d = Math.floor(s / 86400)
  const h = Math.floor((s % 86400) / 3600)
  const m = Math.floor((s % 3600) / 60)
  return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`
}

export default function SystemMonitoringPage() {
  const q = useSystemStatusQuery(undefined, { pollingInterval: 30_000 })
  const [page, setPage] = useState(1)
  const audit = usePlatformAuditLogsQuery({ page, limit: 15 })
  const [open, setOpen] = useState<AuditLog | null>(null)
  if (q.isLoading) return <PageLoader />
  if (q.error || !q.data) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />
  const s = q.data
  return (
    <>
      <PageHeader
        title="System monitoring"
        description={`Checked ${formatDateTime(s.checkedAt)} · refreshes every 30 seconds. Secrets are never displayed.`}
        actions={
          <>
            {s.status === 'ok' ? <Badge className="bg-emerald-50 px-3 py-1 text-sm text-emerald-700 ring-emerald-600/20"><CheckCircle2 className="size-4" /> All systems operational</Badge> : <Badge className="bg-amber-50 px-3 py-1 text-sm text-amber-800 ring-amber-600/20"><TriangleAlert className="size-4" /> Degraded</Badge>}
            <Button variant="secondary" icon={<RefreshCw className="size-4" />} loading={q.isFetching} onClick={() => void q.refetch()}>Refresh</Button>
          </>
        }
      />
      <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
        <Card title={<span className="inline-flex items-center gap-1.5"><Server className="size-4" /> Application</span>}>
          <dl className="divide-y divide-slate-100">
            <Row k="Environment" v={s.process.env} />
            <Row k="Node.js" v={s.process.node} />
            <Row k="Uptime" v={uptime(s.process.uptimeSeconds)} />
            <Row k="Memory (RSS)" v={`${s.process.rssMb} MB`} />
            <Row k="Heap used" v={`${s.process.heapUsedMb} MB`} />
          </dl>
        </Card>
        <Card title={<span className="inline-flex items-center gap-1.5"><Database className="size-4" /> Database & queues</span>}>
          <dl className="divide-y divide-slate-100">
            <Row k="PostgreSQL" v={ok(s.database.ok, s.database.ok ? 'Connected' : 'Unavailable')} />
            <Row k="Latency" v={s.database.latencyMs !== null ? `${s.database.latencyMs} ms` : '—'} />
            <Row k="Job queue" v={s.queues.mode} />
            <Row k="Redis" v={ok(s.queues.redisConfigured, s.queues.redisConfigured ? 'Configured' : 'Not configured')} />
          </dl>
        </Card>
        <Card title={<span className="inline-flex items-center gap-1.5"><Mail className="size-4" /> Email & notifications</span>}>
          <dl className="divide-y divide-slate-100">
            <Row k="SMTP" v={ok(s.email.smtpConfigured, s.email.smtpConfigured ? 'Configured' : 'Not configured')} />
            <Row k="Sent (24h)" v={formatNumber(s.email.sent24h)} />
            <Row k="Pending" v={formatNumber(s.email.pending)} />
            <Row k="Failed" v={<span className={s.email.failed ? 'text-red-700' : undefined}>{formatNumber(s.email.failed)}</span>} />
            <Row k="Notification backlog" v={formatNumber(s.email.outboxBacklog)} />
          </dl>
        </Card>
        <Card title={<span className="inline-flex items-center gap-1.5"><Cpu className="size-4" /> AI providers</span>}>
          <dl className="divide-y divide-slate-100">
            {s.ai.chatProviders.map((p, i) => (
              <Row key={`${p.name}-${p.model}`} k={i === 0 ? 'Chat (primary)' : 'Chat (fallback)'} v={<span>{p.name} · <span className="font-mono text-xs">{p.model}</span></span>} />
            ))}
            <Row k="Embeddings" v={s.ai.embeddingProvider ? <span>{s.ai.embeddingProvider.name} · <span className="font-mono text-xs">{s.ai.embeddingProvider.model}</span></span> : 'Not configured'} />
            <Row k="Requests (1h)" v={formatNumber(s.ai.lastHour.requests)} />
            <Row k="Failures (1h)" v={<span className={s.ai.lastHour.failures ? 'text-red-700' : undefined}>{formatNumber(s.ai.lastHour.failures)}</span>} />
            <Row k="p95 latency (1h)" v={s.ai.lastHour.p95LatencyMs !== null ? `${s.ai.lastHour.p95LatencyMs} ms` : '—'} />
          </dl>
        </Card>
        <Card title={<span className="inline-flex items-center gap-1.5"><Layers className="size-4" /> Background work</span>}>
          <dl className="divide-y divide-slate-100">
            <Row k="KB indexing pending" v={formatNumber(s.knowledgeBase.indexing.pending)} />
            <Row k="KB indexing failed" v={<span className={s.knowledgeBase.indexing.failed ? 'text-red-700' : undefined}>{formatNumber(s.knowledgeBase.indexing.failed)}</span>} />
            <Row k="SLA breaches (24h)" v={formatNumber(s.sla.breaches24h)} />
            <Row k="Escalations (24h)" v={formatNumber(s.sla.escalations24h)} />
          </dl>
        </Card>
      </div>
      <Card className="mt-6" title="Platform audit log" padded={false}>
        {audit.isLoading ? <SkeletonRows /> : audit.error ? <ErrorState error={audit.error} /> : !audit.data?.items.length ? <EmptyState title="No entries" /> : (
          <>
            <AuditTable rows={audit.data.items} onOpen={setOpen} />
            <Pagination meta={audit.data.pagination} onPage={setPage} />
          </>
        )}
      </Card>
      <AuditDetail log={open} onClose={() => setOpen(null)} />
    </>
  )
}
