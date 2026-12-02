'use client'

import { ArrowLeft } from 'lucide-react'
import { Avatar, PlatformLogo } from '@/components/splitza/ui'
import type { ChatPool, Conversation } from '@/lib/chat/types'

interface ThreadHeaderProps {
  conversation: Conversation
  pool: ChatPool
  /** mobile only: go back to the conversation list */
  onBack: () => void
  onViewPool?: (poolId: string) => void
}

export function ThreadHeader({ conversation, pool, onBack, onViewPool }: ThreadHeaderProps) {
  return (
    <>
      <div className="flex items-center gap-2.5 border-b-2 border-[#141414] px-3.5 py-3 min-[900px]:gap-3.5 min-[900px]:px-5 min-[900px]:py-4">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to all chats"
          className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-2xl border-2 border-[#141414] bg-white px-3 shadow-[3px_3px_0_#141414] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none min-[900px]:hidden"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
        </button>

        <Avatar
          name={conversation.personName}
          avatarUrl={conversation.personAvatarUrl}
          size={48}
          backgroundColor={conversation.color}
          className="border-[#141414] text-base font-extrabold"
        />

        <div className="min-w-0 flex-1">
          <h2 className="truncate text-lg font-extrabold leading-tight tracking-tight min-[900px]:text-[22px]">
            {conversation.personName}
          </h2>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] font-semibold text-[#3d3a30]">
            <span
              className="inline-flex h-7 items-center gap-1.5 rounded-full border-2 border-[#141414] py-0.5 pl-0.5 pr-2.5 text-xs font-bold text-[#141414]"
              style={{ backgroundColor: pool.color }}
            >
              <PlatformLogo name={pool.name} size={20} />
              {pool.name}
            </span>
            <span>{conversation.subtitle}</span>
          </p>
        </div>

        {onViewPool && (
          <button
            type="button"
            onClick={() => onViewPool(pool.id)}
            className="inline-flex min-h-11 shrink-0 items-center rounded-2xl border-2 border-[#141414] bg-white px-4 text-sm font-bold shadow-[3px_3px_0_#141414] transition-all hover:-translate-x-px hover:-translate-y-px hover:shadow-[5px_5px_0_#141414] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
          >
            View pool
          </button>
        )}
      </div>

      <div className="border-b-2 border-[#141414] bg-[#fbf7ee] px-3.5 py-2.5 font-mono text-xs text-[#3d3a30] min-[900px]:px-5">
        {pool.name} · {pool.detail}
      </div>
    </>
  )
}
