import { useMemo } from 'react'
import { rangeFromPreset } from '../components/common/DateRange'
import { useUrlState } from './useUrlState'

/** Date range filter kept in the URL (?range=30 or ?range=custom&from=…&to=…). */
export function useRange(defaultPreset = '30') {
  const [s, set] = useUrlState({ range: defaultPreset, from: '', to: '' })
  const query = useMemo(() => rangeFromPreset(s.range, s.from || undefined, s.to || undefined), [s.range, s.from, s.to])
  return {
    query,
    filter: { preset: s.range, from: s.from || undefined, to: s.to || undefined },
    onChange: (v: { preset: string; from?: string; to?: string }) => set({ range: v.preset, from: v.from ?? '', to: v.to ?? '' }),
  }
}
