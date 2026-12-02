'use client'

import type { ReactNode } from 'react'
import { Header } from './header'

/**
 * Shared signed-in shell: the bordered app card, top nav and footer.
 * Used by the `(app)` route-group layout so the Header never remounts
 * when switching between Dashboard, Marketplace and Chat.
 */
export function Home({ children }: { children?: ReactNode }) {
  return (
    <div id="top" className="splitza-canvas font-neo-body">
      <div className="mx-auto my-3 max-w-[1400px] overflow-hidden rounded-[28px] border-2 border-ink bg-cream shadow-neo-lg sm:my-6 sm:rounded-[40px]">
        <Header />
        <main>{children}</main>
        <footer className="border-t-2 border-ink bg-ink px-4 py-6 text-center text-xs font-bold uppercase tracking-[0.18em] text-paper sm:px-8">
          Splitza · Subscriptions, split safely · Payments held in escrow
        </footer>
      </div>
    </div>
  )
}
