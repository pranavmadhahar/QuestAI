import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { StandardData } from '../types/AIServiceResponse'

type StandardMessageProps = {
  data: StandardData
}

const StandardMessage = ({ data }: StandardMessageProps) => {
  return (
    <div className="space-y-3 text-sm text-zinc-300">
      <div className="break-words leading-7 [&_h1]:mb-3 [&_h1]:mt-2 [&_h1]:text-xl [&_h1]:font-bold [&_h1]:text-zinc-100 [&_h2]:mb-2 [&_h2]:mt-4 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-zinc-100 [&_h3]:mb-2 [&_h3]:mt-4 [&_h3]:font-semibold [&_h3]:text-zinc-100 [&_p]:mb-3 [&_ul]:mb-3 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:mb-3 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:mb-1 [&_strong]:font-semibold [&_strong]:text-zinc-100 [&_blockquote]:border-l-2 [&_blockquote]:border-zinc-600 [&_blockquote]:pl-4 [&_blockquote]:text-zinc-400 [&_a]:underline [&_a]:underline-offset-4">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {data.text}
        </ReactMarkdown>
      </div>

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
                  className="text-sm text-zinc-200 underline decoration-zinc-600 underline-offset-4 hover:text-white"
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