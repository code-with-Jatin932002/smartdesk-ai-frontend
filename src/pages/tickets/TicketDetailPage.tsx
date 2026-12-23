import { ArrowLeft, CheckCircle2, Hand, RotateCcw, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useMembersQuery, useTeamsQuery } from '../../api/endpoints/organization'
import {
  useAcceptTicketMutation,
  useAssignmentSuggestionsQuery,
  useAssignTicketMutation,
  useChangeStatusMutation,
  useReopenTicketMutation,
  useResolveTicketMutation,
  useTicketQuery,
  useUpdateTicketMutation,
} from '../../api/endpoints/tickets'
import type { Ticket, TicketCategory, TicketPriority } from '../../api/types'
import { Button } from '../../components/common/Button'
import { Card } from '../../components/common/Card'
import { Alert, ErrorState, PageLoader } from '../../components/common/Feedback'
import { Field, Select, Textarea } from '../../components/common/Form'
import { Modal } from '../../components/common/Modal'
import { ActivityTimeline } from '../../components/tickets/ActivityTimeline'
import { AiPanel } from '../../components/tickets/AiPanel'
import { PriorityBadge, SlaBadge, StatusBadge } from '../../components/tickets/Badges'
import { CommentThread } from '../../components/tickets/CommentThread'
import { CATEGORIES, PRIORITIES, labelOf } from '../../constants/tickets'
import { useAuth } from '../../hooks/useAuth'
import { useTicketLive } from '../../hooks/useRealtime'
import { useToast } from '../../hooks/useToast'
import { formatDateTime, formatMinutes, personName } from '../../utils/format'

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-3 py-2 text-sm">
      <dt className="text-slate-500">{label}</dt>
      <dd className="text-right text-slate-800">{children}</dd>
    </div>
  )
}

