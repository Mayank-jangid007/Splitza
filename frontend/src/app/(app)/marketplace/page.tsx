'use client'

import { useRouter } from 'next/navigation'
import { Marketplace } from '@/components/splitza/marketplace'

export default function MarketplacePage() {
  const router = useRouter()

  return (
    <div className="mx-auto max-w-[1320px] px-4 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-14">
      <Marketplace onCreatePlan={() => router.push('/create')} />
    </div>
  )
}
