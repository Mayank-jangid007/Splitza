'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { ProfileMenu } from './profile-menu'
import { useAuth } from '@/context/AuthContext'
import { chat as chatApi } from '@/lib/api'

const NAV = [
  { href: '/dashboard', label: 'My Pools' },
  { href: '/marketplace', label: 'Marketplace' },
  { href: '/chat', label: 'Chat' },
]

function isActivePath(pathname: string, href: string): boolean {
  if (href === '/dashboard') return pathname === '/dashboard'
  return pathname.startsWith(href)
}

export function Header() {
  const pathname = usePathname()
  const router = useRouter()
  const { user, logout } = useAuth()
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    let cancelled = false

    const load = () => {
      chatApi
        .unreadCount()
        .then((res) => {
          if (!cancelled && res.ok) setUnread(res.data.unread)
        })
        .catch(() => {
          // non-fatal: badge simply stays hidden
        })
    }

    load()
    const onChatUpdated = () => load()
    window.addEventListener('splitza:chat-updated', onChatUpdated)
    const timer = window.setInterval(load, 30_000)

    return () => {
      cancelled = true
      window.removeEventListener('splitza:chat-updated', onChatUpdated)
      window.clearInterval(timer)
    }
  }, [pathname])

  return (
    <header className="border-b-2 border-ink bg-paper">
      <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3 sm:px-8 sm:py-4">
        <Link
          href="/dashboard"
          className="flex items-center gap-2 outline-none focus-visible:ring-4 focus-visible:ring-ink/30"
          aria-label="Splitza home"
        >
          <img src="/logos/splitza-dashboard-logo.png" alt="Splitza" className="h-[48px] w-auto shrink-0" aria-hidden="true" />
        </Link>

        <nav
          aria-label="Primary"
          className="order-3 flex w-full gap-1 rounded-full border-2 border-ink bg-cream p-1 sm:order-none sm:w-auto"
        >
          {NAV.map((item) => {
            const active = isActivePath(pathname, item.href)
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'flex h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-xs font-bold outline-none transition-colors focus-visible:ring-4 focus-visible:ring-ink/30 sm:flex-none sm:px-6 sm:text-sm',
                  active ? 'bg-lav shadow-[0_0_0_2px_#151515_inset]' : 'hover:bg-sun/60',
                )}
              >
                {item.label}
                {item.href === '/chat' && unread > 0 && (
                  <span
                    aria-label={`${unread} unread`}
                    className="flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-ink bg-pop px-1 font-mono text-[10px] font-bold leading-none"
                  >
                    {unread > 99 ? '99+' : unread}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        <div className="flex items-center gap-3">
          <ProfileMenu
            name={user?.name ?? ''}
            email={user?.email ?? ''}
            avatarUrl={user?.avatarUrl ?? null}
            onProfile={() => router.push('/profile')}
            onFaq={() => router.push('/faq')}
            onFeedback={() => router.push('/feedback')}
            onLogout={() => void logout()}
          />
        </div>
      </div>
    </header>
  )
}
