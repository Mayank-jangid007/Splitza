'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'
import { ChatEmptyState } from '@/components/chat/chat-empty-state'
import { ConversationList } from '@/components/chat/conversation-list'
import { ThreadHeader } from '@/components/chat/thread-header'
import { MessageList } from '@/components/chat/message-list'
import { MessageComposer } from '@/components/chat/message-composer'
import { previewOf } from '@/lib/chat/chat-utils'
import type { ChatGroup, ChatPool, Conversation } from '@/lib/chat/types'

interface ChatPageProps {
  pools: ChatPool[]
  conversations: Conversation[]
  /** call your API here; the message is already shown optimistically */
  onSendMessage?: (conversationId: string, text: string) => void
  /** called when a conversation becomes active (mark it read) */
  onOpenConversation?: (conversationId: string) => void
  /** open this conversation on first render (deep link from a pool card) */
  initialConversationId?: string | null
  /** prefill the composer for the initially opened conversation */
  initialDraft?: string
  autoFocusComposer?: boolean
  onViewPool?: (poolId: string) => void
}

// On screens under 900px only one pane is visible at a time: the list or the open chat.
type MobileView = 'list' | 'chat'

export function ChatPage({
  pools,
  conversations,
  onSendMessage,
  onOpenConversation,
  initialConversationId,
  initialDraft,
  autoFocusComposer,
  onViewPool,
}: ChatPageProps) {
  const startId = initialConversationId ?? conversations[0]?.id ?? null
  const [activeId, setActiveId] = useState<string | null>(startId)
  const [view, setView] = useState<MobileView>(initialConversationId ? 'chat' : 'list')
  const [query, setQuery] = useState('')
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set(startId ? [startId] : []))

  const activeMessageCount =
    conversations.find((c) => c.id === activeId)?.messages.length ?? 0

  // Mark the active conversation as read, including when a new message
  // arrives while that conversation is open.
  useEffect(() => {
    if (activeId) onOpenConversation?.(activeId)
  }, [activeId, activeMessageCount, onOpenConversation])

  const unreadOf = (c: Conversation): number => (readIds.has(c.id) ? 0 : c.unread)

  const q = query.trim().toLowerCase()
  const groups: ChatGroup[] = pools
    .map((pool) => ({
      pool,
      items: conversations
        .filter(
          (c) =>
            c.poolId === pool.id &&
            (!q || c.personName.toLowerCase().includes(q) || pool.name.toLowerCase().includes(q)),
        )
        .map((c) => ({
          id: c.id,
          personName: c.personName,
          personAvatarUrl: c.personAvatarUrl,
          color: c.color,
          lastTime: c.lastTime,
          preview: previewOf(c.messages),
          unread: unreadOf(c),
        })),
    }))
    .filter((g) => g.items.length > 0)

  const active = conversations.find((c) => c.id === activeId) ?? null
  const activePool = active ? pools.find((p) => p.id === active.poolId) ?? null : null

  if (conversations.length === 0) {
    return (
      <div className="flex min-h-[60vh] w-full items-center justify-center">
        <ChatEmptyState />
      </div>
    )
  }

  function openConversation(id: string) {
    setActiveId(id)
    setView('chat')
    setReadIds((prev) => new Set(prev).add(id))
  }

  function handleSend(text: string) {
    if (!active) return
    onSendMessage?.(active.id, text)
  }

  return (
    <div className="grid h-[660px] max-h-[80vh] w-full grid-cols-1 overflow-hidden rounded-[28px] border-2 border-[#141414] bg-white text-[#141414] shadow-[6px_6px_0_#141414] min-[900px]:grid-cols-[380px_minmax(0,1fr)]">
      <ConversationList
        groups={groups}
        activeId={activeId}
        query={query}
        onQueryChange={setQuery}
        onOpen={openConversation}
        className={view === 'chat' ? 'hidden min-[900px]:block' : 'block'}
      />

      <section
        aria-label="Conversation"
        className={cn('min-h-0 flex-col', view === 'list' ? 'hidden min-[900px]:flex' : 'flex')}
      >
        {active && activePool ? (
          <>
            <ThreadHeader
              conversation={active}
              pool={activePool}
              onBack={() => setView('list')}
              onViewPool={onViewPool}
            />
            {active.messages.length === 0 ? (
              <ChatEmptyState />
            ) : (
              <MessageList messages={active.messages} conversationId={active.id} />
            )}
            <MessageComposer
              key={active.id}
              recipientName={active.personName}
              onSend={handleSend}
              initialDraft={active.id === initialConversationId ? initialDraft : undefined}
              autoFocus={active.id === initialConversationId ? autoFocusComposer : false}
            />
          </>
        ) : (
          <p className="m-auto px-6 text-center text-sm font-semibold text-[#3d3a30]">No conversations yet.</p>
        )}
      </section>
    </div>
  )
}
