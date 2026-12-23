import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'

/** Filters/pagination stored in the URL so lists are shareable and survive reloads. */
export function useUrlState<T extends Record<string, string | undefined>>(defaults: T) {
  const [params, setParams] = useSearchParams()
  const state = useMemo(() => {
    const out: Record<string, string | undefined> = { ...defaults }
    for (const k of Object.keys(defaults)) {
      const v = params.get(k)
      if (v !== null) out[k] = v
    }
    return out as T
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params])
  const update = useCallback(
    (patch: Partial<T>, resetPage = true) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          for (const [k, v] of Object.entries(patch)) {
            if (v === undefined || v === '' || v === defaults[k]) next.delete(k)
            else next.set(k, String(v))
          }
          if (resetPage && !('page' in patch)) next.delete('page')
          return next
        },
        { replace: true },
      )
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [setParams],
  )
  return [state, update] as const
}
