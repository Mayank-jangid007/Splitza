"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { poolsApi, type Pool as ApiPool } from "@/lib/api";
import { Hero } from "@/components/splitza/hero";
import { PoolsSection } from "@/components/splitza/pools-section";
import { PoolDetailsDialog } from "@/components/dashboard/pool-details-dialog";
import { useAuth } from "@/context/AuthContext";
import type { Pool as SplitzaPool } from "@/lib/splitza";
import type { DashboardRoutes, EscrowStep, Pool } from "@/lib/dashboard/types";

// ---------------------------------------------------------------------------
// Adapter: backend ApiPool → UI Pool
// ---------------------------------------------------------------------------

function getPlanLifespan(
  planMonths: number,
  startDate?: string,
  planDays?: number | null,
): { daysLeft: number; totalDays: number; endsOn: string } {
  const totalDays = planDays && planDays > 0 ? planDays : planMonths * 30;
  if (!startDate) return { daysLeft: totalDays, totalDays, endsOn: "—" };
  const start = new Date(startDate);
  const end = new Date(start.getTime() + totalDays * 86_400_000);
  const now = new Date();
  const daysLeft = Math.max(0, Math.ceil((end.getTime() - now.getTime()) / 86_400_000));
  const endsOn = end.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
  return { daysLeft, totalDays, endsOn };
}

function computeEscrowStep(pool: ApiPool): EscrowStep {
  if (pool.status === "ACTIVE" && (pool.filledSeats ?? 0) >= pool.maxSeats) return 3;
  if (pool.status === "ACTIVE") return 2;
  if (pool.status === "COMPLETED") return 4;
  return 1;
}

const LOGO_MAP: Record<string, string> = {
  netflix: "https://cdn.simpleicons.org/netflix/E50914",
  spotify: "https://cdn.simpleicons.org/spotify/1ED760",
  youtube: "https://cdn.simpleicons.org/youtube/FF0000",
  apple: "https://cdn.simpleicons.org/apple/000000",
  canva: "https://cdn.simpleicons.org/canva/00C4CC",
};

/**
 * The countdown must start from the moment the current user created or joined
 * the pool — not from `pool.startDate`, which is only set once the pool fills.
 */
function poolStartDate(p: ApiPool): string | undefined {
  if (p.role === "HOST") return p.createdAt ?? p.startDate;
  return p.joinedAt ?? p.startDate ?? p.createdAt;
}

function apiPoolToUIPool(p: ApiPool): Pool {
  const poolName = p.name || p.platformName || "Platform Plan";
  const logoKey = Object.keys(LOGO_MAP).find((k) => poolName.toLowerCase().includes(k));
  const { daysLeft, totalDays, endsOn } = getPlanLifespan(p.planMonths, poolStartDate(p), p.planDays);
  return {
    id: p.id,
    name: poolName,
    logoUrl: logoKey ? LOGO_MAP[logoKey] : undefined,
    host: p.host || p.hostName || "Host",
    hostId: p.hostId,
    role: p.role === "HOST" ? "host" : "member",
    isPrivate: p.visibility === "PRIVATE",
    capacity: p.maxSeats,
    filledSeats: p.filledSeats ?? 0,
    daysLeft,
    totalDays,
    endsOn,
    pricePerSeat: p.pricePerSeat,
    planMonths: p.planMonths,
    monthlyPlanCost: p.monthlyPlanCost,
    escrowStep: computeEscrowStep(p),
    inviteUrl: p.inviteUrl,
  };
}

function apiPoolToSplitzaPool(p: ApiPool): SplitzaPool {
  const poolName = p.name || p.platformName || "Platform Plan";
  const { daysLeft, totalDays } = getPlanLifespan(p.planMonths, poolStartDate(p), p.planDays);
  return {
    id: p.id,
    name: poolName,
    host: p.role === "HOST" ? "You" : p.host || p.hostName || "Host",
    role: p.role === "HOST" ? "hosted" : "joined",
    visibility: p.visibility === "PRIVATE" ? "private" : "public",
    seats: p.maxSeats,
    filled: p.filledSeats ?? 0,
    daysLeft,
    totalDays,
    pricePerSeat: p.pricePerSeat,
    durationMonths: p.planMonths ?? 1,
    durationDays: p.planDays && p.planDays > 0 ? p.planDays : undefined,
    stepsDone: computeEscrowStep(p),
    members: [],
    inviteCode: p.inviteUrl,
  };
}

