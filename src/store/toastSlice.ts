import { createSlice, nanoid, type PayloadAction } from '@reduxjs/toolkit'

export type ToastKind = 'success' | 'error' | 'info' | 'warning'
export interface Toast {
  id: string
  kind: ToastKind
  title: string
  message?: string
}

const toastSlice = createSlice({
  name: 'toasts',
  initialState: [] as Toast[],
  reducers: {
    pushToast: {
      reducer(state, action: PayloadAction<Toast>) {
        state.push(action.payload)
        if (state.length > 5) state.shift()
      },
      prepare(t: Omit<Toast, 'id'>) {
        return { payload: { ...t, id: nanoid() } }
      },
    },
    dismissToast(state, action: PayloadAction<string>) {
      return state.filter((t) => t.id !== action.payload)
    },
  },
})

export const { pushToast, dismissToast } = toastSlice.actions
export default toastSlice.reducer
