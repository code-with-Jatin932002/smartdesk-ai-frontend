import axios, { AxiosError, type AxiosRequestConfig, type InternalAxiosRequestConfig } from 'axios'

/**
 * HTTP client.
 * - The access token lives only in memory (never localStorage) and is attached as a Bearer token.
 * - The refresh token is an httpOnly cookie scoped to /api/v1/auth, so JavaScript can never read it.
 * - On 401 the client refreshes once (single-flight for concurrent requests) and retries.
 */
const RAW_BASE = (import.meta.env.VITE_API_URL ?? 'http://localhost:5050/api').replace(/\/$/, '')
export const API_BASE = `${RAW_BASE}/v1`
export const API_ORIGIN = new URL(RAW_BASE, window.location.href).origin
export const HEALTH_URL = `${RAW_BASE}/health/ready`

let accessToken: string | null = null
let onSessionExpired: (() => void) | null = null
let onTokenRefreshed: ((token: string) => void) | null = null

export const tokenStore = {
  get: () => accessToken,
  set: (token: string | null) => {
    accessToken = token
  },
}

export function configureAuthHandlers(handlers: { onExpired: () => void; onRefreshed: (token: string) => void }) {
  onSessionExpired = handlers.onExpired
  onTokenRefreshed = handlers.onRefreshed
}

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true, // send the refresh cookie to /auth/* only (cookie path)
  timeout: 60_000,
})

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (accessToken && !config.headers.Authorization) config.headers.Authorization = `Bearer ${accessToken}`
  return config
})

let refreshing: Promise<string | null> | null = null

/** Exchanges the refresh cookie for a new access token. Returns null when the session is gone. */
export function refreshAccessToken(): Promise<string | null> {
  refreshing ??= axios
    .post<{ data: { accessToken: string } }>(`${API_BASE}/auth/refresh`, {}, { withCredentials: true })
    .then((res) => {
      accessToken = res.data.data.accessToken
      onTokenRefreshed?.(accessToken)
      return accessToken
    })
    .catch(() => {
      accessToken = null
      return null
    })
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

const NO_REFRESH = ['/auth/login', '/auth/register', '/auth/refresh', '/auth/forgot-password', '/auth/reset-password', '/auth/verify-email', '/invitations/accept', '/invitations/preview']

api.interceptors.response.use(undefined, async (error: AxiosError) => {
  const original = error.config as (AxiosRequestConfig & { _retried?: boolean }) | undefined
  const url = original?.url ?? ''
  if (error.response?.status === 401 && original && !original._retried && !NO_REFRESH.some((p) => url.startsWith(p))) {
    original._retried = true
    const token = await refreshAccessToken()
    if (token) {
      original.headers = { ...(original.headers ?? {}), Authorization: `Bearer ${token}` }
      return api.request(original)
    }
    onSessionExpired?.()
  }
  throw error
})

export interface ApiErrorShape {
  status: number
  code: string
  message: string
  details?: { field?: string; path?: string; message: string }[]
}

/** Normalises any error into a safe, displayable shape (never exposes stack traces). */
export function toApiError(err: unknown): ApiErrorShape {
  if (axios.isAxiosError(err)) {
    const body = err.response?.data as { error?: { code?: string; message?: string; details?: ApiErrorShape['details'] } } | undefined
    if (err.response) {
      return {
        status: err.response.status,
        code: body?.error?.code ?? 'ERROR',
        message: body?.error?.message ?? defaultMessage(err.response.status),
        details: body?.error?.details,
      }
    }
    if (err.code === 'ECONNABORTED') return { status: 0, code: 'TIMEOUT', message: 'The server took too long to respond. Please try again.' }
    return { status: 0, code: 'NETWORK', message: 'Cannot reach the server. Check your connection and try again.' }
  }
  return { status: 0, code: 'UNKNOWN', message: 'Something went wrong. Please try again.' }
}

function defaultMessage(status: number): string {
  if (status === 401) return 'Your session has expired. Please sign in again.'
  if (status === 403) return 'You do not have permission to do that.'
  if (status === 404) return 'Not found.'
  if (status === 409) return 'This item was changed by someone else. Refresh and try again.'
  if (status === 429) return 'Too many requests. Please wait a moment and try again.'
  if (status >= 500) return 'The server had a problem. Please try again.'
  return 'Request failed.'
}

export default api
