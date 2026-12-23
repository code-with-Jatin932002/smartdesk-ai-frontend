import { Plus, Save, Trash2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useOrgSettingsQuery, useUpdateOrgSettingsMutation } from '../../api/endpoints/organization'
import type { OrgSettings } from '../../api/types'
import { Button } from '../../components/common/Button'
import { Card, PageHeader } from '../../components/common/Card'
import { Alert, ErrorState, PageLoader } from '../../components/common/Feedback'
import { Field, Input, Select, Toggle } from '../../components/common/Form'
import { useToast } from '../../hooks/useToast'
import { cn } from '../../utils/format'

type Sla = OrgSettings['sla']
const PRIORITY_KEYS = ['critical', 'high', 'medium', 'low'] as const
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const UNITS = [
  { value: '1', label: 'minutes' },
  { value: '60', label: 'hours' },
  { value: '1440', label: 'days' },
]
const TARGETS = [
  { value: 'ASSIGNEE', label: 'Assignee' },
  { value: 'TEAM', label: 'Team' },
  { value: 'ADMINS', label: 'IT Admins' },
] as const

function zones(): string[] {
  const fn = (Intl as unknown as { supportedValuesOf?: (k: string) => string[] }).supportedValuesOf
  try {
    return fn ? fn('timeZone') : ['UTC']
  } catch {
    return ['UTC']
  }
}

/** Minutes edited as value + unit (keeps the largest unit that divides evenly). */
function Duration({ id, minutes, onChange, min }: { id: string; minutes: number; onChange: (m: number) => void; min?: number }) {
  const unit = minutes % 1440 === 0 ? 1440 : minutes % 60 === 0 ? 60 : 1
  return (
    <div className="flex gap-2">
      <Input id={id} type="number" min={1} value={minutes / unit} onChange={(e) => onChange(Math.max(min ?? 0, Math.round(Number(e.target.value) * unit)))} className="w-24" />
      <Select aria-label="Unit" value={String(unit)} options={UNITS} onChange={(e) => onChange(Math.round((minutes / unit) * Number(e.target.value)))} className="w-28" />
    </div>
  )
}

function validate(s: Sla): string[] {
  const errs: string[] = []
  for (const p of PRIORITY_KEYS) {
    const t = s[p]
    if (t.firstResponseMinutes < 5 || t.firstResponseMinutes > 10_080) errs.push(`${p}: first response must be between 5 minutes and 7 days`)
    if (t.resolutionMinutes < 15 || t.resolutionMinutes > 43_200) errs.push(`${p}: resolution must be between 15 minutes and 30 days`)
    if (t.resolutionMinutes < t.firstResponseMinutes) errs.push(`${p}: resolution time must not be shorter than first response`)
  }
  if (s.businessHours.end <= s.businessHours.start) errs.push('Business hours: end must be after start')
  if (!s.businessHours.workDays.length) errs.push('Business hours: choose at least one working day')
  s.escalation.levels.forEach((l, i) => {
    if (!l.notify.length) errs.push(`Escalation level ${i + 1}: choose who to notify`)
    if (i > 0 && l.afterMinutes <= s.escalation.levels[i - 1]!.afterMinutes) errs.push(`Escalation level ${i + 1} must come after level ${i}`)
  })
  return errs
}

