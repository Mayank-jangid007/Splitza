// =============================================================
//  Splitza — chat.controller.ts
//  Pool-scoped conversations between a host and one member.
// =============================================================

import type { Request, Response } from "express";
import { notifyNewMessage } from "../lib/chat-hub";
import { prisma } from "../lib/prisma";

const PALETTE = ["#ff9b63", "#cdaee8", "#f48ee3", "#8bea94", "#f8c94f", "#9fc7f1"];

function colorFor(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return PALETTE[Math.abs(hash) % PALETTE.length];
}

function shortNameOf(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return (words[0][0] + words[1][0]).toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

function istDay(d: Date): string {
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
}

function formatStamp(d: Date): string {
  const now = new Date();
  if (istDay(d) === istDay(now)) {
    return d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
      timeZone: "Asia/Kolkata",
    });
  }
  const yesterday = new Date(now.getTime() - 86_400_000);
  if (istDay(d) === istDay(yesterday)) return "Yesterday";
  if (now.getTime() - d.getTime() < 7 * 86_400_000) {
    return d.toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" });
  }
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    timeZone: "Asia/Kolkata",
  });
}

function formatDate(d: Date): string {
  return d.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
}

function poolNameOf(pool: {
  customName: string | null;
  platformConfig: { name: string } | null;
}): string {
  return pool.customName || pool.platformConfig?.name || "Split Pool";
}

function poolDetailOf(pool: {
  pricePerSeat: unknown;
  currency: string;
  planMonths: number;
  planDays: number | null;
  startDate: Date | null;
  endDate: Date | null;
}): string {
  const price = Number(pool.pricePerSeat).toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  });
  const days = pool.planDays ?? pool.planMonths * 30;
  const end =
    pool.endDate ??
    (pool.startDate ? new Date(pool.startDate.getTime() + days * 86_400_000) : null);
  const base = `${pool.currency} ${price} per seat`;
  return end ? `${base} · ends ${formatDate(end)}` : base;
}

// ─────────────────────────────────────────────
//  GET /api/chat/conversations
// ─────────────────────────────────────────────

export async function handleGetConversations(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const userId = (req as any).user!.id as string;

    // Members always see their host, even before the first message.
    // Make sure a conversation row exists for every active membership.
    const memberMemberships = await prisma.membership.findMany({
      where: { userId, role: "MEMBER", status: "ACTIVE" },
      select: { poolId: true, pool: { select: { hostId: true } } },
    });

    if (memberMemberships.length > 0) {
      await prisma.$transaction(
        memberMemberships.map((m) =>
          prisma.chatConversation.upsert({
            where: {
              poolId_hostId_memberId: {
                poolId: m.poolId,
                hostId: m.pool.hostId,
                memberId: userId,
              },
            },
            create: {
              poolId: m.poolId,
              hostId: m.pool.hostId,
              memberId: userId,
            },
            update: {},
          })
        )
      );
    }

    const rows = await prisma.chatConversation.findMany({
      where: { OR: [{ hostId: userId }, { memberId: userId }] },
      include: {
        pool: { include: { platformConfig: { select: { name: true } } } },
        host: { select: { id: true, name: true, avatarUrl: true } },
        member: { select: { id: true, name: true, avatarUrl: true } },
        messages: {
          orderBy: { createdAt: "asc" },
          select: {
            id: true,
            senderId: true,
            text: true,
            readAt: true,
            createdAt: true,
          },
        },
      },
      orderBy: { updatedAt: "desc" },
    });

    // Pools/groups with no actual chat stay hidden. The one exception is a
    // deep link that asks to open a specific pool/member before the first
    // message, so "Chat with host" can still start a conversation.
    const poolFilter =
      typeof req.query.pool === "string" ? req.query.pool : null;
    const withFilter =
      typeof req.query.with === "string" ? req.query.with : null;

    const visibleRows = rows.filter((c) => {
      if (c.messages.length > 0) return true;
      if (!poolFilter || c.poolId !== poolFilter) return false;
      const otherId = c.hostId === userId ? c.memberId : c.hostId;
      return !withFilter || otherId === withFilter;
    });

    const pools = new Map<string, Record<string, unknown>>();
    const conversations = visibleRows.map((c) => {
      const isHost = c.hostId === userId;
      const other = isHost ? c.member : c.host;
      const poolName = poolNameOf(c.pool);
      const pool = {
        id: c.poolId,
        name: poolName,
        shortName: shortNameOf(poolName),
        color: colorFor(c.poolId),
        role: isHost ? "host" : "member",
        detail: poolDetailOf(c.pool),
      };
      pools.set(pool.id, pool);

      const last = c.messages[c.messages.length - 1];
      return {
        id: c.id,
        poolId: c.poolId,
        personId: other.id,
        personName: other.name,
        personAvatarUrl: other.avatarUrl ?? null,
        color: colorFor(other.id),
        subtitle: isHost ? "Member of this pool" : "Host of this pool",
        lastTime: last ? formatStamp(last.createdAt) : "New",
        unread: c.messages.filter((m) => m.senderId !== userId && !m.readAt).length,
        messages: c.messages.map((m) => ({
          id: m.id,
          mine: m.senderId === userId,
          text: m.text,
          time: formatStamp(m.createdAt),
        })),
      };
    });

    res.status(200).json({
      ok: true,
      data: { pools: Array.from(pools.values()), conversations },
    });
  } catch (err) {
    console.error("[GET /api/chat/conversations] Unhandled error:", err);
    res.status(500).json({
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Could not load your conversations.",
    });
  }
}

