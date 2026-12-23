import { Sparkles, X } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../../hooks/useAuth'
import { cn } from '../../utils/format'
import { NAV } from './nav'

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { canAny, role, organization, isSuperAdmin } = useAuth()
  const sections = NAV.filter((s) => (s.org ? organization !== null : true) && (s.superAdmin ? isSuperAdmin : true))
    .map((s) => ({
      ...s,
      items: s.items.filter((i) => (!i.any || canAny(...i.any)) && (!i.roles || (role !== null && i.roles.includes(role)))),
    }))
    .filter((s) => s.items.length > 0)

  return (
    <>
      <div className={cn('fixed inset-0 z-30 bg-slate-900/40 lg:hidden', open ? 'block' : 'hidden')} onClick={onClose} aria-hidden />
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-slate-900 text-slate-300 transition-transform lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
        aria-label="Main navigation"
      >
        <div className="flex h-16 items-center justify-between px-5">
          <NavLink to="/" className="flex items-center gap-2 text-white" onClick={onClose}>
            <span className="flex size-8 items-center justify-center rounded-lg bg-brand-600">
              <Sparkles className="size-4" />
            </span>
            <span className="text-base font-semibold tracking-tight">SmartDesk AI</span>
          </NavLink>
          <button type="button" onClick={onClose} className="rounded p-1 text-slate-400 hover:text-white lg:hidden" aria-label="Close menu">
            <X className="size-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
          {sections.map((s) => (
            <div key={s.title}>
              <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-500">{s.title}</p>
              <ul className="mt-2 space-y-0.5">
                {s.items.map((i) => (
                  <li key={i.to}>
                    <NavLink
                      to={i.to}
                      end={i.end ?? true}
                      onClick={onClose}
                      className={({ isActive }) =>
                        cn('flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors', isActive ? 'bg-white/10 text-white' : 'hover:bg-white/5 hover:text-white')
                      }
                    >
                      <i.icon className="size-4 shrink-0" aria-hidden />
                      {i.label}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        {organization && (
          <div className="border-t border-white/10 px-5 py-4 text-xs">
            <p className="text-slate-500">Organization</p>
            <p className="truncate font-medium text-slate-200">{organization.name}</p>
          </div>
        )}
      </aside>
    </>
  )
}
