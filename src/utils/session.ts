import { configureAuthHandlers, refreshAccessToken, tokenStore } from '../api/axios'
import { baseApi } from '../api/baseApi'
import type { AuthSession, Profile } from '../api/types'
import type { AppDispatch } from '../store'
import { profileLoaded, sessionStarted, signedOut, tokenRefreshed } from '../store/authSlice'
import api from '../api/axios'

/** Stores a fresh session (login, register, invitation, org switch) and drops cached data of the previous one. */
export function startSession(dispatch: AppDispatch, s: AuthSession) {
  tokenStore.set(s.accessToken)
  dispatch(baseApi.util.resetApiState())
  dispatch(sessionStarted({ user: s.user, organization: s.organization, membership: s.membership, permissions: s.permissions }))
}

export function endSession(dispatch: AppDispatch) {
  tokenStore.set(null)
  dispatch(baseApi.util.resetApiState())
  dispatch(signedOut())
}

/** On page load: exchange the httpOnly refresh cookie for an access token, then load the profile. */
export async function bootstrapSession(dispatch: AppDispatch) {
  configureAuthHandlers({
    onExpired: () => endSession(dispatch),
    onRefreshed: () => dispatch(tokenRefreshed()),
  })
  const token = await refreshAccessToken()
  if (!token) {
    dispatch(signedOut())
    return
  }
  try {
    const res = await api.get<{ data: Profile }>('/users/me')
    const p = res.data.data
    dispatch(sessionStarted({ user: p.user, organization: p.organization, membership: p.membership, permissions: p.permissions }))
  } catch {
    endSession(dispatch)
  }
}

export async function reloadProfile(dispatch: AppDispatch) {
  const res = await api.get<{ data: Profile }>('/users/me')
  dispatch(profileLoaded(res.data.data))
}
