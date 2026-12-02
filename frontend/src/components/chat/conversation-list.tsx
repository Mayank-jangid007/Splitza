'use client'

import { Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { PoolGroup } from '@/components/chat/pool-group'
import type { ChatGroup } from '@/lib/chat/types'

interface ConversationListProps {
  groups: ChatGroup[]
  activeId: string | null
  query: string
  onQueryChange: (query: string) => void
  onOpen: (id: string) => void
  className?: string
}

export function ConversationList({ groups, activeId, query, onQueryChange, onOpen, className }: ConversationListProps) {
  return (
    <aside
      aria-label="Conversations"
      data-lenis-prevent
      className={cn('min-h-0 overflow-y-auto border-[#141414] bg-[#fbf7ee] p-4 min-[900px]:border-r-2', className)}
    >
      <label className="flex h-12 items-center gap-2.5 rounded-[14px] border-2 border-[#141414] bg-white px-3.5">
        <span className="sr-only">Search conversations</span>
        <Search aria-hidden="true" className="size-4 shrink-0" />
        <input
          type="search"
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          placeholder="Search pools or people"
          className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none placeholder:text-[#5a5446]"
        />
      </label>

      {groups.length === 0 ? (
        <p className="mt-6 px-1 text-sm font-semibold text-[#3d3a30]">No chats match your search.</p>
      ) : (
        groups.map((group) => (
          <PoolGroup key={group.pool.id} group={group} activeId={activeId} onOpen={onOpen} />
        ))
      )}
    </aside>
  )
}
