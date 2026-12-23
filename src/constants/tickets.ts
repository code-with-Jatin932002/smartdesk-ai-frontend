import type { TicketCategory, TicketPriority, TicketStatus } from '../api/types'

export const CATEGORIES: { value: TicketCategory; label: string }[] = [
  { value: 'HARDWARE', label: 'Hardware' },
  { value: 'SOFTWARE', label: 'Software' },
  { value: 'NETWORK', label: 'Network' },
  { value: 'EMAIL', label: 'Email' },
  { value: 'SECURITY', label: 'Security' },
  { value: 'ACCESS_MANAGEMENT', label: 'Access management' },
  { value: 'OTHER', label: 'Other' },
]
export const PRIORITIES: { value: TicketPriority; label: string }[] = [
  { value: 'LOW', label: 'Low' },
  { value: 'MEDIUM', label: 'Medium' },
  { value: 'HIGH', label: 'High' },
  { value: 'CRITICAL', label: 'Critical' },
]
export const STATUSES: { value: TicketStatus; label: string }[] = [
  { value: 'OPEN', label: 'Open' },
  { value: 'IN_PROGRESS', label: 'In progress' },
  { value: 'PENDING', label: 'Waiting on requester' },
  { value: 'REOPENED', label: 'Reopened' },
  { value: 'RESOLVED', label: 'Resolved' },
  { value: 'CLOSED', label: 'Closed' },
]
export const labelOf = (list: { value: string; label: string }[], v?: string | null) => list.find((x) => x.value === v)?.label ?? v ?? '—'

export const STATUS_STYLE: Record<TicketStatus, string> = {
  OPEN: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  IN_PROGRESS: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  PENDING: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  REOPENED: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  RESOLVED: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  CLOSED: 'bg-slate-100 text-slate-600 ring-slate-500/20',
}
export const PRIORITY_STYLE: Record<TicketPriority, string> = {
  LOW: 'bg-slate-100 text-slate-600 ring-slate-500/20',
  MEDIUM: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  HIGH: 'bg-orange-50 text-orange-700 ring-orange-600/20',
  CRITICAL: 'bg-red-50 text-red-700 ring-red-600/20',
}
export const ROLE_LABEL: Record<string, string> = { IT_ADMIN: 'IT Admin', IT_SUPPORT_AGENT: 'Support agent', EMPLOYEE: 'Employee', SUPER_ADMIN: 'Super Admin' }

export const NOTIFICATION_TYPES: { value: string; label: string; mutable: boolean }[] = [
  { value: 'TICKET_CREATED', label: 'Ticket created', mutable: true },
  { value: 'TICKET_ASSIGNED', label: 'Ticket assigned', mutable: true },
  { value: 'TICKET_STATUS_CHANGED', label: 'Status updates', mutable: true },
  { value: 'TICKET_COMMENTED', label: 'New comments', mutable: true },
  { value: 'TICKET_RESOLVED', label: 'Ticket resolved', mutable: true },
  { value: 'TICKET_REOPENED', label: 'Ticket reopened', mutable: true },
  { value: 'SLA_APPROACHING', label: 'SLA approaching', mutable: true },
  { value: 'REMINDER', label: 'Reminders', mutable: true },
  { value: 'SLA_BREACHED', label: 'SLA breached', mutable: false },
  { value: 'TICKET_ESCALATED', label: 'Escalations', mutable: false },
]
