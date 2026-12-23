import { useActivitiesQuery } from '../../api/endpoints/tickets'
import type { Activity } from '../../api/types'
import { CATEGORIES, PRIORITIES, STATUSES, labelOf } from '../../constants/tickets'
import { formatDateTime, humanize, personName, timeAgo } from '../../utils/format'
import { Card } from '../common/Card'
import { ErrorState, SkeletonRows } from '../common/Feedback'

function describe(a: Activity): string {
  const who = a.actor ? personName(a.actor) : 'SmartDesk'
  switch (a.type) {
    case 'CREATED':
      return `${who} created the ticket`
    case 'STATUS_CHANGED':
      return `${who} changed status from ${labelOf(STATUSES, a.fromValue)} to ${labelOf(STATUSES, a.toValue)}`
    case 'PRIORITY_CHANGED':
      return `${who} changed priority from ${labelOf(PRIORITIES, a.fromValue)} to ${labelOf(PRIORITIES, a.toValue)}`
    case 'CATEGORY_CHANGED':
      return `${who} changed category from ${labelOf(CATEGORIES, a.fromValue)} to ${labelOf(CATEGORIES, a.toValue)}`
    case 'ASSIGNED':
      return `${who} assigned the ticket`
    case 'ACCEPTED':
      return `${who} accepted the ticket`
    case 'UNASSIGNED':
      return `${who} removed the assignee`
    case 'TEAM_CHANGED':
      return `${who} changed the team`
    case 'COMMENT_ADDED':
      return `${who} replied`
    case 'INTERNAL_NOTE_ADDED':
      return `${who} added an internal note`
    case 'ATTACHMENT_ADDED':
      return `${who} attached a file`
    case 'ATTACHMENT_REMOVED':
      return `${who} removed a file`
    case 'RESOLVED':
      return `${who} resolved the ticket`
    case 'REOPENED':
      return `${who} reopened the ticket`
    case 'CLOSED':
      return a.actor ? `${who} closed the ticket` : 'Ticket closed automatically'
    case 'DUE_DATE_CHANGED':
      return `${who} changed the due date`
    case 'SLA_WARNING':
      return 'SLA approaching'
    case 'SLA_BREACHED':
      return `SLA breached (${humanize(a.toValue)})`
    case 'ESCALATED':
      return `Escalated (${a.toValue ?? ''})`
    default:
      return `${who}: ${humanize(a.type)}`
  }
}

export function ActivityTimeline({ ticketId }: { ticketId: string }) {
  const { data, isLoading, error, refetch } = useActivitiesQuery({ id: ticketId, limit: 100 })
  return (
    <Card title="History" padded={false}>
      {isLoading ? (
        <SkeletonRows rows={3} />
      ) : error ? (
        <ErrorState error={error} onRetry={() => void refetch()} />
      ) : (
        <ol className="max-h-96 space-y-0 overflow-y-auto px-5 py-3">
          {[...(data?.items ?? [])].reverse().map((a) => (
            <li key={a.id} className="relative flex gap-3 pb-3 last:pb-0">
              <span className={`mt-1.5 size-2 shrink-0 rounded-full ${a.type.startsWith('SLA') || a.type === 'ESCALATED' ? 'bg-red-500' : 'bg-slate-300'}`} aria-hidden />
              <div className="min-w-0 text-sm">
                <p className="text-slate-700">{describe(a)}</p>
                <time className="text-xs text-slate-400" dateTime={a.createdAt} title={formatDateTime(a.createdAt)}>
                  {timeAgo(a.createdAt)}
                </time>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  )
}
