
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { StandardData } from '../types/AIServiceResponse'

type StandardMessageProps = {
  data: StandardData
}

/** Displays standard AI responses with copy and source-reference actions. */
const StandardMessage = ({ data }: StandardMessageProps) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(data.text)
      setCopied(true)
    } catch (error) {
      console.error('Failed to copy message:', error)
    }
  }

  return (
    <div className="space-y-3 text-sm text-zinc-300">
      {/* Message actions */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleCopy}
          title={copied ? 'Copied' : 'Copy message'}
          aria-label={copied ? 'Message copied' : 'Copy message'}
          className="flex h-8 w-8 items-center justify-center rounded-lg
            border border-zinc-700 bg-zinc-900 text-zinc-400
            transition-colors hover:border-teal-500/40
            hover:bg-zinc-800 hover:text-teal-300"
        >
          {copied ? (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-4 w-4 text-teal-300"
            >
              <path d="m5 12 4 4L19 6" />
            </svg>
          ) : (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-4 w-4"
            >
              <rect x="8" y="8" width="13" height="13" rx="2" />
              <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
            </svg>
          )}
        </button>
      </div>

      {/* Message content */}
      <div
        className="break-words leading-7
          [&_h1]:mb-3 [&_h1]:mt-2 [&_h1]:text-xl
          [&_h1]:font-bold [&_h1]:text-zinc-100

          [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-lg
          [&_h2]:font-semibold [&_h2]:text-zinc-100

          [&_h3]:mb-2 [&_h3]:mt-4
          [&_h3]:font-semibold [&_h3]:text-zinc-100

          [&_p]:mb-3
          [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6
          [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6
          [&_li]:mb-1

          [&_strong]:font-semibold [&_strong]:text-zinc-100

          [&_blockquote]:border-l-2
          [&_blockquote]:border-teal-500/50
          [&_blockquote]:pl-4 [&_blockquote]:text-zinc-400

          [&_a]:text-teal-300
          [&_a]:underline [&_a]:underline-offset-4
          [&_a]:decoration-teal-500/40
          [&_a:hover]:text-teal-200"
      >
        {/* Render the response as Markdown with GitHub Flavored Markdown support. */}
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {data.text}
        </ReactMarkdown>
      </div>

      {/* Sources */}
      {data.sources.length > 0 && (
        <div className="space-y-2 border-t border-zinc-800 pt-3">
          <h4 className="text-xs font-medium text-zinc-400">
            Sources
          </h4>

          <ul className="space-y-2">
            {data.sources.map((source, index) => (
              <li key={`${source.url}-${index}`}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-zinc-200
                    underline decoration-zinc-600 underline-offset-4
                    transition-colors hover:text-teal-300"
                >
                  {source.title}
                </a>

                {source.description && (
                  <p className="mt-1 text-xs leading-5 text-zinc-500">
                    {source.description}
                  </p>
                )}

                <span className="mt-1 block text-xs capitalize text-zinc-500">
                  {source.source_type}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

export default StandardMessage
