// Validated categorical palette (fixed order; CVD-separated, see dataviz validator). Slots are
// assigned by entity, never cycled. Several slots are < 3:1 on white, so every chart ships with
// a legend/direct labels and a table view.
export const SERIES = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2', '#ec4647'] as const
export const CHART = {
  primary: SERIES[0],
  secondary: SERIES[1],
  grid: '#e2e8f0',
  axis: '#64748b',
  surface: '#ffffff',
  // Status colors – reserved for state (met / at risk / breached), always paired with a label.
  good: '#15803d',
  warning: '#b45309',
  critical: '#b91c1c',
}
/** Priority is ordinal: one sequential blue ramp, light -> dark. */
export const PRIORITY_COLOR: Record<string, string> = { LOW: '#9dc8f7', MEDIUM: '#519ced', HIGH: '#2370cd', CRITICAL: '#0e3d7e' }
