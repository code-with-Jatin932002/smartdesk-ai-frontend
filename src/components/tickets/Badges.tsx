import { AlertTriangle, CheckCircle2, Clock, PauseCircle } from 'lucide-react'
import type { SlaInfo, TicketPriority, TicketStatus } from '../../api/types'
import { PRIORITIES, PRIORITY_STYLE, STATUSES, STATUS_STYLE, labelOf } from '../../constants/tickets'
import { formatMinutes } from '../../utils/format'
import { Badge } from '../common/Feedback'

export const StatusBadge = ({ status }: { status: TicketStatus }) => <Badge className={STATUS_STYLE[status]}>{labelOf(STATUSES, status)}</Badge>
export const PriorityBadge = ({ priority }: { priority: TicketPriority }) => <Badge className={PRIORITY_STYLE[priority]}>{labelOf(PRIORITIES, priority)}</Badge>

/** SLA state with icon + text (never color alone) and a live countdown. */
export function SlaBadge({ sla, compact }: { sla: SlaInfo; compact?: boolean }) {
  switch (sla.state) {
    case 'breached':
      return (
        <Badge className="bg-red-50 text-red-700 ring-red-600/20" title="Resolution SLA breached">
          <AlertTriangle className="size-3" /> {compact ? 'Breached' : `SLA breached${sla.minutesUntilDue !== null ? ` · ${formatMinutes(sla.minutesUntilDue)} over` : ''}`}
        </Badge>
      )
    case 'at_risk':
      return (
        <Badge className="bg-amber-50 text-amber-800 ring-amber-600/20" title="SLA approaching">
          <Clock className="size-3" /> {formatMinutes(sla.minutesUntilDue)} left
        </Badge>
      )
    case 'on_track':
      return (
        <Badge className="bg-slate-50 text-slate-600 ring-slate-500/20" title="SLA on track">
          <Clock className="size-3" /> {formatMinutes(sla.minutesUntilDue)} left
        </Badge>
      )
    case 'paused':
      return (
        <Badge className="bg-slate-50 text-slate-600 ring-slate-500/20" title="SLA paused while waiting for the requester">
          <PauseCircle className="size-3" /> Paused
        </Badge>
      )
    case 'met':
      return (
        <Badge className="bg-emerald-50 text-emerald-700 ring-emerald-600/20" title="Resolved within SLA">
          <CheckCircle2 className="size-3" /> SLA met
        </Badge>
      )
    default:
      return <span className="text-xs text-slate-400">—</span>
  }
}