// ---------------------------------------------------------------------------
// Dashboard routes — callbacks replace hrefs for the existing state machine
// ---------------------------------------------------------------------------
const ROUTES: DashboardRoutes = {
  home: "/",
  marketplace: "/marketplace",
  myPools: "/dashboard",
  createPlan: "/create",
  sharePlan: "/create",
  ledger: "/ledger",
  pool: "/pools/:id",
  invites: "/pools/:id/invites",
};

// ---------------------------------------------------------------------------
// Page component
// ---------------------------------------------------------------------------
export default function Dashboard() {
  const { user, loading, consent } = useAuth();
  const router = useRouter();
  const userName = user?.name?.split(" ")[0] ?? "there";

  const [pools, setPools] = useState<ApiPool[]>([]);
  const [poolsLoading, setPoolsLoading] = useState(true);
  const [selectedPool, setSelectedPool] = useState<Pool | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wantsMarket = params.get("view") === "market";
    const wantsCreate = params.get("create") === "1" || params.get("share") === "1";
    if (wantsMarket) {
      router.replace("/marketplace", { scroll: false });
      return;
    }
    if (wantsCreate) {
      router.replace("/create", { scroll: false });
    }
  }, [router]);

  const fetchPools = useCallback(async () => {
    setPoolsLoading(true);
    try {
      const myRes = await poolsApi.getMyPools();
      if (myRes.ok) setPools(myRes.data);
    } catch (e) {
      console.error("Failed to load plans from backend", e);
    } finally {
      setPoolsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Don't redirect until AuthContext has finished restoring/loading
    if (loading) return;
    if (!user) {
      router.push("/landing");
      return;
    }
    // Wait until the consent gate has confirmed access; otherwise the API
    // returns 403 CONSENT_REQUIRED and we're about to redirect anyway.
    if (user && consent === true) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      void fetchPools();
    }
  }, [loading, user, consent, router, fetchPools]);

  const handleUpdateVisibility = async (pool: Pool, isPublic: boolean) => {
    await poolsApi.updateVisibility(pool.id, isPublic ? "PUBLIC" : "PRIVATE");
    await fetchPools();
  };

  const handleDeletePool = async (pool: Pool) => {
    await poolsApi.remove(pool.id);
    setSelectedPool(null);
    await fetchPools();
  };

  const handleOpenPool = (pool: SplitzaPool) => {
    const raw = pools.find((item) => item.id === pool.id);
    if (raw) setSelectedPool(apiPoolToUIPool(raw));
  };

  return (
    <>
      <div className="mx-auto max-w-[1320px] px-4 pb-16 pt-10 sm:px-8 sm:pt-14 sm:pb-24">
        <Hero
          userName={userName}
          onShare={() => router.push("/create")}
          onBrowse={() => router.push("/marketplace")}
        />
      </div>

      <div className="mx-auto max-w-[1320px] px-4 pb-16 sm:px-8 sm:pb-24">
        {poolsLoading ? (
          <div className="grid gap-6 lg:grid-cols-2" aria-busy="true" aria-label="Loading pools">
            {[0, 1].map((i) => (
              <div key={i} className="h-64 animate-pulse rounded-3xl border-2 border-ink/40 bg-paper/70" />
            ))}
          </div>
        ) : (
          <PoolsSection
            pools={pools.map(apiPoolToSplitzaPool)}
            onOpenPool={handleOpenPool}
            onShare={() => router.push("/create")}
            onBrowse={() => router.push("/marketplace")}
          />
        )}
      </div>

      <PoolDetailsDialog
        pool={selectedPool}
        routes={ROUTES}
        onClose={() => setSelectedPool(null)}
        onUpdateVisibility={handleUpdateVisibility}
        onDelete={handleDeletePool}
      />
    </>
  );
}
