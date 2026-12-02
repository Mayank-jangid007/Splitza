'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { SharePage, type LaunchPlanDetails } from '@/components/share-page'
import { poolsApi } from '@/lib/api'
import { useAuth } from '@/context/AuthContext'

export default function CreatePlanPage() {
  const { user, loading, consent } = useAuth()
  const router = useRouter()

  useEffect(() => {
    if (loading) return
    if (!user) {
      router.replace('/landing')
      return
    }
    if (consent === false) {
      router.replace('/auth/accept-terms')
    }
  }, [loading, user, consent, router])

  const handleLaunch = async (details: LaunchPlanDetails) => {
    const upi = details.hostUpiId?.trim() ?? ''
    if (!/^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/.test(upi)) {
      throw new Error(`Invalid UPI ID "${upi || '(empty)'}". Use a format like yourname@okaxis.`)
    }

    const seats = details.limit + 1
    const monthlyPrice = details.monthlyPrice ?? details.price * Math.max(1, details.limit)
    const planDays = details.planDays ?? (details.planMonths ?? 1) * 30
    const planMonths = Math.max(1, Math.ceil(planDays / 30))
    const totalPlanCostINR = Math.max(1, Math.round((monthlyPrice / 30) * planDays))
    const pricePerSeat = Math.max(1, Math.round(totalPlanCostINR / seats))

    let created: Awaited<ReturnType<typeof poolsApi.create>>
    try {
      created = await poolsApi.create({
        serviceType: 'CUSTOM',
        customName: details.name,
        totalPlanCostINR,
        totalSeats: seats,
        planMonths,
        planDays,
        monthlyPlanCost: monthlyPrice,
        visibility: details.isPrivate ? 'PRIVATE' : 'PUBLIC',
        hostUpiId: upi,
        credentials: details.credentials,
      })
    } catch (e: unknown) {
      const message = e instanceof Error ? e.message : 'Failed to create pool. Please try again.'
      throw new Error(message)
    }

    return {
      poolId: created.data?.poolId ?? '',
      status: created.data?.status ?? 'OPEN',
      totalSeats: seats,
      openSeats: Math.max(seats - 1, 0),
      totalCost: totalPlanCostINR,
      pricePerSeat: created.data?.pricePerSeat ?? pricePerSeat,
      inviteUrl: created.data?.inviteUrl ?? null,
    }
  }

  if (loading || !user || consent === null || consent === false) {
    return (
      <div className="grid min-h-dvh place-items-center bg-cream">
        <div className="flex flex-col items-center gap-4">
          <div className="size-12 animate-spin rounded-full border-4 border-ink/20 border-t-ink" />
          <p className="text-sm font-bold text-ink/60">Loading…</p>
        </div>
      </div>
    )
  }

  return (
    <SharePage
      dark={false}
      onBack={() => router.push('/dashboard')}
      onLaunch={handleLaunch}
    />
  )
}