// ─────────────────────────────────────────────
//  GET /api/chat/unread
//  Total unread messages for the signed-in user (nav badge).
// ─────────────────────────────────────────────

export async function handleGetUnreadCount(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const userId = (req as any).user!.id as string;

    const unread = await prisma.chatMessage.count({
      where: {
        readAt: null,
        senderId: { not: userId },
        conversation: {
          OR: [{ hostId: userId }, { memberId: userId }],
        },
      },
    });

    res.status(200).json({ ok: true, data: { unread } });
  } catch (err) {
    console.error("[GET /api/chat/unread] Unhandled error:", err);
    res.status(500).json({
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Could not load unread count.",
    });
  }
}

// ─────────────────────────────────────────────
//  POST /api/chat/conversations/:conversationId/messages
// ─────────────────────────────────────────────

export async function handleSendMessage(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const userId = (req as any).user!.id as string;
    const conversationId = String(req.params.conversationId ?? "");
    const text = String((req.body as { text?: unknown }).text ?? "").trim();

    if (!conversationId) {
      res.status(400).json({ ok: false, code: "MISSING_CONVERSATION_ID", message: "Conversation ID is required." });
      return;
    }
    if (!text) {
      res.status(400).json({ ok: false, code: "EMPTY_MESSAGE", message: "Message cannot be empty." });
      return;
    }
    if (text.length > 4000) {
      res.status(400).json({ ok: false, code: "MESSAGE_TOO_LONG", message: "Message is too long." });
      return;
    }

    const conversation = await prisma.chatConversation.findUnique({
      where: { id: conversationId },
      select: { hostId: true, memberId: true },
    });

    if (!conversation) {
      res.status(404).json({ ok: false, code: "CONVERSATION_NOT_FOUND", message: "Conversation not found." });
      return;
    }
    if (conversation.hostId !== userId && conversation.memberId !== userId) {
      res.status(403).json({ ok: false, code: "FORBIDDEN", message: "You are not part of this conversation." });
      return;
    }

    const [message] = await prisma.$transaction([
      prisma.chatMessage.create({
        data: { conversationId, senderId: userId, text },
      }),
      prisma.chatConversation.update({
        where: { id: conversationId },
        data: { updatedAt: new Date() },
      }),
    ]);

    notifyNewMessage([conversation.hostId, conversation.memberId], {
      type: "message:new",
      conversationId,
      senderId: userId,
      message: {
        id: message.id,
        text: message.text,
        time: formatStamp(message.createdAt),
      },
    });

    res.status(201).json({
      ok: true,
      data: {
        id: message.id,
        mine: true,
        text: message.text,
        time: formatStamp(message.createdAt),
      },
    });
  } catch (err) {
    console.error("[POST /api/chat/conversations/:id/messages] Unhandled error:", err);
    res.status(500).json({
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Could not send your message.",
    });
  }
}

// ─────────────────────────────────────────────
//  POST /api/chat/conversations/:conversationId/read
// ─────────────────────────────────────────────

export async function handleMarkRead(
  req: Request,
  res: Response
): Promise<void> {
  try {
    const userId = (req as any).user!.id as string;
    const conversationId = String(req.params.conversationId ?? "");

    const conversation = await prisma.chatConversation.findUnique({
      where: { id: conversationId },
      select: { hostId: true, memberId: true },
    });

    if (!conversation) {
      res.status(404).json({ ok: false, code: "CONVERSATION_NOT_FOUND", message: "Conversation not found." });
      return;
    }
    if (conversation.hostId !== userId && conversation.memberId !== userId) {
      res.status(403).json({ ok: false, code: "FORBIDDEN", message: "You are not part of this conversation." });
      return;
    }

    await prisma.chatMessage.updateMany({
      where: {
        conversationId,
        senderId: { not: userId },
        readAt: null,
      },
      data: { readAt: new Date() },
    });

    res.status(200).json({ ok: true });
  } catch (err) {
    console.error("[POST /api/chat/conversations/:id/read] Unhandled error:", err);
    res.status(500).json({
      ok: false,
      code: "INTERNAL_ERROR",
      message: "Could not update read status.",
    });
  }
}
