import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTicketsQuery } from '../../api/endpoints/tickets'
import type { Ticket, TicketListQuery } from '../../api/types'
import { CATEGORIES, PRIORITIES, STATUSES, labelOf } from '../../constants/tickets'
import { useDebounce } from '../../hooks/useDebounce'
import { useUrlState } from '../../hooks/useUrlState'
import { personName, timeAgo } from '../../utils/format'
import { Card } from '../common/Card'
import { EmptyState, ErrorState, SkeletonRows } from '../common/Feedback'
import { Input, Select } from '../common/Form'
import { DataTable, Pagination, type Column } from '../common/Table'
import { PriorityBadge, SlaBadge, StatusBadge } from './Badges'

export type TicketColumn = 'number' | 'subject' | 'status' | 'priority' | 'category' | 'requester' | 'assignee' | 'sla' | 'updated' | 'created'

const COLUMNS: Record<TicketColumn, Column<Ticket>> = {
  number: { key: 'number', header: 'Ticket', cell: (t) => <span className="font-mono text-xs text-slate-500">{t.ticketNumber}</span>, className: 'w-28' },
  subject: {
    key: 'subject',
    header: 'Subject',
    cell: (t) => (
      <div className="min-w-48 max-w-md">
        <p className="truncate font-medium text-slate-900">{t.subject}</p>
        {t.team && <p className="truncate text-xs text-slate-500">{t.team.name}</p>}
      </div>
    ),
  },
  status: { key: 'status', header: 'Status', cell: (t) => <StatusBadge status={t.status} /> },
  priority: { key: 'priority', header: 'Priority', cell: (t) => <PriorityBadge priority={t.priority} /> },
  category: { key: 'category', header: 'Category', cell: (t) => <span className="text-slate-600">{labelOf(CATEGORIES, t.category)}</span> },
  requester: { key: 'requester', header: 'Requester', cell: (t) => <span className="whitespace-nowrap">{personName(t.requester)}</span> },
  assignee: { key: 'assignee', header: 'Assignee', cell: (t) => (t.assignee ? <span className="whitespace-nowrap">{personName(t.assignee)}</span> : <span className="text-slate-400">Unassigned</span>) },
  sla: { key: 'sla', header: 'SLA', cell: (t) => <SlaBadge sla={t.sla} compact /> },
  updated: { key: 'updated', header: 'Updated', cell: (t) => <span className="whitespace-nowrap text-slate-500">{timeAgo(t.lastActivityAt)}</span> },
  created: { key: 'created', header: 'Created', cell: (t) => <span className="whitespace-nowrap text-slate-500">{timeAgo(t.createdAt)}</span> },
}

/**
 * Ticket list with search, filters and pagination stored in the URL. `fixed` filters (e.g.
 * requester=me) always apply; the backend additionally scopes results to what the caller may see.
 */
export function TicketTable({
  fixed = {},
  columns,
  showAssigneeFilter,
  emptyTitle = 'No tickets found',
  emptyDescription,
  emptyAction,
}: {
  fixed?: TicketListQuery
  columns: TicketColumn[]
  showAssigneeFilter?: boolean
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: React.ReactNode
}) {
  const navigate = useNavigate()
  const [f, setF] = useUrlState({ page: '1', search: '', status: '', priority: '', category: '', assignee: '', sla: '', sort: 'lastActivityAt' })
  const [search, setSearch] = useState(f.search)
  const debounced = useDebounce(search)
  useEffect(() => {
    if (debounced !== f.search) setF({ search: debounced })
  }, [debounced, f.search, setF])

  const query: TicketListQuery = {
    page: Number(f.page) || 1,
    limit: 20,
    search: f.search || undefined,
    status: f.status || undefined,
    priority: f.priority || undefined,
    category: f.category || undefined,
    assignee: f.assignee || undefined,
    slaBreached: f.sla === 'breached' ? true : undefined,
    overdue: f.sla === 'overdue' ? true : undefined,
    sortBy: f.sort,
    sortOrder: 'desc',
    ...fixed,
  }
  const { data, isLoading, isFetching, error, refetch } = useTicketsQuery(query)
  const filtered = Boolean(f.search || f.status || f.priority || f.category || f.assignee || f.sla)

  return (
    <Card padded={false}>
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 p-3">
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search subject, description or number…" className="pl-9" aria-label="Search tickets" />
        </div>
        <Select aria-label="Status" value={f.status} onChange={(e) => setF({ status: e.target.value })} options={STATUSES} placeholder="All statuses" className="w-auto" />
        <Select aria-label="Priority" value={f.priority} onChange={(e) => setF({ priority: e.target.value })} options={PRIORITIES} placeholder="All priorities" className="w-auto" />
        <Select aria-label="Category" value={f.category} onChange={(e) => setF({ category: e.target.value })} options={CATEGORIES} placeholder="All categories" className="w-auto" />
        {showAssigneeFilter && (
          <Select
            aria-label="Assignee"
            value={f.assignee}
            onChange={(e) => setF({ assignee: e.target.value })}
            options={[
              { value: 'me', label: 'Assigned to me' },
              { value: 'none', label: 'Unassigned' },
            ]}
            placeholder="Any assignee"
            className="w-auto"
          />
        )}
        <Select
          aria-label="SLA"
          value={f.sla}
          onChange={(e) => setF({ sla: e.target.value })}
          options={[
            { value: 'breached', label: 'SLA breached' },
            { value: 'overdue', label: 'Overdue (open)' },
          ]}
          placeholder="Any SLA"
          className="w-auto"
        />
        <Select
          aria-label="Sort"
          value={f.sort}
          onChange={(e) => setF({ sort: e.target.value })}
          options={[
            { value: 'lastActivityAt', label: 'Recently active' },
            { value: 'createdAt', label: 'Newest' },
            { value: 'dueAt', label: 'Due date' },
            { value: 'priority', label: 'Priority' },
          ]}
          className="w-auto"
        />
      </div>
      {isLoading ? (
        <SkeletonRows />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : !data?.items.length ? (
        <EmptyState title={filtered ? 'No tickets match these filters' : emptyTitle} description={filtered ? 'Try clearing some filters.' : emptyDescription} action={filtered ? undefined : emptyAction} />
      ) : (
        <div className={isFetching ? 'opacity-70 transition-opacity' : ''}>
          <DataTable columns={columns.map((c) => COLUMNS[c])} rows={data.items} rowKey={(t) => t.id} onRowClick={(t) => navigate(`/tickets/${t.id}`)} caption="Tickets" />
          <Pagination meta={data.pagination} onPage={(p) => setF({ page: String(p) }, false)} />
        </div>
      )}
    </Card>
  )
}
