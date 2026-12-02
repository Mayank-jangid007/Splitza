'use client'

import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/context/AuthContext'
import { Home } from '@/components/splitza/home'
import { ChatRealtimeProvider } from '@/components/chat/chat-realtime-provider'

export function AppGuard({ children }: { children: ReactNode }) {
  const { user, loading, consent } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    if (!user) {
      router.replace('/landing')
      return
    }
    if (consent === false) {
      router.replace('/auth/accept-terms')
    }
  }, [loading, user, consent, router])

  if (loading || !user || consent === null || consent === false) {
    return (
      <div className="grid min-h-dvh place-items-center bg-cream">
        <div className="flex flex-col items-center gap-4">
          <div className="size-12 animate-spin rounded-full border-4 border-ink/20 border-t-ink" />
          <p className="text-sm font-bold text-ink/60">Loading…</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <ChatRealtimeProvider />
      <Home>{children}</Home>
    </>
  )
}
