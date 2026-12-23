import { BarChart3, Table2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Bar, BarChart, CartesianGrid, Cell, LabelList, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CHART } from '../../constants/charts'
import { Card } from '../common/Card'
import { EmptyState } from '../common/Feedback'

export interface SeriesDef {
  key: string
  label: string
  color: string
}

const axisProps = { stroke: CHART.axis, fontSize: 11, tickLine: false, axisLine: false } as const
const tooltipStyle = { borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12, boxShadow: '0 4px 12px rgba(15,23,42,.08)' }

const shortDate = (v: string) => {
  const d = new Date(`${v}T00:00:00`)
  return Number.isNaN(d.getTime()) ? v : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

/** Card with a chart/table toggle: every chart has an accessible table view. */
export function ChartCard({
  title,
  description,
  table,
  children,
  empty,
  actions,
}: {
  title: string
  description?: string
  table: { columns: string[]; rows: (string | number)[][] }
  children: ReactNode
  empty?: boolean
  actions?: ReactNode
}) {
  const [asTable, setAsTable] = useState(false)
  return (
    <Card
      title={title}
      description={description}
      actions={
        <>
          {actions}
          <button
            type="button"
            onClick={() => setAsTable((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-700"
            aria-pressed={asTable}
          >
            {asTable ? <BarChart3 className="size-3.5" /> : <Table2 className="size-3.5" />}
            {asTable ? 'Chart' : 'Table'}
          </button>
        </>
      }
    >
      {empty ? (
        <EmptyState title="No data for this period" description="Try a wider date range." />
      ) : asTable ? (
        <div className="max-h-72 overflow-auto">
          <table className="min-w-full text-sm">
            <thead className="sticky top-0 bg-white">
              <tr>
                {table.columns.map((c) => (
                  <th key={c} className="border-b border-slate-200 px-3 py-2 text-left text-xs font-semibold text-slate-500">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i} className="border-b border-slate-100">
                  {r.map((v, j) => (
                    <td key={j} className="px-3 py-1.5 tabular-nums text-slate-700">
                      {v}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        children
      )}
    </Card>
  )
}

/** Change over time: 2px lines, legend, crosshair tooltip, one y-axis. */
export function TrendChart<T extends { bucket: string }>({ data, series, height = 260 }: { data: T[]; series: SeriesDef[]; height?: number }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -12 }}>
          <CartesianGrid stroke={CHART.grid} vertical={false} />
          <XAxis dataKey="bucket" tickFormatter={shortDate} {...axisProps} minTickGap={24} />
          <YAxis allowDecimals={false} {...axisProps} width={44} />
          <Tooltip contentStyle={tooltipStyle} labelFormatter={(v) => shortDate(String(v))} cursor={{ stroke: CHART.axis, strokeDasharray: '3 3' }} />
          {series.length > 1 && <Legend iconType="plainline" wrapperStyle={{ fontSize: 12, color: '#334155' }} />}
          {series.map((s) => (
            <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={s.color} strokeWidth={2} dot={false} activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }} />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Magnitude by category: horizontal bars, rounded ends, direct value labels, hover tooltip. */
export function HBarChart({ data, color = CHART.primary, colors, valueLabel = 'Tickets', height }: { data: { label: string; value: number }[]; color?: string; colors?: string[]; valueLabel?: string; height?: number }) {
  const h = height ?? Math.max(120, data.length * 34 + 16)
  return (
    <div style={{ height: h }} className="w-full">
      <ResponsiveContainer>
        <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }} barCategoryGap={8}>
          <XAxis type="number" hide allowDecimals={false} />
          <YAxis type="category" dataKey="label" width={130} {...axisProps} tick={{ fill: '#334155', fontSize: 12 }} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f1f5f9' }} formatter={(v) => [v, valueLabel]} />
          <Bar dataKey="value" name={valueLabel} radius={[0, 4, 4, 0]} maxBarSize={22} fill={color}>
            {colors && data.map((_, i) => <Cell key={i} fill={colors[i % colors.length]} />)}
            <LabelList dataKey="value" position="right" fill="#334155" fontSize={12} />
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}

/** Grouped vertical bars (e.g. compliance by priority). */
export function GroupedBarChart<T extends Record<string, string | number | null>>({ data, xKey, series, height = 240, unit }: { data: T[]; xKey: string; series: SeriesDef[]; height?: number; unit?: string }) {
  return (
    <div style={{ height }} className="w-full">
      <ResponsiveContainer>
        <BarChart data={data} margin={{ top: 8, right: 8, bottom: 0, left: -12 }} barGap={2}>
          <CartesianGrid stroke={CHART.grid} vertical={false} />
          <XAxis dataKey={xKey} {...axisProps} />
          <YAxis {...axisProps} width={44} unit={unit} />
          <Tooltip contentStyle={tooltipStyle} cursor={{ fill: '#f1f5f9' }} formatter={(v) => (v === null ? '—' : `${String(v)}${unit ?? ''}`)} />
          {series.length > 1 && <Legend wrapperStyle={{ fontSize: 12, color: '#334155' }} />}
          {series.map((s) => (
            <Bar key={s.key} dataKey={s.key} name={s.label} fill={s.color} radius={[4, 4, 0, 0]} maxBarSize={28} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  )
}
