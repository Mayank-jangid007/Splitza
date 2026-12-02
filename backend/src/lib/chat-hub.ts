import type { Server as HttpServer } from "http";
import jwt from "jsonwebtoken";
import { WebSocket, WebSocketServer } from "ws";
import { prisma } from "./prisma";
import { LEGAL_VERSION } from "./legal";

export interface NewMessageEvent {
  type: "message:new";
  conversationId: string;
  senderId: string;
  message: {
    id: string;
    text: string;
    time: string;
  };
}

const userSockets = new Map<string, Set<WebSocket>>();
let wss: WebSocketServer | null = null;

function send(socket: WebSocket, payload: unknown): void {
  if (socket.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(payload));
  }
}

function addSocket(userId: string, socket: WebSocket): void {
  const set = userSockets.get(userId) ?? new Set<WebSocket>();
  set.add(socket);
  userSockets.set(userId, set);
}

function removeSocket(userId: string, socket: WebSocket): void {
  const set = userSockets.get(userId);
  if (!set) return;
  set.delete(socket);
  if (set.size === 0) userSockets.delete(userId);
}

/**
 * Attach the chat WebSocket server to the existing HTTP server.
 * Clients connect to `/ws/chat?token=<jwt>` and receive `message:new`
 * events for every conversation they take part in.
 */
export function initChatWebSocket(server: HttpServer): WebSocketServer {
  wss = new WebSocketServer({ server, path: "/ws/chat" });

  wss.on("connection", (socket, req) => {
    const closeWith = (code: number, reason: string) => {
      try {
        socket.close(code, reason);
      } catch {
        socket.terminate();
      }
    };

    const url = new URL(req.url ?? "", "http://localhost");
    const token = url.searchParams.get("token") ?? "";
    let userId: string;

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as {
        userId?: string;
      };
      if (!decoded.userId) throw new Error("missing user id");
      userId = decoded.userId;
    } catch {
      closeWith(4001, "Unauthorized");
      return;
    }

    void (async () => {
      const consent = await prisma.userConsent.findFirst({
        where: { userId, version: LEGAL_VERSION },
        select: { id: true },
      });
      if (!consent) {
        closeWith(4003, "Consent required");
        return;
      }

      let alive = true;
      let heartbeat: NodeJS.Timeout | null = null;

      const cleanup = () => {
        if (heartbeat) clearInterval(heartbeat);
        heartbeat = null;
        removeSocket(userId, socket);
      };

      socket.on("pong", () => {
        alive = true;
      });
      socket.on("close", cleanup);
      socket.on("error", cleanup);
      socket.on("message", (raw) => {
        try {
          const data = JSON.parse(raw.toString()) as { type?: string };
          if (data.type === "ping") send(socket, { type: "pong" });
        } catch {
          // Ignore malformed client frames.
        }
      });

      addSocket(userId, socket);
      send(socket, { type: "connected" });

      // Heartbeat: drop sockets that stop responding.
      heartbeat = setInterval(() => {
        if (!alive) {
          cleanup();
          socket.terminate();
          return;
        }
        alive = false;
        try {
          socket.ping();
        } catch {
          cleanup();
          socket.terminate();
        }
      }, 30_000);
    })().catch(() => closeWith(1011, "Server error"));
  });

  wss.on("close", () => {
    wss = null;
  });

  return wss;
}

/** Push an event to every connected socket for the given user ids. */
export function notifyNewMessage(
  recipientIds: string[],
  event: NewMessageEvent
): void {
  for (const userId of new Set(recipientIds)) {
    const sockets = userSockets.get(userId);
    if (!sockets) continue;
    for (const socket of sockets) send(socket, event);
  }
}

/** Close all realtime connections during graceful shutdown. */
export function closeChatWebSocket(): void {
  if (!wss) return;
  for (const client of wss.clients) client.terminate();
  wss.close();
  wss = null;
}
