'use client'

import { MessageCircle } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'

type Props = {
  poolId: string
  hostId: string
  hostName: string
  /** 'pill' = header, 'solid' = footer */
  variant?: 'pill' | 'solid'
  /** footer button: prefill the composer with the login-trouble message */
  reason?: 'login'
  /** e.g. close the modal before navigating */
  onBeforeNavigate?: () => void
  disabled?: boolean
}

export function ChatWithHostButton({
  poolId,
  hostId,
  hostName,
  variant = 'pill',
  reason,
  onBeforeNavigate,
  disabled,
}: Props) {
  const router = useRouter()

  const go = () => {
    onBeforeNavigate?.()
    const q = new URLSearchParams({ pool: poolId, with: hostId })
    if (reason) q.set('reason', reason)
    router.push(`/chat?${q.toString()}`)
  }

  return (
    <button
      type="button"
      onClick={go}
      disabled={disabled}
      title={disabled ? 'Host unavailable' : undefined}
      aria-label={`Chat with host ${hostName}`}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border-2 border-ink font-bold transition-transform',
        'hover:-translate-x-px hover:-translate-y-px active:translate-x-px active:translate-y-px',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink',
        'disabled:pointer-events-none disabled:opacity-40',
        variant === 'pill'
          ? 'bg-paper px-3 py-1 text-xs shadow-[2px_2px_0_0_#151515]'
          : 'bg-sun px-4 py-2 text-xs',
      )}
    >
      <MessageCircle className="size-3.5" strokeWidth={2.75} aria-hidden="true" />
      Chat with host
    </button>
  )
}
