'use client'

import Image from 'next/image'

export function ChatEmptyState() {
  return (
    <div className="flex min-h-0 w-full flex-1 items-center justify-center overflow-hidden px-6 py-8">
      <Image
        src="/illustrations/no-chats-yet.png"
        alt="No chats yet. Your conversations will appear here once you message a member or join a pool."
        width={1448}
        height={1086}
        priority
        sizes="(min-width: 900px) 420px, 80vw"
        className="h-auto w-full max-w-[420px] select-none"
      />
    </div>
  )
}
