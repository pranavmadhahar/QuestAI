import {
  useState,
  useRef,
  type ChangeEvent,
  type SyntheticEvent,
  type KeyboardEvent,
} from 'react'

type ChatComposerProps = {
  onSend: (message: string) => void
  onAttach?: () => void
  disabled?: boolean
  placeholder?: string
}

/** Provides the message input and submission controls for the chat interface. */
const ChatComposer = ({
  onSend,
  disabled = false,
  placeholder = "Explore, discover, research...",
}: ChatComposerProps) => {
  const [message, setMessage] = useState('')
  const textareaRef = useRef<HTMLTextAreaElement>(null)

  const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedMessage = message.trim()

    if (!trimmedMessage || disabled) return

    onSend(trimmedMessage)
    setMessage('')

    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto'
    }
  }

  // Send on Enter; allow Shift + Enter to insert a new line.
  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

  // Adjust the textarea height to fit its content, up to the maximum height.
  const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
    setMessage(event.target.value)

    event.target.style.height = 'auto'
    event.target.style.height = `${Math.min(
      event.target.scrollHeight,
      160,
    )}px`
  }

  return (
    <form onSubmit={handleSubmit} className="w-full">
      <div
        className="relative rounded-2xl border-0
          bg-zinc-900 px-3 py-1.5 shadow-none
          outline-none ring-0"
      >
        {/* Message input */}
        <textarea
          ref={textareaRef}
          value={message}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={1}
          disabled={disabled}
          aria-label="Message"
          className="max-h-40 min-h-10 -mx-3 w-[calc(100%+1.5rem)] resize-none
            overflow-y-auto border-0 bg-transparent
            py-2 pl-4 pr-14 text-base leading-6 text-zinc-100 sm:text-sm
            caret-teal-400
            outline-none ring-0! ring-offset-0! shadow-none!
            focus:outline-none! focus:ring-0! focus:ring-offset-0!
            focus:shadow-none! focus-visible:outline-none!
            placeholder:text-zinc-500
            disabled:cursor-not-allowed disabled:opacity-50"
        />

        {/* Send button */}
        <button
          type="submit"
          disabled={disabled || !message.trim()}
          aria-label="Send message"
          title="Send message"
          className="absolute bottom-2.5 right-2.5 flex h-9 w-9
            items-center justify-center rounded-xl bg-teal-500
            text-xl font-bold text-zinc-950
            transition-colors hover:bg-teal-400
            disabled:cursor-not-allowed disabled:bg-zinc-700
            disabled:text-zinc-500"
        >
          ⏶
        </button>
      </div>

      <p className="mt-2 text-center text-xs text-zinc-500">
        Enter to send · Shift + Enter for a new line
      </p>
    </form>
  )
}

export default ChatComposer
