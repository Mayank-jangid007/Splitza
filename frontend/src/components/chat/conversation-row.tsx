'use client'

import { cn } from '@/lib/utils'
import { Avatar } from '@/components/splitza/ui'
import type { ConversationListItem } from '@/lib/chat/types'

interface ConversationRowProps {
  item: ConversationListItem
  active: boolean
  onOpen: (id: string) => void
}

export function ConversationRow({ item, active, onOpen }: ConversationRowProps) {
  return (
    <button
      type="button"
      onClick={() => onOpen(item.id)}
      aria-current={active ? 'true' : undefined}
      className={cn(
        'mb-2 flex w-full items-center gap-3 rounded-2xl border-2 p-2.5 text-left transition-colors',
        active
          ? 'border-[#141414] bg-[#f8c94f] shadow-[2px_2px_0_#141414]'
          : 'border-transparent hover:border-[#141414] hover:bg-white',
      )}
    >
      <Avatar
        name={item.personName}
        avatarUrl={item.personAvatarUrl}
        size={44}
        backgroundColor={item.color}
        className="border-[#141414] text-base font-extrabold"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-baseline justify-between gap-2">
          <span className="text-sm font-bold">{item.personName}</span>
          <span className="font-mono text-[11px] text-[#5a5446]">{item.lastTime}</span>
        </span>
        <span className="truncate text-[13px] font-semibold text-[#3d3a30]">{item.preview}</span>
      </span>
      {item.unread > 0 && (
        <span className="flex h-[22px] min-w-[22px] shrink-0 items-center justify-center rounded-full border-2 border-[#141414] bg-[#f48ee3] px-1.5 font-mono text-[11px] font-bold">
          {item.unread}
        </span>
      )}
    </button>
  )
}
