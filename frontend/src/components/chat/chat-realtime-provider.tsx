'use client'

import { useEffect } from 'react'
import { useAuth } from '@/context/AuthContext'
import type { ChatSocketMessage } from '@/lib/chat/types'

function chatSocketUrl(token: string): string {
  const explicit = process.env.NEXT_PUBLIC_WS_URL
  if (explicit) {
    try {
      const url = new URL(explicit)
      url.searchParams.set('token', token)
      return url.toString()
    } catch {
      // fall through to API-origin derivation
    }
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000'
  const api = process.env.NEXT_PUBLIC_API_URL
  if (api) {
    try {
      const url = new URL(api, origin)
      url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:'
      url.pathname = '/ws/chat'
      url.search = ''
      url.hash = ''
      url.searchParams.set('token', token)
      return url.toString()
    } catch {
      // fall through to same-origin
    }
  }

  const protocol = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const host = typeof window !== 'undefined' ? window.location.host : 'localhost:3000'
  return `${protocol}//${host}/ws/chat?token=${encodeURIComponent(token)}`
}

/**
 * Single WebSocket connection shared by the whole signed-in app.
 * It keeps the nav unread badge live and re-broadcasts new messages
 * to the chat page via a window event.
 */
export function ChatRealtimeProvider() {
  const { accessToken } = useAuth()

  useEffect(() => {
    if (!accessToken) return

    let socket: WebSocket | null = null
    let reconnectTimer: number | null = null
    let pingTimer: number | null = null
    let attempts = 0
    let stopped = false

    const connect = () => {
      if (stopped) return
      socket = new WebSocket(chatSocketUrl(accessToken))

      socket.onopen = () => {
        attempts = 0
        window.dispatchEvent(new Event('splitza:chat-updated'))
        pingTimer = window.setInterval(() => {
          if (socket?.readyState === WebSocket.OPEN) {
            socket.send(JSON.stringify({ type: 'ping' }))
          }
        }, 25_000)
      }

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(String(event.data)) as ChatSocketMessage | null
          if (!data || data.type !== 'message:new') return
          window.dispatchEvent(
            new CustomEvent<ChatSocketMessage>('splitza:chat-message', { detail: data }),
          )
          window.dispatchEvent(new Event('splitza:chat-updated'))
        } catch {
          // Ignore malformed frames.
        }
      }

      socket.onclose = (event) => {
        if (pingTimer) window.clearInterval(pingTimer)
        pingTimer = null
        if (stopped || event.code === 4001 || event.code === 4003) return
        const delay = Math.min(1000 * 2 ** attempts, 10_000)
        attempts += 1
        reconnectTimer = window.setTimeout(connect, delay)
      }

      socket.onerror = () => {
        socket?.close()
      }
    }

    connect()

    return () => {
      stopped = true
      if (reconnectTimer) window.clearTimeout(reconnectTimer)
      if (pingTimer) window.clearInterval(pingTimer)
      socket?.close()
    }
  }, [accessToken])

  return null
}
