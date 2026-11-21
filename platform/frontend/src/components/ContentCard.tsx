
import { useState } from 'react'
import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { ContentData } from '../types/AIServiceResponse'

type ContentCardProps = {
  data: ContentData
}

/** Displays structured Markdown content with copy, download, and source actions. */
const ContentCard = ({ data }: ContentCardProps) => {
  const [copied, setCopied] = useState(false)
  const [downloaded, setDownloaded] = useState(false)

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(data.content)
      setCopied(true)
    } catch (error) {
      console.error('Failed to copy content:', error)
    }
  }

  // Export the content as a downloadable Markdown file.
  const handleDownload = () => {
    const blob = new Blob([data.content], {
      type: 'text/markdown;charset=utf-8',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = 'questai-content.md'
    link.click()

    URL.revokeObjectURL(url)
    setDownloaded(true)
  }

  return (
    <article className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/60">
      <header className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3">
        <h3 className="min-w-0 text-base font-semibold text-zinc-100">
          {data.title}
        </h3>

        <div className="flex shrink-0 items-center gap-2">
          {/* Copy button */}
          <button
            type="button"
            onClick={handleCopy}
            title={copied ? 'Copied' : 'Copy content'}
            aria-label={copied ? 'Content copied' : 'Copy content'}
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

          {/* Download button */}
          <button
            type="button"
            onClick={handleDownload}
            title={downloaded ? 'Downloaded' : 'Download Markdown'}
            aria-label={downloaded ? 'Content downloaded' : 'Download Markdown'}
            className="flex h-8 w-8 items-center justify-center rounded-lg
              border border-zinc-700 bg-zinc-900 text-zinc-400
              transition-colors hover:border-teal-500/40
              hover:bg-zinc-800 hover:text-teal-300"
          >
            {downloaded ? (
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
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <path d="m7 10 5 5 5-5" />
                <path d="M12 15V3" />
              </svg>
            )}
          </button>
        </div>
      </header>

      {/* Render Markdown content with GitHub Flavored Markdown support. */}
      <div
        className="break-words px-4 py-5 text-[17px] leading-7 text-zinc-300
          [&_h1]:mb-4 [&_h1]:mt-2 [&_h1]:text-2xl
          [&_h1]:font-bold [&_h1]:text-zinc-100

          [&_h2]:mb-3 [&_h2]:mt-6 [&_h2]:text-xl
          [&_h2]:font-semibold [&_h2]:text-zinc-100

          [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:text-lg
          [&_h3]:font-semibold [&_h3]:text-zinc-100

          [&_p]:mb-4
          [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6
          [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6
          [&_li]:mb-1

          [&_strong]:font-semibold [&_strong]:text-zinc-100

          [&_blockquote]:my-4 [&_blockquote]:border-l-2
          [&_blockquote]:border-teal-500/50
          [&_blockquote]:pl-4 [&_blockquote]:text-zinc-400

          [&_pre]:my-4 [&_pre]:overflow-x-auto
          [&_pre]:rounded-lg [&_pre]:border
          [&_pre]:border-zinc-800 [&_pre]:bg-zinc-950
          [&_pre]:p-4

          [&_code]:rounded [&_code]:bg-zinc-800
          [&_code]:px-1.5 [&_code]:py-0.5
          [&_code]:text-sm [&_code]:text-teal-200

          [&_pre_code]:bg-transparent
          [&_pre_code]:p-0 [&_pre_code]:text-zinc-300

          [&_table]:my-4 [&_table]:w-full
          [&_table]:border-collapse [&_table]:text-sm
          [&_th]:border [&_th]:border-zinc-700
          [&_th]:bg-zinc-800 [&_th]:px-3 [&_th]:py-2
          [&_th]:text-left [&_th]:font-semibold
          [&_th]:text-zinc-100
          [&_td]:border [&_td]:border-zinc-800
          [&_td]:px-3 [&_td]:py-2

          [&_a]:text-teal-300
          [&_a]:underline [&_a]:underline-offset-4
          [&_a]:decoration-teal-500/40
          [&_a:hover]:text-teal-200"
      >
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {data.content}
        </ReactMarkdown>
      </div>

      {data.sources.length > 0 && (
        <footer className="border-t border-zinc-800 px-4 py-3">
          <h4 className="mb-3 text-sm font-semibold text-zinc-400">
            Sources
          </h4>

          <ul className="space-y-3">
            {data.sources.map((source, index) => (
              <li key={`${source.url}-${index}`}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-zinc-200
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
              </li>
            ))}
          </ul>
        </footer>
      )}
    </article>
  )
}

export default ContentCard
