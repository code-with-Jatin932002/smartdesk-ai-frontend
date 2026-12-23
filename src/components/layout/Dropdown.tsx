import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '../../utils/format'

/** Minimal accessible popover: closes on outside click and Escape. */
export function Dropdown({ trigger, children, align = 'right', width = 'w-56' }: { trigger: (p: { open: boolean; toggle: () => void }) => ReactNode; children: (close: () => void) => ReactNode; align?: 'left' | 'right'; width?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && setOpen(false)
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])
  return (
    <div className="relative" ref={ref}>
      {trigger({ open, toggle: () => setOpen((v) => !v) })}
      {open && (
        <div className={cn('absolute z-50 mt-2 overflow-hidden rounded-xl bg-white shadow-lg ring-1 ring-slate-200', width, align === 'right' ? 'right-0' : 'left-0')}>
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  )
}

export interface MenuAction {
  label: string
  icon?: React.ComponentType<{ className?: string }>
  onSelect: () => void
  danger?: boolean
}

/** Row action menu ("…") built on Dropdown. */
export function ActionMenu({ label, items, trigger }: { label: string; items: MenuAction[]; trigger: ReactNode }) {
  return (
    <Dropdown
      width="w-48"
      trigger={({ open, toggle }) => (
        <button type="button" aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={(e) => (e.stopPropagation(), toggle())} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800">
          {trigger}
        </button>
      )}
    >
      {(close) => (
        <ul role="menu" className="py-1 text-left">
          {items.map((it) => (
            <li key={it.label} role="none">
              <button
                type="button"
                role="menuitem"
                onClick={(e) => {
                  e.stopPropagation()
                  close()
                  it.onSelect()
                }}
                className={cn('flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-slate-50', it.danger ? 'text-red-600' : 'text-slate-700')}
              >
                {it.icon && <it.icon className="size-4" />}
                {it.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dropdown>
  )
}
