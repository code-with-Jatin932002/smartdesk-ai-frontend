import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Pagination as PaginationMeta } from '../../api/types'
import { cn } from '../../utils/format'
import { Button } from './Button'

export interface Column<T> {
  key: string
  header: ReactNode
  cell: (row: T) => ReactNode
  className?: string
  headerClassName?: string
  align?: 'left' | 'right'
}

export function DataTable<T>({ columns, rows, rowKey, onRowClick, caption }: { columns: Column<T>[]; rows: T[]; rowKey: (r: T) => string; onRowClick?: (r: T) => void; caption?: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead className="bg-slate-50">
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cn('whitespace-nowrap px-4 py-2.5  text-xs font-semibold uppercase tracking-wide text-slate-500', c.align === 'right' ? 'text-right' : 'text-left', c.headerClassName)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 bg-white">
          {rows.map((r) => (
            <tr
              key={rowKey(r)}
              onClick={onRowClick ? () => onRowClick(r) : undefined}
              onKeyDown={onRowClick ? (e) => e.key === 'Enter' && onRowClick(r) : undefined}
              tabIndex={onRowClick ? 0 : undefined}
              className={cn(onRowClick && 'cursor-pointer hover:bg-slate-50 focus:bg-slate-50 focus:outline-none')}
            >
              {columns.map((c) => (
                <td key={c.key} className={cn('px-4 py-3 align-middle text-slate-700', c.align === 'right' && 'text-right tabular-nums', c.className)}>
                  {c.cell(r)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Pagination({ meta, onPage }: { meta?: PaginationMeta; onPage: (page: number) => void }) {
  if (!meta || meta.total === 0) return null
  const start = (meta.page - 1) * meta.limit + 1
  const end = Math.min(meta.total, meta.page * meta.limit)
  return (
    <nav className="flex items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-sm text-slate-500" aria-label="Pagination">
      <p>
        <span className="font-medium text-slate-700">{start}</span>–<span className="font-medium text-slate-700">{end}</span> of{' '}
        <span className="font-medium text-slate-700">{meta.total}</span>
      </p>
      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" disabled={!meta.hasPrevPage} onClick={() => onPage(meta.page - 1)} icon={<ChevronLeft className="size-4" />}>
          Previous
        </Button>
        <span className="hidden sm:inline">
          Page {meta.page} of {meta.totalPages}
        </span>
        <Button variant="secondary" size="sm" disabled={!meta.hasNextPage} onClick={() => onPage(meta.page + 1)}>
          Next <ChevronRight className="size-4" />
        </Button>
      </div>
    </nav>
  )
}
