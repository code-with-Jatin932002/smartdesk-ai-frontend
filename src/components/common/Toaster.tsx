import { AlertTriangle, CheckCircle2, Info, X, XCircle } from 'lucide-react'
import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../../hooks/useAppStore'
import { dismissToast, type Toast } from '../../store/toastSlice'

const ICON = {
  success: <CheckCircle2 className="size-5 text-emerald-500" aria-hidden />,
  error: <XCircle className="size-5 text-red-500" aria-hidden />,
  warning: <AlertTriangle className="size-5 text-amber-500" aria-hidden />,
  info: <Info className="size-5 text-sky-500" aria-hidden />,
}

function ToastItem({ t }: { t: Toast }) {
  const dispatch = useAppDispatch()
  useEffect(() => {
    const timer = setTimeout(() => dispatch(dismissToast(t.id)), t.kind === 'error' ? 7000 : 4500)
    return () => clearTimeout(timer)
  }, [dispatch, t])
  return (
    <div className="pointer-events-auto flex w-full max-w-sm gap-3 rounded-xl bg-white p-4 shadow-lg ring-1 ring-slate-200" role={t.kind === 'error' ? 'alert' : 'status'}>
      {ICON[t.kind]}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-slate-900">{t.title}</p>
        {t.message && <p className="mt-0.5 break-words text-sm text-slate-600">{t.message}</p>}
      </div>
      <button type="button" onClick={() => dispatch(dismissToast(t.id))} className="self-start rounded p-0.5 text-slate-400 hover:text-slate-600" aria-label="Dismiss">
        <X className="size-4" />
      </button>
    </div>
  )
}

export function Toaster() {
  const toasts = useAppSelector((s) => s.toasts)
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex flex-col items-center gap-2 p-4 sm:items-end">
      {toasts.map((t) => (
        <ToastItem key={t.id} t={t} />
      ))}
    </div>
  )
}
