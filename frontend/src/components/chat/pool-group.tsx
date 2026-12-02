'use client'

import { cn } from '@/lib/utils'
import { ConversationRow } from '@/components/chat/conversation-row'
import { PlatformLogo } from '@/components/splitza/ui'
import type { ChatGroup } from '@/lib/chat/types'

interface PoolGroupProps {
  group: ChatGroup
  activeId: string | null
  onOpen: (id: string) => void
}

export function PoolGroup({ group, activeId, onOpen }: PoolGroupProps) {
  const { pool, items } = group
  const isHost = pool.role === 'host'
  const summary = isHost
    ? `${items.length} ${items.length === 1 ? 'member' : 'members'} messaged you`
    : 'Chat with your host'

  return (
    <section className="mt-5" aria-label={pool.name}>
      <div className="flex items-center gap-2.5 px-1 pb-2.5">
        <PlatformLogo name={pool.name} size={36} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-[15px] font-bold leading-tight">{pool.name}</h2>
          <p className="text-xs font-semibold text-[#3d3a30]">{summary}</p>
        </div>
        <span
          className={cn(
            'inline-flex h-6 shrink-0 items-center rounded-full border-2 border-[#141414] px-2.5 font-mono text-[10px] font-bold uppercase tracking-wider',
            isHost ? 'bg-[#141414] text-white' : 'bg-white text-[#141414]',
          )}
        >
          {isHost ? 'Hosting' : 'Joined'}
        </span>
      </div>
      {items.map((item) => (
        <ConversationRow key={item.id} item={item} active={item.id === activeId} onOpen={onOpen} />
      ))}
    </section>
  )
}
