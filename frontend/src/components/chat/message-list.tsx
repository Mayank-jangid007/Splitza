'use client'

import { useEffect, useRef } from 'react'
import { cn } from '@/lib/utils'
import type { ChatMessage } from '@/lib/chat/types'

interface MessageListProps {
  messages: ChatMessage[]
  conversationId: string
}

export function MessageList({ messages, conversationId }: MessageListProps) {
  const scrollRef = useRef<HTMLDivElement>(null)

  // keep the newest message in view
  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages.length, conversationId])

  return (
    <div
      ref={scrollRef}
      data-lenis-prevent
      className="flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-3.5 py-4 min-[900px]:px-5 min-[900px]:py-6"
    >
      {messages.map((m) => (
        <div key={m.id} className={cn('flex flex-col gap-1', m.mine ? 'items-end' : 'items-start')}>
          <div
            className={cn(
              'max-w-[88%] border-2 border-[#141414] px-4 py-3 text-[15px] font-semibold leading-snug min-[900px]:max-w-[70%]',
              m.mine
                ? 'rounded-[18px_18px_4px_18px] bg-[#f8c94f] shadow-[3px_3px_0_#141414]'
                : 'rounded-[18px_18px_18px_4px] bg-white',
            )}
          >
            {m.text}
          </div>
          <span className="font-mono text-[11px] text-[#5a5446]">{m.time}</span>
        </div>
      ))}
    </div>
  )
}
