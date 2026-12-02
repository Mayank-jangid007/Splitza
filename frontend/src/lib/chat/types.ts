export type ChatRole = 'host' | 'member'

export interface ChatPool {
  id: string
  name: string
  /** 2-letter fallback shown in the round pool logo */
  shortName: string
  /** accent color (hex) used for the pool logo and chip */
  color: string
  /** the signed-in user's role in this pool */
  role: ChatRole
  /** e.g. "INR 2,199 per seat · ends 22 May 2027" */
  detail: string
}

export interface ChatMessage {
  id: string
  mine: boolean
  text: string
  time: string
}

/**
 * One conversation = the signed-in user chatting with ONE person inside ONE pool.
 * - Pools you host: one conversation per member who has messaged you.
 * - Pools you joined: one conversation, with the host.
 */
export interface Conversation {
  id: string
  poolId: string
  /** The other participant's user id (host for members, member for hosts). */
  personId?: string
  personName: string
  /** profile image of the other participant, when they have one */
  personAvatarUrl?: string | null
  /** avatar color (hex) */
  color: string
  /** e.g. "Member · seat 2 of 4" or "Host of this pool" */
  subtitle: string
  /** timestamp shown in the list, e.g. "10:42", "Yesterday" */
  lastTime: string
  unread: number
  messages: ChatMessage[]
}

/** Row shown in the left list (built from a Conversation) */
export interface ConversationListItem {
  id: string
  personName: string
  personAvatarUrl?: string | null
  color: string
  lastTime: string
  preview: string
  unread: number
}

/** A pool header plus the conversations that belong to it */
export interface ChatGroup {
  pool: ChatPool
  items: ConversationListItem[]
}

/** Event pushed over the chat WebSocket when a new message is saved. */
export interface ChatSocketMessage {
  type: 'message:new'
  conversationId: string
  senderId: string
  message: {
    id: string
    text: string
    time: string
  }
}
