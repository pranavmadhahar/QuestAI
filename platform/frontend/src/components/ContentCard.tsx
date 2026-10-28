import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { ContentData } from '../types/AIServiceResponse'

type ContentCardProps = {
  data: ContentData
}

const ContentCard = ({ data }: ContentCardProps) => {
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(data.content)
    } catch (error) {
      console.error('Failed to copy content:', error)
    }
  }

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
  }

  return (
    <article className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-900/60">
      <header className="flex items-center justify-between gap-3 border-b border-zinc-800 px-4 py-3">
        <h3 className="min-w-0 text-sm font-semibold text-zinc-100">
          {data.title}
        </h3>

        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded-md border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white"
          >
            Copy
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="rounded-md border border-zinc-700 px-3 py-1.5 text-xs text-zinc-300 hover:bg-zinc-800 hover:text-white"
          >
            Download
          </button>
        </div>
      </header>

      <div className="break-words px-4 py-4 text-sm leading-7 text-zinc-300 [&_h1]:mb-4 [&_h1]:mt-2 [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-zinc-100 [&_h2]:mb-3 [&_h2]:mt-6 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-zinc-100 [&_h3]:mb-2 [&_h3]:mt-5 [&_h3]:font-semibold [&_h3]:text-zinc-100 [&_p]:mb-3 [&_ul]:mb-4 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-4 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-1 [&_strong]:font-semibold [&_strong]:text-zinc-100 [&_blockquote]:border-l-2 [&_blockquote]:border-zinc-600 [&_blockquote]:pl-4 [&_blockquote]:text-zinc-400 [&_pre]:my-4 [&_pre]:overflow-x-auto [&_pre]:rounded-lg [&_pre]:bg-zinc-950 [&_pre]:p-3 [&_code]:rounded [&_code]:bg-zinc-800 [&_code]:px-1">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.content}</ReactMarkdown>
      </div>

      {data.sources.length > 0 && (
        <footer className="border-t border-zinc-800 px-4 py-3">
          <h4 className="mb-2 text-xs font-medium text-zinc-400">
            Sources
          </h4>

          <ul className="space-y-2">
            {data.sources.map((source, index) => (
              <li key={`${source.url}-${index}`}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-zinc-200 underline decoration-zinc-600 underline-offset-4 hover:text-white"
                >
                  {source.title}
                </a>

                {source.description && (
                  <p className="mt-1 text-xs text-zinc-500">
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
