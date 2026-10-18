import { useContext, useState } from 'react'
import axios from 'axios'
import Sidebar from '../components/Sidebar'
import ChatComposer from '../components/ChatComposer'
import { AppContext } from '../context/AppContext'

type Message = {
  role: 'user' | 'assistant'
  content: string
}

const ChatUI = () => {
  const [collapsed, setCollapsed] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')

  const context = useContext(AppContext)

  if (!context) {
    throw new Error('ChatUI must be used within AppContextProvider')
  }

  const { backendUrl } = context

  const handleSend = async (query: string) => {
    setMessages((prev) => [
      ...prev,
      { role: 'user', content: query },
    ])

    setIsLoading(true)
    setError('')

    try {
      const response = await axios.post(
        `${backendUrl}/api/studyquest/chat`,
        { query },
        { withCredentials: true },
      )

      const data = response.data

      const answer =
        data?.result ??
        data?.answer ??
        data?.response ??
        data?.output

      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content:
            typeof answer === 'string'
              ? answer
              : JSON.stringify(data, null, 2),
        },
      ])
    } catch (err) {
      console.error('Chat request failed:', err)
      setError('Failed to get a response. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-zinc-950">
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((prev) => !prev)}
      />

      <main
        className={`flex min-w-0 flex-1 flex-col transition-[margin-left] duration-200 ${
          collapsed ? 'ml-[68px]' : 'ml-[260px]'
        }`}
      >
        <div className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`mx-auto max-w-3xl whitespace-pre-wrap text-sm ${
                message.role === 'user'
                  ? 'text-right text-zinc-100'
                  : 'text-left text-zinc-300'
              }`}
            >
              <span className="mb-1 block text-xs text-zinc-500">
                {message.role === 'user' ? 'You' : 'Assistant'}
              </span>

              {message.content}
            </div>
          ))}

          {isLoading && (
            <p className="mx-auto max-w-3xl text-sm text-zinc-500">
              Thinking...
            </p>
          )}

          {error && (
            <p className="mx-auto max-w-3xl text-sm text-red-400">
              {error}
            </p>
          )}
        </div>

        <div className="shrink-0 p-4">
          <div className="mx-auto w-full max-w-3xl">
            <ChatComposer
              onSend={handleSend}
              disabled={isLoading}
            />
          </div>
        </div>
      </main>
    </div>
  )
}

export default ChatUI
