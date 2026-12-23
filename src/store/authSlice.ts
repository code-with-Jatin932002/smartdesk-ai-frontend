import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Membership, Organization, User } from '../api/types'

export type AuthStatus = 'initializing' | 'authenticated' | 'anonymous'

export interface AuthState {
  status: AuthStatus
  user: User | null
  organization: Organization | null
  membership: Membership | null
  permissions: string[]
  /** bumps on every new access token so realtime connections can re-authenticate */
  tokenVersion: number
}

const initialState: AuthState = { status: 'initializing', user: null, organization: null, membership: null, permissions: [], tokenVersion: 0 }

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    sessionStarted(state, action: PayloadAction<{ user: User; organization: Organization | null; membership: Membership | null; permissions: string[] }>) {
      state.status = 'authenticated'
      state.user = action.payload.user
      state.organization = action.payload.organization
      state.membership = action.payload.membership
      state.permissions = action.payload.permissions
      state.tokenVersion += 1
    },
    profileLoaded(state, action: PayloadAction<{ user: User; organization: Organization | null; membership: Membership | null; permissions: string[] }>) {
      state.user = { ...state.user, ...action.payload.user }
      state.organization = action.payload.organization
      state.membership = action.payload.membership
      state.permissions = action.payload.permissions
    },
    tokenRefreshed(state) {
      state.tokenVersion += 1
    },
    signedOut() {
      return { ...initialState, status: 'anonymous' as const }
    },
  },
})

export const { sessionStarted, profileLoaded, tokenRefreshed, signedOut } = authSlice.actions
export default authSlice.reducer
