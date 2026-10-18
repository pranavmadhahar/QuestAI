import {
  useState,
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

const ChatComposer = ({
  onSend,
  onAttach,
  disabled = false,
  placeholder = 'Ask anything about your studies...',
}: ChatComposerProps) => {
  const [message, setMessage] = useState('')

const handleSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
  event.preventDefault()

  const trimmedMessage = message.trim()

  if (!trimmedMessage || disabled) return

  onSend(trimmedMessage)
  setMessage('')
}

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      event.currentTarget.form?.requestSubmit()
    }
  }

const handleChange = (event: ChangeEvent<HTMLTextAreaElement>) => {
  setMessage(event.target.value)

  event.target.style.height = 'auto'
  event.target.style.height = `${Math.min(
    event.target.scrollHeight,
    160,
  )}px`
}
  return (
    <form
      onSubmit={handleSubmit}
      className="w-full"
    >
      <div
        className="flex items-end gap-2 rounded-2xl border border-zinc-700
         bg-zinc-900 px-3 py-3 shadow-lg transition-colors
          focus-within:border-zinc-500"
      >
        {/* Optional attachment action */}
        {onAttach && (
          <button
            type="button"
            onClick={onAttach}
            disabled={disabled}
            aria-label="Attach a file"
            title="Attach a file"
            className="flex h-9 w-9 shrink-0 items-center
              justify-center rounded-xl text-xl text-zinc-400
              hover:bg-zinc-800 hover:text-zinc-100
              disabled:cursor-not-allowed disabled:opacity-40"
          >
            +
          </button>
        )}

        {/* Message input */}
        <textarea
          value={message}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={1}
          disabled={disabled}
          aria-label="Message"
          className="max-h-40 min-h-9 flex-1 resize-none 
          overflow-y-auto border-0 bg-transparent py-2 
          text-sm leading-5 text-zinc-100 
          !outline-none !ring-0 !ring-offset-0 !shadow-none 
          focus:!outline-none focus:!ring-0 focus:!ring-offset-0 
          focus:!shadow-none focus-visible:!outline-none placeholder:text-zinc-500 
          disabled:cursor-not-allowed disabled:opacity-50" 
          />


        

        {/* Send button */}
        <button
          type="submit"
          disabled={disabled || !message.trim()}
          aria-label="Send message"
          title="Send message"
          className="flex h-9 w-9 shrink-0 items-center
            justify-center rounded-xl bg-teal-500
            text-lg font-semibold text-zinc-950
            transition-colors hover:bg-teal-400
            disabled:cursor-not-allowed disabled:bg-zinc-700
            disabled:text-zinc-500"
        >
          ↑
        </button>
      </div>

      <p className="mt-2 text-center text-xs text-zinc-500">
        Enter to send · Shift + Enter for a new line
      </p>
    </form>
  )
}

export default ChatComposer
