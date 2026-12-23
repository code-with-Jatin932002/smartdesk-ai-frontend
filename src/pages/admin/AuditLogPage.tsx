import { useState } from 'react'
import { useAuditLogsQuery } from '../../api/endpoints/organization'
import type { AuditLog } from '../../api/types'
import { Card, PageHeader } from '../../components/common/Card'
import { EmptyState, ErrorState, SkeletonRows } from '../../components/common/Feedback'
import { Select } from '../../components/common/Form'
import { TENANT_AUDIT_ACTIONS } from '../../constants/audit'
import { Modal } from '../../components/common/Modal'
import { DataTable, Pagination } from '../../components/common/Table'
import { formatDateTime, personName } from '../../utils/format'

export function AuditTable({ rows, onOpen }: { rows: AuditLog[]; onOpen: (r: AuditLog) => void }) {
  return (
    <DataTable
      caption="Audit log"
      rows={rows}
      rowKey={(r) => r.id}
      onRowClick={onOpen}
      columns={[
        { key: 't', header: 'When', cell: (r) => <span className="whitespace-nowrap text-slate-500">{formatDateTime(r.createdAt)}</span> },
        { key: 'a', header: 'Action', cell: (r) => <span className="font-mono text-xs text-slate-800">{r.action}</span> },
        { key: 'u', header: 'Actor', cell: (r) => (r.actor ? <span>{personName(r.actor)} <span className="text-xs text-slate-400">{r.actor.email}</span></span> : <span className="text-slate-400">System</span>) },
        { key: 'g', header: 'Target', cell: (r) => (r.targetType ? <span className="text-xs text-slate-500">{r.targetType}</span> : '—') },
        { key: 'ip', header: 'IP', cell: (r) => <span className="font-mono text-xs text-slate-500">{r.ipAddress ?? '—'}</span> },
      ]}
    />
  )
}

export function AuditDetail({ log, onClose }: { log: AuditLog | null; onClose: () => void }) {
  return (
    <Modal open={!!log} onClose={onClose} title={log?.action ?? ''} size="lg">
      {log && (
        <dl className="space-y-3 text-sm">
          <div><dt className="text-slate-500">When</dt><dd>{formatDateTime(log.createdAt)}</dd></div>
          <div><dt className="text-slate-500">Actor</dt><dd>{log.actor ? `${personName(log.actor)} (${log.actor.email})` : 'System'}</dd></div>
          <div><dt className="text-slate-500">Target</dt><dd className="font-mono text-xs">{log.targetType ?? '—'} {log.targetId ?? ''}</dd></div>
          <div>
            <dt className="text-slate-500">Details</dt>
            <dd><pre className="mt-1 max-h-72 overflow-auto rounded-lg bg-slate-50 p-3 text-xs ring-1 ring-slate-200">{JSON.stringify(log.metadata, null, 2)}</pre></dd>
          </div>
        </dl>
      )}
    </Modal>
  )
}

export default function AuditLogPage() {
  const [page, setPage] = useState(1)
  const [action, setAction] = useState('')
  const q = useAuditLogsQuery({ page, limit: 25, action: action || undefined })
  const [open, setOpen] = useState<AuditLog | null>(null)
  return (
    <>
      <PageHeader title="Audit log" description="Security-relevant changes in your organization." />
      <Card padded={false}>
        <div className="border-b border-slate-100 p-3">
          <Select value={action} onChange={(e) => (setAction(e.target.value), setPage(1))} placeholder="All actions" options={TENANT_AUDIT_ACTIONS.map((a) => ({ value: a, label: a }))} className="max-w-sm" aria-label="Filter by action" />
        </div>
        {q.isLoading ? <SkeletonRows /> : q.error ? <ErrorState error={q.error} onRetry={() => void q.refetch()} /> : !q.data?.items.length ? <EmptyState title="No audit entries" /> : (
          <>
            <AuditTable rows={q.data.items} onOpen={setOpen} />
            <Pagination meta={q.data.pagination} onPage={setPage} />
          </>
        )}
      </Card>
      <AuditDetail log={open} onClose={() => setOpen(null)} />
    </>
  )
}
