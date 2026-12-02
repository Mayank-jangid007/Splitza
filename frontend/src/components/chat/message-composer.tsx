'use client'

import { useState, type FormEvent } from 'react'
import { Send } from 'lucide-react'

interface MessageComposerProps {
  recipientName: string
  onSend: (text: string) => void
  /** prefill the input without sending */
  initialDraft?: string
  autoFocus?: boolean
}

export function MessageComposer({ recipientName, onSend, initialDraft, autoFocus }: MessageComposerProps) {
  const [draft, setDraft] = useState(initialDraft ?? '')

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const text = draft.trim()
    if (!text) return
    onSend(text)
    setDraft('')
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex gap-3 border-t-2 border-[#141414] bg-[#fbf7ee] px-3.5 py-3 min-[900px]:px-5 min-[900px]:py-4"
    >
      <label className="flex min-w-0 flex-1">
        <span className="sr-only">Write a message</span>
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          autoFocus={autoFocus}
          placeholder={`Message ${recipientName}`}
          className="h-12 min-w-0 flex-1 rounded-[14px] border-2 border-[#141414] bg-white px-4 text-[15px] font-semibold outline-none placeholder:text-[#5a5446] focus:shadow-[3px_3px_0_#141414]"
        />
      </label>
      <button
        type="submit"
        className="inline-flex h-12 shrink-0 items-center gap-2 rounded-2xl border-2 border-[#141414] bg-[#ff9b63] px-[18px] text-sm font-bold shadow-[3px_3px_0_#141414] transition-all hover:-translate-x-px hover:-translate-y-px hover:shadow-[5px_5px_0_#141414] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none"
      >
        <Send aria-hidden="true" className="size-4" />
        Send
      </button>
    </form>
  )
}
