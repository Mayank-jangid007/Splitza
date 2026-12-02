'use client'

import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2 } from 'lucide-react'
import { ChatPage } from '@/components/chat/chat-page'
import { useAuth } from '@/context/AuthContext'
import { ApiError, chat as chatApi } from '@/lib/api'
import type { ChatMessage, ChatPool, ChatSocketMessage, Conversation } from '@/lib/chat/types'

const LOGIN_TROUBLE_TEXT =
  "Hi, I'm having trouble logging in. Could you check the login details?"

function LoadingScreen({ label }: { label?: string }) {
  return (
    <div className="grid min-h-[60vh] place-items-center">
      <div className="flex flex-col items-center gap-3 text-[#141414]">
        <Loader2 className="size-8 animate-spin" aria-hidden="true" />
        {label && <p className="text-sm font-bold">{label}</p>}
      </div>
    </div>
  )
}

export default function Page() {
  return (
    <Suspense fallback={<LoadingScreen />}>
      <ChatPageContent />
    </Suspense>
  )
}

function ChatPageContent() {
  const { user, loading, consent } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()

  const poolParam = searchParams.get('pool')
  const withParam = searchParams.get('with')
  const reasonParam = searchParams.get('reason')

  // Remember the deep-linked pool for this visit so refreshes keep the
  // (still-empty) conversation available until the first message is sent.
  const linkPoolRef = useRef<string | null>(poolParam)
  const linkWithRef = useRef<string | null>(withParam)
  useEffect(() => {
    if (!poolParam) return
    linkPoolRef.current = poolParam
    linkWithRef.current = withParam
  }, [poolParam, withParam])

  const [pools, setPools] = useState<ChatPool[]>([])
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [dataLoading, setDataLoading] = useState(true)
  const [error, setError] = useState('')

  const loadConversations = useCallback(async (opts?: { silent?: boolean }) => {
    const silent = opts?.silent ?? false
    if (!silent) {
      setDataLoading(true)
      setError('')
    }
    try {
      const res = await chatApi.conversations({
        pool: linkPoolRef.current,
        with: linkWithRef.current,
      })
      if (res.ok) {
        setPools(res.data.pools)
        setConversations(res.data.conversations)
      }
    } catch (err) {
      if (!silent) {
        setError(err instanceof ApiError ? err.message : 'Could not load your chats.')
      }
    } finally {
      if (!silent) setDataLoading(false)
    }
  }, [])

  useEffect(() => {
    if (loading) return
    if (!user) {
      router.replace('/landing')
      return
    }
    if (consent === true) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void loadConversations()
    }
  }, [loading, user, consent, router, loadConversations])

  // Deep link target from `/chat?pool=<id>&with=<userId>`.
  const target =
    poolParam && !dataLoading
      ? (conversations.find(
          (c) => c.poolId === poolParam && (!withParam || c.personId === withParam)
        ) ?? conversations.find((c) => c.poolId === poolParam) ?? null)
      : null

  // Consume the query params once so a refresh does not repeat the action.
  useEffect(() => {
    if (!poolParam || dataLoading) return
    router.replace('/chat', { scroll: false })
  }, [poolParam, dataLoading, router])

  const handleSend = useCallback(async (conversationId: string, text: string) => {
    const tempId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const optimistic: ChatMessage = { id: tempId, mine: true, text, time: 'Now' }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, messages: [...c.messages, optimistic], lastTime: 'Now' }
          : c,
      ),
    )

    try {
      const res = await chatApi.sendMessage(conversationId, text)
      if (res.ok) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  messages: c.messages.map((m) => (m.id === tempId ? res.data : m)),
                  lastTime: res.data.time,
                }
              : c,
          ),
        )
      }
    } catch (err) {
      console.error('Failed to send message', err)
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? { ...c, messages: c.messages.filter((m) => m.id !== tempId) }
            : c,
        ),
      )
    }
  }, [])

  const handleOpen = useCallback((conversationId: string) => {
    chatApi
      .markRead(conversationId)
      .then(() => window.dispatchEvent(new Event('splitza:chat-updated')))
      .catch(() => {
        // non-fatal: the badge already cleared locally
      })
  }, [])

  const userId = user?.id

  // Live updates from the shared WebSocket provider.
  useEffect(() => {
    if (!userId) return

    const onMessage = (event: Event) => {
      const detail = (event as CustomEvent<ChatSocketMessage>).detail
      if (!detail || detail.type !== 'message:new' || detail.senderId === userId) return

      if (!conversations.some((c) => c.id === detail.conversationId)) {
        // First message of a brand-new conversation — pull the full row.
        void loadConversations({ silent: true })
        return
      }

      setConversations((prev) => {
        const index = prev.findIndex((c) => c.id === detail.conversationId)
        if (index === -1) return prev
        const conversation = prev[index]
        if (conversation.messages.some((m) => m.id === detail.message.id)) return prev

        const next = prev.slice()
        next[index] = {
          ...conversation,
          messages: [
            ...conversation.messages,
            {
              id: detail.message.id,
              mine: false,
              text: detail.message.text,
              time: detail.message.time,
            },
          ],
          lastTime: detail.message.time,
          unread: conversation.unread + 1,
        }
        return next
      })
    }

    window.addEventListener('splitza:chat-message', onMessage)
    return () => window.removeEventListener('splitza:chat-message', onMessage)
  }, [userId, conversations, loadConversations])

  if (loading || !user || consent === null || consent === false) {
    return <LoadingScreen />
  }

  if (dataLoading) {
    return <LoadingScreen label="Loading your messages…" />
  }

  if (error) {
    return (
      <div className="grid min-h-[60vh] place-items-center px-6">
        <div className="flex max-w-sm flex-col items-center gap-4 text-center text-[#141414]">
          <p className="text-sm font-bold">{error}</p>
          <button
            type="button"
            onClick={() => void loadConversations()}
            className="inline-flex min-h-11 items-center rounded-2xl border-2 border-[#141414] bg-[#f8c94f] px-5 text-sm font-bold shadow-[3px_3px_0_#141414] transition-all hover:-translate-x-px hover:-translate-y-px hover:shadow-[5px_5px_0_#141414] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-[1320px] px-4 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-14">
      {conversations.length > 0 && (
        <header className="mb-6">
          <h1 className="font-display-tight text-4xl font-black leading-none tracking-tight sm:text-5xl">
            Chat
          </h1>
          <p className="mt-2 text-sm font-semibold text-ink/70">
            Chats with members and hosts, grouped by pool
          </p>
        </header>
      )}
      <ChatPage
        pools={pools}
        conversations={conversations}
        onSendMessage={handleSend}
        onOpenConversation={handleOpen}
        initialConversationId={target?.id ?? null}
        initialDraft={reasonParam === 'login' ? LOGIN_TROUBLE_TEXT : undefined}
        autoFocusComposer={Boolean(target)}
      />
    </div>
  )
}
