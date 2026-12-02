import type { ChatMessage } from './types'

export function initialOf(name: string): string {
  return name.trim().charAt(0).toUpperCase()
}

/** Last message as a one-line preview ("You: ..." for your own messages) */
export function previewOf(messages: ChatMessage[]): string {
  const last = messages[messages.length - 1]
  if (!last) return 'No messages yet'
  return (last.mine ? 'You: ' : '') + last.text
}
