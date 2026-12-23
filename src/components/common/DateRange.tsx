import { Calendar } from 'lucide-react'
import type { RangeQuery } from '../../api/types'
import { isoDaysAgo } from '../../utils/format'

export const PRESETS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
  { value: '180', label: 'Last 6 months' },
  { value: '365', label: 'Last 12 months' },
]

/** Turns a preset ("30") or custom from/to into the API's range query. */
export function rangeFromPreset(preset: string, from?: string, to?: string): RangeQuery {
  if (preset === 'custom' && from && to) return { from, to: new Date(new Date(to).getTime() + 86_400_000).toISOString().slice(0, 10) }
  const days = Number(preset) || 30
  return { from: isoDaysAgo(days) }
}

export function DateRangeFilter({ preset, from, to, onChange }: { preset: string; from?: string; to?: string; onChange: (v: { preset: string; from?: string; to?: string }) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="relative">
        <span className="sr-only">Date range</span>
        <Calendar className="pointer-events-none absolute top-2.5 left-2.5 size-4 text-slate-400" />
        <select
          value={preset}
          onChange={(e) => onChange({ preset: e.target.value, from, to })}
          className="h-9 rounded-lg border-0 bg-white pr-8 pl-8 text-sm text-slate-700 shadow-sm ring-1 ring-inset ring-slate-300 focus:ring-2 focus:ring-brand-500"
        >
          {PRESETS.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
          <option value="custom">Custom range</option>
        </select>
      </label>
      {preset === 'custom' && (
        <>
          <input type="date" aria-label="From" value={from ?? ''} max={to} onChange={(e) => onChange({ preset, from: e.target.value, to })} className="h-9 rounded-lg border-0 px-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300" />
          <span className="text-slate-400">–</span>
          <input type="date" aria-label="To" value={to ?? ''} min={from} onChange={(e) => onChange({ preset, from, to: e.target.value })} className="h-9 rounded-lg border-0 px-2 text-sm shadow-sm ring-1 ring-inset ring-slate-300" />
        </>
      )}
    </div>
  )
}
