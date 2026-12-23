import { useEffect, useRef } from 'react'
import { io, type Socket } from 'socket.io-client'
import { API_ORIGIN, refreshAccessToken, tokenStore } from '../api/axios'
import { baseApi } from '../api/baseApi'
import type { AppNotification } from '../api/types'
import { pushToast } from '../store/toastSlice'
import { useAppDispatch, useAppSelector } from './useAppStore'

let socket: Socket | null = null
const ticketListeners = new Map<string, Set<() => void>>()

/**
 * One authenticated Socket.IO connection per signed-in user (only in an organization context).
 * The token is read on every (re)connect, so expiry-triggered disconnects reconnect with a fresh one.
 * Events carry ids only; data is refetched through the authorised REST API.
 */
export function useRealtimeConnection() {
  const dispatch = useAppDispatch()
  const { status, organization } = useAppSelector((s) => s.auth)
  const active = status === 'authenticated' && organization !== null

  useEffect(() => {
    if (!active) return
    const s = io(API_ORIGIN, {
      path: '/socket.io',
      transports: ['websocket'],
      auth: (cb) => cb({ token: tokenStore.get() ?? '' }),
      reconnectionDelay: 1000,
      reconnectionDelayMax: 15000,
    })
    socket = s
    s.on('connect_error', (err) => {
      if (err.message === 'unauthorized') {
        void refreshAccessToken().then((t) => {
          if (t) s.connect()
        })
      }
    })
    s.on('disconnect', (reason) => {
      // Server-side disconnect = expired token or revoked access: refresh then retry once.
      if (reason === 'io server disconnect') {
        void refreshAccessToken().then((t) => {
          if (t) s.connect()
        })
      }
    })
    s.on('connect', () => {
      for (const id of ticketListeners.keys()) s.emit('ticket:subscribe', id)
    })
    s.on('notification', (n: AppNotification) => {
      dispatch(baseApi.util.invalidateTags(['Notification']))
      if (n.ticketId) dispatch(baseApi.util.invalidateTags(['TicketList', { type: 'Ticket', id: n.ticketId }]))
      dispatch(pushToast({ kind: n.type === 'SLA_BREACHED' || n.type === 'TICKET_ESCALATED' ? 'warning' : 'info', title: n.title, message: n.body.length > 140 ? `${n.body.slice(0, 140)}…` : n.body }))
    })
    s.on('ticket:activity', (p: { ticketId: string }) => {
      dispatch(baseApi.util.invalidateTags([{ type: 'Ticket', id: p.ticketId }, { type: 'Comments', id: p.ticketId }, { type: 'Attachments', id: p.ticketId }, 'Activities', { type: 'Insights', id: p.ticketId }]))
      ticketListeners.get(p.ticketId)?.forEach((fn) => fn())
    })
    return () => {
      s.close()
      socket = null
    }
  }, [active, organization?.id, dispatch])
}

/** Live updates for one ticket while its page is open (server checks visibility). */
export function useTicketLive(ticketId: string | undefined, onActivity?: () => void) {
  const cb = useRef(onActivity)
  useEffect(() => {
    cb.current = onActivity
  }, [onActivity])
  useEffect(() => {
    if (!ticketId) return
    const fn = () => cb.current?.()
    let set = ticketListeners.get(ticketId)
    if (!set) {
      set = new Set()
      ticketListeners.set(ticketId, set)
      socket?.emit('ticket:subscribe', ticketId)
    }
    set.add(fn)
    return () => {
      set.delete(fn)
      if (set.size === 0) {
        ticketListeners.delete(ticketId)
        socket?.emit('ticket:unsubscribe', ticketId)
      }
    }
  }, [ticketId])
}
