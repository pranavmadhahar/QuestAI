
import { useState } from 'react'

type ContentCardProps = {
  title?: string
  content: string
  filename?: string
}

const ContentCard = ({
  title = 'Selected Content',
  content,
  filename = 'questai-content.txt',
}: ContentCardProps) => {
  const [copied, setCopied] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setCopied(true)
    } catch (error) {
      console.error('Failed to copy content:', error)
    }
  }

  const handleDownload = () => {
    const blob = new Blob([content], {
      type: 'text/plain;charset=utf-8',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = filename
    link.click()

    URL.revokeObjectURL(url)
  }

  return (
    <div className="w-full rounded-xl border border-zinc-700
      bg-zinc-900 p-4 transition-colors">

      {/* Card header */}
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="min-w-0 truncate text-xs font-semibold
          uppercase tracking-wider text-zinc-400">
          {title}
        </h3>

        {/* Actions */}
        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? 'Content copied' : 'Copy content'}
            title={copied ? 'Copied!' : 'Copy content'}
            className="flex h-8 w-8 items-center justify-center
              rounded-lg text-zinc-400 transition-colors
              hover:bg-zinc-800 hover:text-teal-300
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-teal-500"
          >
            {copied ? (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <path d="m5 12 4 4L19 6" />
              </svg>
            ) : (
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <rect x="8" y="8" width="12" height="12" rx="2" />
                <path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3" />
              </svg>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownload}
            aria-label="Download content"
            title="Download as text file"
            className="flex h-8 w-8 items-center justify-center
              rounded-lg text-zinc-400 transition-colors
              hover:bg-zinc-800 hover:text-teal-300
              focus-visible:outline-none focus-visible:ring-2
              focus-visible:ring-teal-500"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              className="h-4 w-4"
              aria-hidden="true"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <path d="m7 10 5 5 5-5M12 15V3" />
            </svg>
          </button>
        </div>
      </div>

      {/* Selected content */}
      <div className="whitespace-pre-wrap break-words text-sm
        leading-6 text-zinc-100">
        {content}
      </div>

      {/* Footer */}
      <div className="mt-3 border-t border-zinc-700 pt-3">
        <p className="text-xs text-zinc-500">
          Copy or download this content
        </p>
      </div>
    </div>
  )
}

export default ContentCard