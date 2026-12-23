import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { usePlatformOrganizationQuery, usePlatformOrgActivityQuery, useSetOrganizationActiveMutation } from '../../api/endpoints/analytics'
import type { OrgActivity } from '../../api/types'
import { Button } from '../../components/common/Button'
import { Card, PageHeader } from '../../components/common/Card'
import { Badge, EmptyState, ErrorState, SkeletonRows, Spinner } from '../../components/common/Feedback'
import { Input, Select } from '../../components/common/Form'
import { ConfirmDialog, Modal } from '../../components/common/Modal'
import { DataTable, Pagination } from '../../components/common/Table'
import { DateRangeFilter } from '../../components/common/DateRange'
import { ROLE_LABEL } from '../../constants/tickets'
import { useDebounce } from '../../hooks/useDebounce'
import { useRange } from '../../hooks/useRange'
import { useToast } from '../../hooks/useToast'
import { useUrlState } from '../../hooks/useUrlState'
import { formatDate, formatNumber, personName, timeAgo } from '../../utils/format'

function OrgDetail({ id, onClose }: { id: string | null; onClose: () => void }) {
  const q = usePlatformOrganizationQuery(id ?? '', { skip: !id })
  const o = q.data
  return (
    <Modal open={!!id} onClose={onClose} title={o?.name ?? 'Organization'}>
      {q.isLoading ? (
        <Spinner />
      ) : q.error || !o ? (
        <ErrorState error={q.error} />
      ) : (
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between"><dt className="text-slate-500">Slug</dt><dd className="font-mono text-xs">{o.slug}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Created</dt><dd>{formatDate(o.createdAt)}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Owner</dt><dd>{o.owner ? `${personName(o.owner)} (${o.owner.email})` : '—'}</dd></div>
          <div className="flex justify-between"><dt className="text-slate-500">Members / teams</dt><dd>{o.counts.members} / {o.counts.teams}</dd></div>
          <div>
            <dt className="mb-1 text-slate-500">Memberships by role</dt>
            <dd className="flex flex-wrap gap-2">
              {o.membershipsByRole.map((m) => (
                <Badge key={`${m.role}-${m.status}`}>{ROLE_LABEL[m.role]} · {m.status.toLowerCase()}: {m.count}</Badge>
              ))}
            </dd>
          </div>
        </dl>
      )}
    </Modal>
  )
}

export default function PlatformOrganizationsPage() {
  const range = useRange('30')
  const [f, setF] = useUrlState({ page: '1', search: '', sort: 'tickets' })
  const [text, setText] = useState(f.search)
  const debounced = useDebounce(text)
  useEffect(() => {
    if (debounced !== f.search) setF({ search: debounced })
  }, [debounced, f.search, setF])
  const q = usePlatformOrgActivityQuery({ ...range.query, page: Number(f.page) || 1, limit: 20, sort: f.sort, search: f.search || undefined })
  const [setActive, activeState] = useSetOrganizationActiveMutation()
  const [confirm, setConfirm] = useState<OrgActivity | null>(null)
  const [detail, setDetail] = useState<string | null>(null)
  const toast = useToast()

  return (
    <>
      <PageHeader title="Organizations" description="Tenant activity and status. Ticket content is never shown here." actions={<DateRangeFilter {...range.filter} onChange={range.onChange} />} />
      <Card padded={false}>
        <div className="flex flex-wrap gap-2 border-b border-slate-100 p-3">
          <div className="relative min-w-52 flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400" />
            <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Search by name or slug…" className="pl-9" aria-label="Search organizations" />
          </div>
          <Select
            aria-label="Sort"
            value={f.sort}
            onChange={(e) => setF({ sort: e.target.value })}
            className="w-auto"
            options={[
              { value: 'tickets', label: 'Most tickets' },
              { value: 'members', label: 'Most members' },
              { value: 'aiTokens', label: 'Most AI tokens' },
              { value: 'lastActivity', label: 'Recently active' },
              { value: 'name', label: 'Name' },
            ]}
          />
        </div>
        {q.isLoading ? (
          <SkeletonRows />
        ) : q.error ? (
          <ErrorState error={q.error} onRetry={() => void q.refetch()} />
        ) : !q.data?.items.length ? (
          <EmptyState title="No organizations found" />
        ) : (
          <>
            <DataTable
              caption="Organizations"
              rows={q.data.items}
              rowKey={(r) => r.id}
              onRowClick={(r) => setDetail(r.id)}
              columns={[
                { key: 'n', header: 'Organization', cell: (r) => (<div><p className="font-medium text-slate-900">{r.name}</p><p className="text-xs text-slate-500">{r.slug} · since {formatDate(r.createdAt)}</p></div>) },
                { key: 's', header: 'Status', cell: (r) => (r.isActive ? <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-600/20">Active</Badge> : <Badge className="bg-red-50 text-red-700 ring-red-600/20">Suspended</Badge>) },
                { key: 'm', header: 'Members', cell: (r) => r.activeMembers, align: 'right' },
                { key: 't', header: 'Tickets (period)', cell: (r) => r.ticketsInRange, align: 'right' },
                { key: 'o', header: 'Open', cell: (r) => r.openTickets, align: 'right' },
                { key: 'a', header: 'AI tokens', cell: (r) => formatNumber(r.aiTokens), align: 'right' },
                { key: 'l', header: 'Last activity', cell: (r) => <span className="whitespace-nowrap text-slate-500">{r.lastActivityAt ? timeAgo(r.lastActivityAt) : '—'}</span> },
                {
                  key: 'x',
                  header: <span className="sr-only">Actions</span>,
                  align: 'right',
                  cell: (r) => (
                    <Button
                      size="sm"
                      variant={r.isActive ? 'ghost' : 'secondary'}
                      onClick={(e) => {
                        e.stopPropagation()
                        if (r.isActive) setConfirm(r)
                        else void setActive({ id: r.id, isActive: true }).unwrap().then(() => toast.success('Organization reactivated')).catch((err: unknown) => toast.error(err))
                      }}
                    >
                      {r.isActive ? 'Suspend' : 'Reactivate'}
                    </Button>
                  ),
                },
              ]}
            />
            <Pagination meta={q.data.pagination} onPage={(p) => setF({ page: String(p) }, false)} />
          </>
        )}
      </Card>
      <OrgDetail id={detail} onClose={() => setDetail(null)} />
      <ConfirmDialog
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={`Suspend ${confirm?.name ?? ''}?`}
        message="All members of this organization lose access immediately until it is reactivated. Data is kept."
        confirmLabel="Suspend"
        danger
        loading={activeState.isLoading}
        onConfirm={() =>
          void setActive({ id: confirm!.id, isActive: false })
            .unwrap()
            .then(() => (toast.success('Organization suspended'), setConfirm(null)))
            .catch((e: unknown) => toast.error(e))
        }
      />
    </>
  )
}