export default function SlaSettingsPage() {
  const q = useOrgSettingsQuery()
  const [save, saveState] = useUpdateOrgSettingsMutation()
  const [sla, setSla] = useState<Sla | null>(null)
  const [holiday, setHoliday] = useState('')
  const toast = useToast()
  const tzs = useMemo(() => zones(), [])
  useEffect(() => {
    if (q.data) setSla(structuredClone(q.data.sla))
  }, [q.data])
  if (q.isLoading || (!sla && !q.error)) return <PageLoader />
  if (q.error || !sla) return <ErrorState error={q.error} onRetry={() => void q.refetch()} />

  const errors = validate(sla)
  const dirty = JSON.stringify(sla) !== JSON.stringify(q.data?.sla)
  const set = (patch: Partial<Sla>) => setSla({ ...sla, ...patch })
  const bh = sla.businessHours

  return (
    <>
      <PageHeader
        title="SLA & automation"
        description="Response and resolution targets, working hours, escalations and reminders."
        actions={
          <Button
            icon={<Save className="size-4" />}
            disabled={!dirty || errors.length > 0}
            loading={saveState.isLoading}
            onClick={async () => {
              try {
                await save({ sla }).unwrap()
                toast.success('SLA settings saved', 'New targets apply to tickets created from now on.')
              } catch (e) {
                toast.error(e, 'Could not save')
              }
            }}
          >
            Save changes
          </Button>
        }
      />
      {errors.length > 0 && (
        <div className="mb-6">
          <Alert kind="error" title="Please fix the following">
            <ul className="list-disc pl-5">
              {errors.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </Alert>
        </div>
      )}
      <div className="space-y-6">
        <Card title="Targets by priority" description="Measured from ticket creation. Time spent waiting for the requester (Pending) is excluded.">
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-4">Priority</th>
                  <th className="py-2 pr-4">First response</th>
                  <th className="py-2">Resolution</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PRIORITY_KEYS.map((p) => (
                  <tr key={p}>
                    <td className="py-3 pr-4 font-medium capitalize text-slate-900">{p}</td>
                    <td className="py-3 pr-4">
                      <Duration id={`${p}-fr`} minutes={sla[p].firstResponseMinutes} onChange={(m) => set({ [p]: { ...sla[p], firstResponseMinutes: m } } as Partial<Sla>)} />
                    </td>
                    <td className="py-3">
                      <Duration id={`${p}-res`} minutes={sla[p].resolutionMinutes} onChange={(m) => set({ [p]: { ...sla[p], resolutionMinutes: m } } as Partial<Sla>)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-4 max-w-xs">
            <Field label="Warn when this much time is used" htmlFor="warn" hint="Agents and the team are notified that the SLA is approaching (50–95%).">
              <div className="flex items-center gap-2">
                <Input id="warn" type="number" min={50} max={95} value={sla.warningThresholdPercent} onChange={(e) => set({ warningThresholdPercent: Math.min(95, Math.max(50, Number(e.target.value) || 50)) })} className="w-24" />
                <span className="text-sm text-slate-500">%</span>
              </div>
            </Field>
          </div>
        </Card>

        <Card title="Business hours">
          <Toggle checked={sla.businessHoursOnly} onChange={(v) => set({ businessHoursOnly: v })} label="Count SLA time during business hours only" description="When off, SLA clocks run 24/7." />
          <div className={cn('mt-5 grid gap-5 md:grid-cols-3', !sla.businessHoursOnly && 'pointer-events-none opacity-50')} aria-disabled={!sla.businessHoursOnly}>
            <Field label="Time zone" htmlFor="tz">
              <Select id="tz" value={bh.timezone} options={tzs.map((z) => ({ value: z, label: z }))} onChange={(e) => set({ businessHours: { ...bh, timezone: e.target.value } })} />
            </Field>
            <Field label="Start" htmlFor="start">
              <Input id="start" type="time" value={bh.start} onChange={(e) => set({ businessHours: { ...bh, start: e.target.value } })} />
            </Field>
            <Field label="End" htmlFor="end">
              <Input id="end" type="time" value={bh.end} onChange={(e) => set({ businessHours: { ...bh, end: e.target.value } })} />
            </Field>
            <fieldset className="md:col-span-3">
              <legend className="mb-1.5 text-sm font-medium text-slate-700">Working days</legend>
              <div className="flex flex-wrap gap-2">
                {DAYS.map((d, i) => {
                  const on = bh.workDays.includes(i)
                  return (
                    <button key={d} type="button" aria-pressed={on} onClick={() => set({ businessHours: { ...bh, workDays: on ? bh.workDays.filter((x) => x !== i) : [...bh.workDays, i].sort() } })} className={cn('h-9 w-12 rounded-lg text-sm font-medium ring-1', on ? 'bg-brand-600 text-white ring-brand-600' : 'bg-white text-slate-600 ring-slate-300 hover:bg-slate-50')}>
                      {d}
                    </button>
                  )
                })}
              </div>
            </fieldset>
            <div className="md:col-span-3">
              <p className="mb-1.5 text-sm font-medium text-slate-700">Holidays</p>
              <div className="flex gap-2">
                <Input type="date" value={holiday} onChange={(e) => setHoliday(e.target.value)} className="w-48" aria-label="Holiday date" />
                <Button variant="secondary" disabled={!holiday || bh.holidays.includes(holiday)} onClick={() => (set({ businessHours: { ...bh, holidays: [...bh.holidays, holiday].sort() } }), setHoliday(''))}>Add</Button>
              </div>
              {bh.holidays.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-2">
                  {bh.holidays.map((h) => (
                    <li key={h} className="flex items-center gap-1 rounded-lg bg-slate-50 py-1 pr-1 pl-2.5 text-xs ring-1 ring-slate-200">
                      {h}
                      <button type="button" aria-label={`Remove ${h}`} className="p-0.5 text-slate-400 hover:text-red-600" onClick={() => set({ businessHours: { ...bh, holidays: bh.holidays.filter((x) => x !== h) } })}>
                        <Trash2 className="size-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </Card>

        <Card title="Escalation rules" description="After a resolution SLA is breached, notify more people in steps. Escalation never changes the assignee, status or priority.">
          <Toggle checked={sla.escalation.enabled} onChange={(v) => set({ escalation: { ...sla.escalation, enabled: v } })} label="Enable escalations" />
          <div className={cn('mt-4 space-y-3', !sla.escalation.enabled && 'pointer-events-none opacity-50')}>
            {sla.escalation.levels.map((l, i) => (
              <div key={i} className="flex flex-wrap items-center gap-3 rounded-lg p-3 ring-1 ring-slate-200">
                <span className="text-sm font-semibold text-slate-700">Level {i + 1}</span>
                <span className="text-sm text-slate-500">after</span>
                <Duration id={`esc-${i}`} minutes={l.afterMinutes} onChange={(m) => set({ escalation: { ...sla.escalation, levels: sla.escalation.levels.map((x, j) => (j === i ? { ...x, afterMinutes: m } : x)) } })} />
                <span className="text-sm text-slate-500">notify</span>
                {TARGETS.map((t) => (
                  <label key={t.value} className="inline-flex items-center gap-1.5 text-sm">
                    <input
                      type="checkbox"
                      checked={l.notify.includes(t.value)}
                      onChange={(e) =>
                        set({ escalation: { ...sla.escalation, levels: sla.escalation.levels.map((x, j) => (j === i ? { ...x, notify: e.target.checked ? [...x.notify, t.value] : x.notify.filter((n) => n !== t.value) } : x)) } })
                      }
                    />
                    {t.label}
                  </label>
                ))}
                <button type="button" aria-label={`Remove level ${i + 1}`} className="ml-auto rounded p-1 text-slate-400 hover:text-red-600" onClick={() => set({ escalation: { ...sla.escalation, levels: sla.escalation.levels.filter((_, j) => j !== i) } })}>
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
            {sla.escalation.levels.length < 5 && (
              <Button variant="secondary" size="sm" icon={<Plus className="size-4" />} onClick={() => set({ escalation: { ...sla.escalation, levels: [...sla.escalation.levels, { afterMinutes: (sla.escalation.levels.at(-1)?.afterMinutes ?? 0) + 60, notify: ['ADMINS'] }] } })}>
                Add level
              </Button>
            )}
          </div>
        </Card>

        <Card title="Reminders">
          <div className="grid gap-6 md:grid-cols-2">
            <div>
              <Toggle checked={sla.reminders.pendingReplyHours !== null} onChange={(v) => set({ reminders: { ...sla.reminders, pendingReplyHours: v ? 24 : null } })} label="Remind requesters who haven't replied" description="While a ticket is Pending (waiting for the requester)." />
              {sla.reminders.pendingReplyHours !== null && (
                <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                  once, after <Input type="number" min={1} max={336} value={sla.reminders.pendingReplyHours} onChange={(e) => set({ reminders: { ...sla.reminders, pendingReplyHours: Math.min(336, Math.max(1, Number(e.target.value) || 1)) } })} className="w-20" aria-label="Hours" /> hours of waiting
                </div>
              )}
            </div>
            <div>
              <Toggle checked={sla.reminders.unassignedMinutes !== null} onChange={(v) => set({ reminders: { ...sla.reminders, unassignedMinutes: v ? 60 : null } })} label="Alert about unassigned tickets" description="Notifies the team (or admins) when nobody picked a ticket up." />
              {sla.reminders.unassignedMinutes !== null && (
                <div className="mt-3 flex items-center gap-2 text-sm text-slate-600">
                  after <Duration id="unassigned" minutes={sla.reminders.unassignedMinutes} min={5} onChange={(m) => set({ reminders: { ...sla.reminders, unassignedMinutes: Math.min(10_080, Math.max(5, m)) } })} />
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>
    </>
  )
}
