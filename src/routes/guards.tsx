import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { PageLoader } from '../components/common/Feedback'
import { useAuth } from '../hooks/useAuth'
import { ForbiddenPage } from '../pages/errors/ErrorPages'

/** Requires a signed-in user; otherwise redirects to /login and comes back afterwards. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const location = useLocation()
  if (status === 'initializing') return <PageLoader />
  if (status === 'anonymous') return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />
  return <>{children}</>
}

/** Only for signed-out users (login, register…). */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  if (status === 'initializing') return <PageLoader />
  if (status === 'authenticated') return <Navigate to="/" replace />
  return <>{children}</>
}

/**
 * UX guard only – the backend enforces every permission. `any` = at least one of the listed
 * permissions; `all` = every one of them. `org` = requires an organization context.
 */
export function RequirePermission({ all = [], any = [], org = true, children }: { all?: string[]; any?: string[]; org?: boolean; children: ReactNode }) {
  const { can, canAny, organization } = useAuth()
  if (org && !organization) return <Navigate to="/" replace />
  if ((all.length && !can(...all)) || (any.length && !canAny(...any))) return <ForbiddenPage />
  return <>{children}</>
}

/** "/" → the right home for the role. */
export function HomeRedirect() {
  const { organization, isSuperAdmin, isAdmin } = useAuth()
  if (!organization) return <Navigate to={isSuperAdmin ? '/platform' : '/profile'} replace />
  return <Navigate to={isAdmin ? '/admin' : '/dashboard'} replace />
}

/** Platform (Super Admin) area – UX guard; the API checks platform:* permissions itself. */
export function RequireSuperAdmin({ children }: { children: ReactNode }) {
  const { isSuperAdmin } = useAuth()
  if (!isSuperAdmin) return <ForbiddenPage />
  return <>{children}</>
}
