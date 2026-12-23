export const cn = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(' ')

const dtf = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })
const df = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' })
const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' })

export const formatDateTime = (v?: string | null) => (v ? dtf.format(new Date(v)) : '—')
export const formatDate = (v?: string | null) => (v ? df.format(new Date(v)) : '—')

export function timeAgo(v?: string | null): string {
  if (!v) return '—'
  const diff = (new Date(v).getTime() - Date.now()) / 1000
  const abs = Math.abs(diff)
  if (abs < 60) return rtf.format(Math.round(diff), 'second')
  if (abs < 3600) return rtf.format(Math.round(diff / 60), 'minute')
  if (abs < 86400) return rtf.format(Math.round(diff / 3600), 'hour')
  if (abs < 86400 * 30) return rtf.format(Math.round(diff / 86400), 'day')
  return formatDate(v)
}

/** 135 -> "2h 15m", 2900 -> "2d 0h" */
export function formatMinutes(min?: number | null): string {
  if (min === null || min === undefined || Number.isNaN(min)) return '—'
  const m = Math.abs(Math.round(min))
  if (m < 60) return `${m}m`
  if (m < 60 * 24) return `${Math.floor(m / 60)}h ${m % 60}m`
  return `${Math.floor(m / 1440)}d ${Math.floor((m % 1440) / 60)}h`
}

export const formatPercent = (v?: number | null) => (v === null || v === undefined ? '—' : `${v}%`)
export const formatNumber = (v?: number | null) => (v === null || v === undefined ? '—' : new Intl.NumberFormat().format(v))

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`
  return `${(n / 1024 / 1024).toFixed(1)} MB`
}

export const initials = (first?: string, last?: string) => `${first?.[0] ?? ''}${last?.[0] ?? ''}`.toUpperCase() || '?'
export const personName = (p?: { firstName: string; lastName: string } | null) => (p ? `${p.firstName} ${p.lastName}`.trim() : '—')

/** ISO date (yyyy-mm-dd) N days ago, for date filters. */
export function isoDaysAgo(days: number): string {
  const d = new Date(Date.now() - days * 86_400_000)
  return d.toISOString().slice(0, 10)
}

export const humanize = (s?: string | null) => (s ? s.toLowerCase().replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase()) : '—')
