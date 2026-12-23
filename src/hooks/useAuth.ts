import { useMemo } from 'react'
import type { Role } from '../api/types'
import { useAppSelector } from './useAppStore'

/** Current user + permission helpers. Frontend checks only shape the UI; the API enforces everything. */
export function useAuth() {
  const auth = useAppSelector((s) => s.auth)
  return useMemo(() => {
    const perms = new Set(auth.permissions)
    const role: Role | null = auth.membership?.role ?? null
    return {
      ...auth,
      role,
      isSuperAdmin: auth.user?.platformRole === 'SUPER_ADMIN',
      isAdmin: role === 'IT_ADMIN',
      isAgent: role === 'IT_SUPPORT_AGENT',
      isEmployee: role === 'EMPLOYEE',
      isStaff: role === 'IT_ADMIN' || role === 'IT_SUPPORT_AGENT',
      can: (...required: string[]) => required.every((p) => perms.has(p)),
      canAny: (...options: string[]) => options.some((p) => perms.has(p)),
      fullName: auth.user ? `${auth.user.firstName} ${auth.user.lastName}`.trim() : '',
    }
  }, [auth])
}
