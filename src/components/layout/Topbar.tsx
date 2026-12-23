import { Bell, Building2, Check, ChevronDown, LogOut, Menu, UserCircle } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useLogoutMutation, useMyOrganizationsQuery, useSwitchOrganizationMutation } from '../../api/endpoints/auth'
import { useMarkAllReadMutation, useMarkReadMutation, useNotificationsQuery } from '../../api/endpoints/notifications'
import { ROLE_LABEL } from '../../constants/tickets'
import { useAppDispatch } from '../../hooks/useAppStore'
import { useAuth } from '../../hooks/useAuth'
import { useToast } from '../../hooks/useToast'
import { cn, initials, timeAgo } from '../../utils/format'
import { endSession, startSession } from '../../utils/session'
import { Dropdown } from './Dropdown'

function NotificationBell() {
  const { data } = useNotificationsQuery({ limit: 8 }, { pollingInterval: 120_000 })
  const [markRead] = useMarkReadMutation()
  const [markAll] = useMarkAllReadMutation()
  const navigate = useNavigate()
  const unread = data?.unread ?? 0
  return (
    <Dropdown
      width="w-80 sm:w-96"
      trigger={({ toggle }) => (
        <button type="button" onClick={toggle} className="relative rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700" aria-label={`Notifications (${unread} unread)`}>
          <Bell className="size-5" />
          {unread > 0 && <span className="absolute top-1 right-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-semibold text-white">{unread > 99 ? '99+' : unread}</span>}
        </button>
      )}
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-semibold text-slate-900">Notifications</p>
            {unread > 0 && (
              <button type="button" className="text-xs font-medium text-brand-600 hover:text-brand-700" onClick={() => void markAll()}>
                Mark all as read
              </button>
            )}
          </div>
          <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto">
            {data?.items.length ? (
              data.items.map((n) => (
                <li key={n.id}>
                  <button
                    type="button"
                    className={cn('flex w-full gap-3 px-4 py-3 text-left hover:bg-slate-50', !n.readAt && 'bg-brand-50/40')}
                    onClick={() => {
                      if (!n.readAt) void markRead(n.id)
                      close()
                      if (n.ticketId) navigate(`/tickets/${n.ticketId}`)
                    }}
                  >
                    <span className={cn('mt-1.5 size-2 shrink-0 rounded-full', n.readAt ? 'bg-transparent' : 'bg-brand-500')} aria-hidden />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-slate-800">{n.title}</span>
                      <span className="line-clamp-2 block text-xs text-slate-500">{n.body}</span>
                      <span className="mt-1 block text-[11px] text-slate-400">{timeAgo(n.createdAt)}</span>
                    </span>
                  </button>
                </li>
              ))
            ) : (
              <li className="px-4 py-8 text-center text-sm text-slate-500">You're all caught up.</li>
            )}
          </ul>
          <Link to="/notifications" onClick={close} className="block border-t border-slate-100 px-4 py-2.5 text-center text-sm font-medium text-brand-600 hover:bg-slate-50">
            View all
          </Link>
        </div>
      )}
    </Dropdown>
  )
}

function OrgSwitcher() {
  const { organization } = useAuth()
  const { data } = useMyOrganizationsQuery()
  const [switchOrg] = useSwitchOrganizationMutation()
  const dispatch = useAppDispatch()
  const toast = useToast()
  const navigate = useNavigate()
  if (!data || data.length < 2) return null
  return (
    <Dropdown
      align="left"
      width="w-64"
      trigger={({ toggle }) => (
        <button type="button" onClick={toggle} className="hidden items-center gap-2 rounded-lg px-2.5 py-1.5 text-sm text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50 sm:flex">
          <Building2 className="size-4 text-slate-400" />
          <span className="max-w-40 truncate">{organization?.name ?? 'Select organization'}</span>
          <ChevronDown className="size-3.5 text-slate-400" />
        </button>
      )}
    >
      {(close) => (
        <ul className="py-1">
          {data.map((o) => (
            <li key={o.organization.id}>
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 px-4 py-2 text-left text-sm hover:bg-slate-50"
                onClick={async () => {
                  close()
                  if (o.current) return
                  try {
                    const s = await switchOrg({ organizationId: o.organization.id }).unwrap()
                    startSession(dispatch, s)
                    navigate('/')
                    toast.success(`Switched to ${o.organization.name}`)
                  } catch (err) {
                    toast.error(err, 'Could not switch organization')
                  }
                }}
              >
                <span className="min-w-0">
                  <span className="block truncate font-medium text-slate-800">{o.organization.name}</span>
                  <span className="text-xs text-slate-500">{ROLE_LABEL[o.role]}</span>
                </span>
                {o.current && <Check className="size-4 text-brand-600" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dropdown>
  )
}

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { user, role, fullName, organization, isSuperAdmin } = useAuth()
  const [logout] = useLogoutMutation()
  const dispatch = useAppDispatch()
  const navigate = useNavigate()
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
      <button type="button" onClick={onMenu} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden" aria-label="Open menu">
        <Menu className="size-5" />
      </button>
      <OrgSwitcher />
      <div className="flex-1" />
      {organization && <NotificationBell />}
      <Dropdown
        trigger={({ toggle }) => (
          <button type="button" onClick={toggle} className="flex items-center gap-2 rounded-lg p-1 pr-2 hover:bg-slate-100" aria-label="Account menu">
            <span className="flex size-8 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">{initials(user?.firstName, user?.lastName)}</span>
            <span className="hidden text-left sm:block">
              <span className="block text-sm font-medium leading-tight text-slate-800">{fullName}</span>
              <span className="block text-xs leading-tight text-slate-500">{role ? ROLE_LABEL[role] : isSuperAdmin ? 'Super Admin' : ''}</span>
            </span>
          </button>
        )}
      >
        {(close) => (
          <div className="py-1 text-sm">
            <div className="border-b border-slate-100 px-4 py-2.5">
              <p className="truncate font-medium text-slate-800">{fullName}</p>
              <p className="truncate text-xs text-slate-500">{user?.email}</p>
            </div>
            <Link to="/profile" onClick={close} className="flex items-center gap-2 px-4 py-2 text-slate-700 hover:bg-slate-50">
              <UserCircle className="size-4 text-slate-400" /> Profile & settings
            </Link>
            <button
              type="button"
              className="flex w-full items-center gap-2 px-4 py-2 text-left text-slate-700 hover:bg-slate-50"
              onClick={async () => {
                close()
                await logout().unwrap().catch(() => undefined)
                endSession(dispatch)
                navigate('/login')
              }}
            >
              <LogOut className="size-4 text-slate-400" /> Sign out
            </button>
          </div>
        )}
      </Dropdown>
    </header>
  )
}