function AssignModal({ ticket, open, onClose }: { ticket: Ticket; open: boolean; onClose: () => void }) {
  const [assign, { isLoading }] = useAssignTicketMutation()
  const teams = useTeamsQuery({ limit: 100 }, { skip: !open })
  const staff = useMembersQuery({ limit: 100, status: 'ACTIVE' }, { skip: !open })
  const suggestions = useAssignmentSuggestionsQuery(ticket.id, { skip: !open })
  const [teamId, setTeamId] = useState(ticket.team?.id ?? '')
  const [assignee, setAssignee] = useState(ticket.assignee?.membershipId ?? '')
  const toast = useToast()
  const agents = (staff.data?.items ?? []).filter((m) => m.role !== 'EMPLOYEE')
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Assign ${ticket.ticketNumber}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            loading={isLoading}
            onClick={async () => {
              try {
                await assign({ id: ticket.id, teamId: teamId || null, assigneeMembershipId: assignee || null }).unwrap()
                toast.success('Assignment updated')
                onClose()
              } catch (err) {
                toast.error(err, 'Could not assign')
              }
            }}
          >
            Save
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Team" htmlFor="team">
          <Select id="team" value={teamId} onChange={(e) => setTeamId(e.target.value)} placeholder="No team" options={(teams.data?.items ?? []).map((t) => ({ value: t.id, label: t.name }))} />
        </Field>
        <Field label="Assignee" htmlFor="assignee">
          <Select id="assignee" value={assignee} onChange={(e) => setAssignee(e.target.value)} placeholder="Unassigned" options={agents.map((m) => ({ value: m.id, label: `${m.user.firstName} ${m.user.lastName}` }))} />
        </Field>
        {suggestions.data?.suggestions.length ? (
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Suggested (lowest workload first)</p>
            <ul className="space-y-1.5">
              {suggestions.data.suggestions.map((s) => (
                <li key={s.membershipId}>
                  <button type="button" onClick={() => setAssignee(s.membershipId)} className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm ring-1 ${assignee === s.membershipId ? 'bg-brand-50 ring-brand-300' : 'ring-slate-200 hover:bg-slate-50'}`}>
                    <span className="font-medium text-slate-800">{s.name}</span>
                    <span className="text-xs text-slate-500">
                      {s.activeTickets} active · {s.resolvedInCategory90d} solved in category
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </Modal>
  )
}

export default function TicketDetailPage() {
  const { ticketId = '' } = useParams()
  const navigate = useNavigate()
  const { data: t, isLoading, error, refetch } = useTicketQuery(ticketId)
  const auth = useAuth()
  const toast = useToast()
  const [accept, acceptState] = useAcceptTicketMutation()
  const [changeStatus, statusState] = useChangeStatusMutation()
  const [resolve, resolveState] = useResolveTicketMutation()
  const [reopen, reopenState] = useReopenTicketMutation()
  const [update] = useUpdateTicketMutation()
  const [modal, setModal] = useState<null | 'assign' | 'resolve' | 'reopen'>(null)
  const [text, setText] = useState('')
  useTicketLive(ticketId)

  if (isLoading) return <PageLoader />
  if (error || !t) return <ErrorState error={error} onRetry={() => void refetch()} title="Ticket not available" />

  const me = auth.membership?.id
  const isRequester = t.requester?.membershipId === me
  const canUpdate = auth.can('tickets:update:all') || (auth.can('tickets:update:assigned') && t.assignee?.membershipId === me)
  const canResolve = auth.can('tickets:resolve') && canUpdate
  const canAssign = auth.can('tickets:assign')
  const canAccept = auth.can('tickets:accept') && !t.assignee && !['RESOLVED', 'CLOSED'].includes(t.status)
  const isStaff = auth.can('tickets:comment')
  const canReply = isStaff || (isRequester && auth.can('tickets:reply:own'))
  const open = !['RESOLVED', 'CLOSED'].includes(t.status)
  const canReopen = t.status === 'RESOLVED' && (isRequester || canUpdate)

  const run = async (p: Promise<unknown>, ok: string) => {
    try {
      await p
      toast.success(ok)
      setModal(null)
      setText('')
    } catch (err) {
      toast.error(err)
    }
  }

  return (
    <div>
      <button type="button" onClick={() => navigate(-1)} className="mb-4 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700">
        <ArrowLeft className="size-4" /> Back
      </button>
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="font-mono text-xs text-slate-500">{t.ticketNumber}</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight text-slate-900 sm:text-2xl">{t.subject}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <StatusBadge status={t.status} />
            <PriorityBadge priority={t.priority} />
            {isStaff && <SlaBadge sla={t.sla} />}
            {t.sla.escalationLevel > 0 && isStaff && <span className="text-xs font-medium text-red-700">Escalation level {t.sla.escalationLevel}</span>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {canAccept && (
            <Button icon={<Hand className="size-4" />} loading={acceptState.isLoading} onClick={() => void run(accept(t.id).unwrap(), 'Ticket accepted – it is now assigned to you')}>
              Accept
            </Button>
          )}
          {canAssign && open && (
            <Button variant="secondary" icon={<UserPlus className="size-4" />} onClick={() => setModal('assign')}>
              Assign
            </Button>
          )}
          {canUpdate && open && t.assignee && t.status !== 'IN_PROGRESS' && (
            <Button variant="secondary" loading={statusState.isLoading} onClick={() => void run(changeStatus({ id: t.id, status: 'IN_PROGRESS' }).unwrap(), 'Marked in progress')}>
              Start work
            </Button>
          )}
          {canUpdate && open && t.status !== 'PENDING' && (
            <Button variant="secondary" loading={statusState.isLoading} onClick={() => void run(changeStatus({ id: t.id, status: 'PENDING' }).unwrap(), 'Waiting for requester – SLA paused')}>
              Wait for requester
            </Button>
          )}
          {canResolve && open && (
            <Button icon={<CheckCircle2 className="size-4" />} onClick={() => setModal('resolve')}>
              Resolve
            </Button>
          )}
          {canReopen && (
            <Button variant="secondary" icon={<RotateCcw className="size-4" />} onClick={() => setModal('reopen')}>
              Not fixed? Reopen
            </Button>
          )}
          {isRequester && t.status === 'RESOLVED' && (
            <Button variant="subtle" loading={statusState.isLoading} onClick={() => void run(changeStatus({ id: t.id, status: 'CLOSED' }).unwrap(), 'Thanks! Ticket closed')}>
              Confirm & close
            </Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <Card title="Description">
            <p className="whitespace-pre-wrap break-words text-sm text-slate-700">{t.description}</p>
          </Card>
          {t.resolution && (
            <Alert kind="success" title={`Resolution${t.resolvedBy ? ` by ${personName(t.resolvedBy)}` : ''}`}>
              <p className="whitespace-pre-wrap">{t.resolution}</p>
            </Alert>
          )}
          <CommentThread ticket={t} canReply={canReply} canInternal={auth.can('tickets:internal_note')} />
          {isStaff && <AiPanel ticket={t} />}
        </div>
        <div className="space-y-6">
          <Card title="Details">
            <dl className="divide-y divide-slate-100">
              <Row label="Requester">{personName(t.requester)}</Row>
              <Row label="Assignee">{t.assignee ? personName(t.assignee) : <span className="text-slate-400">Unassigned</span>}</Row>
              <Row label="Team">{t.team?.name ?? <span className="text-slate-400">—</span>}</Row>
              <Row label="Category">
                {canUpdate && open ? (
                  <Select aria-label="Category" className="h-8 text-xs" value={t.category} options={CATEGORIES} onChange={(e) => void run(update({ id: t.id, category: e.target.value as TicketCategory }).unwrap(), 'Category updated')} />
                ) : (
                  labelOf(CATEGORIES, t.category)
                )}
              </Row>
              <Row label="Priority">
                {canUpdate && open ? (
                  <Select aria-label="Priority" className="h-8 text-xs" value={t.priority} options={PRIORITIES} onChange={(e) => void run(update({ id: t.id, priority: e.target.value as TicketPriority }).unwrap(), 'Priority updated')} />
                ) : (
                  labelOf(PRIORITIES, t.priority)
                )}
              </Row>
              <Row label="Created">{formatDateTime(t.createdAt)}</Row>
              {t.resolvedAt && <Row label="Resolved">{formatDateTime(t.resolvedAt)}</Row>}
              {t.reopenCount > 0 && <Row label="Reopened">{t.reopenCount}×</Row>}
            </dl>
          </Card>
          {isStaff && (
            <Card title="SLA">
              <dl className="divide-y divide-slate-100">
                <Row label="First response due">{formatDateTime(t.sla.firstResponseDueAt)}</Row>
                <Row label="First response">{t.sla.firstResponseAt ? formatDateTime(t.sla.firstResponseAt) : t.sla.firstResponseBreached ? <span className="text-red-700">Missed</span> : 'Pending'}</Row>
                <Row label="Resolution due">{formatDateTime(t.sla.resolutionDueAt)}</Row>
                <Row label="Time left">{t.sla.paused ? 'Paused' : t.sla.minutesUntilDue === null ? '—' : t.sla.minutesUntilDue < 0 ? <span className="text-red-700">{formatMinutes(t.sla.minutesUntilDue)} overdue</span> : formatMinutes(t.sla.minutesUntilDue)}</Row>
              </dl>
              {t.sla.percentElapsed !== null && open && (
                <div className="mt-3">
                  <div className="h-2 overflow-hidden rounded-full bg-slate-100" role="progressbar" aria-valuenow={Math.min(100, t.sla.percentElapsed)} aria-valuemin={0} aria-valuemax={100} aria-label="SLA time used">
                    <div className={`h-full rounded-full ${t.sla.state === 'breached' ? 'bg-red-600' : t.sla.state === 'at_risk' ? 'bg-amber-500' : 'bg-brand-500'}`} style={{ width: `${Math.min(100, t.sla.percentElapsed)}%` }} />
                  </div>
                  <p className="mt-1 text-xs text-slate-500">{Math.min(999, t.sla.percentElapsed)}% of resolution time used</p>
                </div>
              )}
            </Card>
          )}
          <ActivityTimeline ticketId={t.id} />
        </div>
      </div>

      {canAssign && <AssignModal ticket={t} open={modal === 'assign'} onClose={() => setModal(null)} />}
      <Modal
        open={modal === 'resolve' || modal === 'reopen'}
        onClose={() => setModal(null)}
        title={modal === 'resolve' ? 'Resolve ticket' : 'Reopen ticket'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)}>
              Cancel
            </Button>
            <Button
              loading={resolveState.isLoading || reopenState.isLoading}
              disabled={text.trim().length < (modal === 'resolve' ? 10 : 5)}
              onClick={() =>
                modal === 'resolve'
                  ? void run(resolve({ id: t.id, resolution: text.trim() }).unwrap(), 'Ticket resolved – the requester was notified')
                  : void run(reopen({ id: t.id, reason: text.trim() }).unwrap(), 'Ticket reopened')
              }
            >
              {modal === 'resolve' ? 'Resolve' : 'Reopen'}
            </Button>
          </>
        }
      >
        <Field label={modal === 'resolve' ? 'Resolution' : 'Why is the issue not resolved?'} htmlFor="text" hint={modal === 'resolve' ? 'Describe what fixed the issue (at least 10 characters). The requester will see this.' : 'At least 5 characters.'}>
          <Textarea id="text" rows={5} value={text} onChange={(e) => setText(e.target.value)} />
        </Field>
      </Modal>
    </div>
  )
}
