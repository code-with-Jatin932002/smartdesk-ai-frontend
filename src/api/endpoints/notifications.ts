import { baseApi, toPaged } from '../baseApi'
import type { AppNotification, NotificationPreferences, Pagination } from '../types'

export const notificationsApi = baseApi.injectEndpoints({
  endpoints: (b) => ({
    notifications: b.query<{ items: AppNotification[]; pagination: Pagination; unread: number }, { page?: number; limit?: number; unread?: boolean }>({
      query: (params) => ({ url: '/notifications', params: { ...params, unread: params.unread ? 'true' : undefined }, raw: true }),
      transformResponse: (res) => {
        const p = toPaged<AppNotification>(res)
        return { items: p.items, pagination: p.pagination, unread: Number(p.meta.unread ?? 0) }
      },
      providesTags: ['Notification'],
    }),
    unreadCount: b.query<{ unread: number }, void>({ query: () => ({ url: '/notifications/unread-count' }), providesTags: ['Notification'] }),
    markRead: b.mutation<unknown, string>({ query: (id) => ({ url: `/notifications/${id}/read`, method: 'POST' }), invalidatesTags: ['Notification'] }),
    markAllRead: b.mutation<{ updated: number }, void>({ query: () => ({ url: '/notifications/read-all', method: 'POST' }), invalidatesTags: ['Notification'] }),
    notificationPrefs: b.query<NotificationPreferences, void>({ query: () => ({ url: '/notifications/preferences' }), providesTags: ['NotificationPrefs'] }),
    updateNotificationPrefs: b.mutation<NotificationPreferences, Partial<NotificationPreferences>>({
      query: (data) => ({ url: '/notifications/preferences', method: 'PATCH', data }),
      invalidatesTags: ['NotificationPrefs'],
    }),
  }),
})

export const { useNotificationsQuery, useUnreadCountQuery, useMarkReadMutation, useMarkAllReadMutation, useNotificationPrefsQuery, useUpdateNotificationPrefsMutation } =
  notificationsApi
