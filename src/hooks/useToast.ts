import { useMemo } from 'react'
import { toApiError } from '../api/axios'
import { pushToast } from '../store/toastSlice'
import { useAppDispatch } from './useAppStore'

/** Toast helpers. `error()` accepts RTK Query / axios errors and shows only a safe message. */
export function useToast() {
  const dispatch = useAppDispatch()
  return useMemo(
    () => ({
      success: (title: string, message?: string) => dispatch(pushToast({ kind: 'success', title, message })),
      info: (title: string, message?: string) => dispatch(pushToast({ kind: 'info', title, message })),
      warning: (title: string, message?: string) => dispatch(pushToast({ kind: 'warning', title, message })),
      error: (err: unknown, title = 'Something went wrong') => dispatch(pushToast({ kind: 'error', title, message: errorMessage(err) })),
    }),
    [dispatch],
  )
}

export function errorMessage(err: unknown): string {
  if (err && typeof err === 'object' && 'message' in err && 'status' in err) {
    const e = err as { message: string; details?: { path?: string; message: string }[] }
    if (e.details?.length) return e.details.map((d) => (d.path ? `${d.path}: ${d.message}` : d.message)).join(' · ')
    return e.message
  }
  return toApiError(err).message
}
