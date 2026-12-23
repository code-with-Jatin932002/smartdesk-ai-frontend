import { createApi, type BaseQueryFn } from '@reduxjs/toolkit/query/react'
import type { AxiosRequestConfig } from 'axios'
import api, { toApiError, type ApiErrorShape } from './axios'

export interface QueryArgs {
  url: string
  method?: AxiosRequestConfig['method']
  data?: unknown
  params?: Record<string, unknown>
  /** keep the whole envelope ({ data, meta }) instead of unwrapping `data` */
  raw?: boolean
}

const clean = (params?: Record<string, unknown>) =>
  params ? Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')) : undefined

const axiosBaseQuery: BaseQueryFn<QueryArgs, unknown, ApiErrorShape> = async ({ url, method = 'GET', data, params, raw }) => {
  try {
    const res = await api.request({ url, method, data, params: clean(params) })
    const body = res.data as { data?: unknown; meta?: unknown }
    return { data: raw ? body : body?.data }
  } catch (err) {
    return { error: toApiError(err) }
  }
}

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: axiosBaseQuery,
  tagTypes: [
    'Profile',
    'Sessions',
    'Ticket',
    'TicketList',
    'Comments',
    'Activities',
    'Attachments',
    'Insights',
    'KbArticle',
    'KbCategory',
    'Conversation',
    'Notification',
    'NotificationPrefs',
    'Member',
    'Team',
    'Invitation',
    'Settings',
    'Audit',
    'Analytics',
    'Platform',
  ],
  refetchOnReconnect: true,
  endpoints: () => ({}),
})

/** Unwraps list responses ({ data: T[], meta: { pagination } }) into { items, pagination }. */
export function toPaged<T>(res: unknown) {
  const body = res as { data: T[]; meta?: { pagination?: import('./types').Pagination } & Record<string, unknown> }
  return {
    items: body.data,
    pagination: body.meta?.pagination ?? { page: 1, limit: body.data.length, total: body.data.length, totalPages: 1, hasNextPage: false, hasPrevPage: false },
    meta: body.meta ?? {},
  }
}
