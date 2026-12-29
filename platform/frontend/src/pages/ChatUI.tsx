import { useCallback, useContext, useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify';
import { Menu } from 'lucide-react'
import axios from 'axios'

import { AppContext } from '../context/AppContextDefinition'

import Sidebar from '../components/Sidebar'
import ChatComposer from '../components/ChatComposer'
import StandardMessage from '../components/StandardMessage'
import ContentCard from '../components/ContentCard'
import TestComponent from '../components/TestComponent'
import type { ConversationMessage } from '../types/ConversationMessage'
import type {
  AIServiceResponse,
} from '../types/AIServiceResponse'

import type {
  ChatRequestMessage,
  ChatResponseMessage,
  TestAnswerMessage,
  TestResponseMessage,
  WebSocketResponseMessage,
} from '../types/WebSocketMessage'

type ChatMessage =
  | { id: string; role: 'user'; content: string }
  | { id: string; role: 'assistant'; response: AIServiceResponse }
  | { id: string; role: 'assistant'; streamingText: string }


/** Main chat interface coordinating conversations, AI responses, and real-time interactions. */
const ChatUI = () => {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState('')
  const [refreshStudyDataKey, setRefreshStudyDataKey] = useState(0)
  const [refreshChatHistoryKey, setRefreshChatHistoryKey] = useState(0)

  const socketRef = useRef<WebSocket | null>(null)
  const conversationIdRef = useRef<string>(crypto.randomUUID())
  const pendingRequestRef = useRef(false)
  const activeTestSessionIdRef = useRef<string | null>(null)
  const activeAssistantMessageIdRef = useRef<string | null>(null)


  const ragProgressRef = useRef(new Map<number, string[]>());

  const context = useContext(AppContext)

  if (!context) {
    throw new Error('ChatUI must be used within AppContextProvider')
  }

  const { backendUrl, isLoggedIn, isGuest, userData } = context

  const firstName = userData?.name?.trim().split(/\s+/)[0];

  const resetPendingRequest = useCallback((errorMessage?: string) => {
    const activeId = activeAssistantMessageIdRef.current

    if (activeId) {
      setMessages((previous) =>
        previous.filter((message) => message.id !== activeId)
      )
    }

    activeAssistantMessageIdRef.current = null
    pendingRequestRef.current = false
    setIsLoading(false)

    if (errorMessage) {
      setError(errorMessage)
    }
  }, [])

  useEffect(() => {
    if (!mobileOpen) return

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false)
      }
    }

    window.addEventListener('keydown', handleEscape)

    return () => {
      window.removeEventListener('keydown', handleEscape)
    }
  }, [mobileOpen])

  // Manage the WebSocket connection, authentication, reconnection, and cleanup.
  useEffect(() => {
    let wsUrl: string

    if (backendUrl) {
      const wsProtocol = backendUrl.startsWith('https') ? 'wss' : 'ws'
      const backendHost = backendUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')

      wsUrl = `${wsProtocol}://${backendHost}/ws`
    } else {
      const wsProtocol = window.location.protocol === 'https:' ? 'wss' : 'ws'

      wsUrl = `${wsProtocol}://${window.location.host}/ws`
    }


    const guestToken = isGuest
      ? sessionStorage.getItem('studyquest_guest_token')
      : null

    const protocols = guestToken
      ? ['questai', `guest.${guestToken}`]
      : ['questai']

    let shouldReconnect = true
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null
    let retryDelay = 1000

    const connectSocket = () => {
      if (!shouldReconnect) return

      const currentSocket = socketRef.current

      // Avoid creating duplicate connections.
      if (
        currentSocket &&
        (currentSocket.readyState === WebSocket.OPEN ||
          currentSocket.readyState === WebSocket.CONNECTING)
      ) {
        return
      }

      const socket = new WebSocket(wsUrl, protocols)
      socketRef.current = socket

      if (reconnectTimer) {
        clearTimeout(reconnectTimer)
        reconnectTimer = null
      }

      socket.onopen = () => {
        console.log('Connected to QuestAI WebSocket')

        retryDelay = 1000

        setError((previous) =>
          previous === 'WebSocket connection error. Please try again.' ||
          previous === 'Connection closed. Your request was interrupted. Please send it again.'
            ? ''
            : previous
        )
      }
      // Route incoming server events to their corresponding chat, test, and upload handlers.
      socket.onmessage = (event: MessageEvent<string>) => {
        let message: WebSocketResponseMessage

        try {
          message = JSON.parse(event.data) as WebSocketResponseMessage
        } catch {
          resetPendingRequest('Received an invalid response from the server.')
          return
        }

        if (message.type === 'error') {
          resetPendingRequest(message.message)
          return
        }

        if (message.type === 'rag_progress') {
          const { file_id, stage, status, message: progressMessage } =
            message.data

          const toastId = `rag-file-${file_id}`
          const isFailure = status === 'failed'
          const isSuccess = stage === 'pipeline' && status === 'completed'

          const progressMessages =
            ragProgressRef.current.get(file_id) ?? []

          progressMessages.push(progressMessage)
          ragProgressRef.current.set(file_id, progressMessages)

          const renderProgress = (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div>
                <div style={{ fontWeight: 600, fontSize: '14px' }}>
                  {message.data.file_name}
                </div>
                <div style={{ fontSize: '12px', color: '#a1a1aa' }}>
                  RAG processing progress
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {progressMessages.map((item, index) => (
                  <div
                    key={index}
                    style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}
                  >
                    <span style={{ minWidth: '20px', color: '#a1a1aa', fontWeight: 600 }}>
                      {index + 1}.
                    </span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          )

          if (!toast.isActive(toastId)) {
            toast.loading(renderProgress, {
              toastId,
              autoClose: false,
            })
          }

          toast.update(toastId, {
            render: renderProgress,
            type: isFailure ? 'error' : isSuccess ? 'success' : 'info',
            isLoading: !isFailure && !isSuccess,
            autoClose: isFailure || isSuccess ? 8000 : false,
          })

          return
        }

        if (message.type === 'file_uploaded') {
          setRefreshStudyDataKey((previous) => previous + 1)
          return
        }

        if (message.type === 'chat_delta') {
          const activeId = activeAssistantMessageIdRef.current

          if (
            !activeId ||
            message.conversation_id !== conversationIdRef.current
          ) {
            return
          }

          setMessages((previous) =>
            previous.map((item) =>
              item.id === activeId &&
              item.role === 'assistant' &&
              'streamingText' in item
                ? {
                    ...item,
                    streamingText: item.streamingText + message.data.text,
                  }
                : item
            )
          )

          return
        }

        if (message.type === 'chat_response') {
          const response: ChatResponseMessage = message

          if (response.conversation_id !== conversationIdRef.current) {
            return
          }

          setRefreshStudyDataKey((previous) => previous + 1)
          setRefreshChatHistoryKey((previous) => previous + 1)

          const aiResponse = response.data

          const downloadAction = response.data.download_action

          if (downloadAction?.action === 'download_file') {
            void axios.get(
              `${backendUrl}/api/studyquest/notes/downloads/${downloadAction.download_id}`,
              {
                withCredentials: true,
                responseType: 'blob',
              },
            ).then(({ data }) => {
              const url = URL.createObjectURL(data)
              const link = document.createElement('a')

              link.href = url
              link.download = downloadAction.filename

              document.body.appendChild(link)
              link.click()
              link.remove()

              window.setTimeout(() => URL.revokeObjectURL(url), 1000)
            }).catch((error) => {
              console.error('Note download failed:', error)
              toast.error('Unable to download note. Please try again.')
            })
          }

          if (
            aiResponse.type === 'test' &&
            aiResponse.status === 'awaiting_answer' &&
            aiResponse.session_id
          ) {
            activeTestSessionIdRef.current = aiResponse.session_id
          }

          const activeId = activeAssistantMessageIdRef.current

          setMessages((previous) => {
            if (!activeId) {
              return [
                ...previous,
                {
                  id: crypto.randomUUID(),
                  role: 'assistant',
                  response: aiResponse,
                },
              ]
            }

            let found = false

            const updated = previous.map((item) => {
              if (item.id !== activeId) return item

              found = true

              return {
                id: activeId,
                role: 'assistant' as const,
                response: aiResponse,
              }
            })

            return found
              ? updated
              : [
                  ...previous,
                  {
                    id: crypto.randomUUID(),
                    role: 'assistant' as const,
                    response: aiResponse,
                  },
                ]
          })

          activeAssistantMessageIdRef.current = null
          setIsLoading(false)
          pendingRequestRef.current = false

          return
        }

        if (message.type === 'test_response') {
          const response: TestResponseMessage = message
          const aiResponse = response.data

          if (response.session_id !== activeTestSessionIdRef.current) {
            resetPendingRequest('Received a response for an unexpected test session.')
            return
          }

          setMessages((previous) => [
            ...previous,
            {
              id: crypto.randomUUID(),
              role: 'assistant',
              response: aiResponse,
            },
          ])

          if (aiResponse.status === 'completed') {
            activeTestSessionIdRef.current = null
          } else {
            activeTestSessionIdRef.current = response.session_id
          }

          setIsLoading(false)
          pendingRequestRef.current = false
          return
        }
      }

      socket.onerror = () => {
        setError('WebSocket connection error. Please try again.')
      }

      socket.onclose = () => {
        const isCurrentSocket = socketRef.current === socket

        if (isCurrentSocket) {
          socketRef.current = null

          if (shouldReconnect && pendingRequestRef.current) {
            resetPendingRequest(
              'Connection closed. Your request was interrupted. Please send it again.'
            )
          }
        }

        if (shouldReconnect && isCurrentSocket) {
          reconnectTimer = setTimeout(() => {
            connectSocket()
          }, retryDelay)

          retryDelay = Math.min(retryDelay * 2, 10000)
        }
      }
    }

    const handlePageVisible = () => {
      if (document.visibilityState === 'visible') {
        connectSocket()
      }
    }

    // Initial connection.
    connectSocket()

    // Recheck connection when returning to the tab.
    document.addEventListener('visibilitychange', handlePageVisible)
    window.addEventListener('pageshow', connectSocket)

    return () => {
      shouldReconnect = false

      document.removeEventListener('visibilitychange', handlePageVisible)
      window.removeEventListener('pageshow', connectSocket)

      if (reconnectTimer) {
        clearTimeout(reconnectTimer)
      }

      const socket = socketRef.current
      socketRef.current = null

      if (socket) {
        socket.close()
      }
    }
  }, [backendUrl, isGuest, resetPendingRequest])


  // Load a saved conversation and restore its messages as the active chat.
  const handleSelectConversation = async (conversationId: string) => {
    if (pendingRequestRef.current) return

    // Guests do not have saved conversations.
    if (!isLoggedIn && !isGuest) return

    try {
      setError('')
      setIsLoading(true)

      const { data } = await axios.get(
        `${backendUrl}/api/studyquest/chat/history/${conversationId}`,
        { withCredentials: true },
      )

      const history: ConversationMessage[] = data.messages ?? []

      // Restore the selected conversation as the active one.
      conversationIdRef.current = conversationId
      activeTestSessionIdRef.current = null
      activeAssistantMessageIdRef.current = null

      setMessages(
        history.map((message) => {
          if (message.role === 'user') {
            return {
              id: String(message.id),
              role: 'user' as const,
              content: message.content ?? '',
            }
          }

          if (!message.response) {
            throw new Error('An assistant message is missing its response.')
          }

          return {
            id: String(message.id),
            role: 'assistant' as const,
            response: message.response,
          }
        }),
      )
    } catch (error) {
      console.error('Failed to load conversation:', error)
      setError('Unable to load this conversation.')
    } finally {
      setIsLoading(false)
    }
  }



  const handleDeleteConversation = async (conversationId: string) => {
    if (pendingRequestRef.current) {
      setError('Wait for the current response to finish before deleting a chat.')
      throw new Error('A chat request is still in progress.')
    }

    await axios.delete(
      `${backendUrl}/api/studyquest/chat/${conversationId}`,
      { withCredentials: true },
    )

    // Reset ChatUI only when the active conversation was deleted.
    if (conversationIdRef.current === conversationId) {
      conversationIdRef.current = crypto.randomUUID()
      activeTestSessionIdRef.current = null
      activeAssistantMessageIdRef.current = null
      setMessages([])
      setError('')
    }
  }
  // Send a chat request and create placeholders for the user and streaming assistant messages.
  const handleSend = (query: string) => {
    const socket = socketRef.current

    if (
      !socket ||
      socket.readyState !== WebSocket.OPEN ||
      pendingRequestRef.current
    ) {
      setError('Chat is connecting or busy. Please try again shortly.')
      return
    }

    const message: ChatRequestMessage = {
      type: 'chat',
      query,
      conversation_id: conversationIdRef.current,
    }

    const assistantMessageId = crypto.randomUUID()

    activeAssistantMessageIdRef.current = assistantMessageId

    setMessages((previous) => [
      ...previous,
      { id: crypto.randomUUID(), role: 'user', content: query },
      {
        id: assistantMessageId,
        role: 'assistant',
        streamingText: '',
      },
    ])

    setError('')
    setIsLoading(true)
    pendingRequestRef.current = true
    try {
      socket.send(JSON.stringify(message))
    } catch {
      resetPendingRequest('Unable to send your message. Please try again.')
    }
  }

  const handleExploreQuestAI = () => {
    handleSend(
      'Introduce me to QuestAI. Explain its capabilities, how I can ' +
      'use them, and guide me through getting started.'
    )
  }

  const handleNewChat = () => {
  // Avoid abandoning an in-flight request or test answer.
    if (pendingRequestRef.current) return

    conversationIdRef.current = crypto.randomUUID()
    activeTestSessionIdRef.current = null
    activeAssistantMessageIdRef.current = null

    setMessages([])
    setError('')
    setIsLoading(false)
  }
  // Validate the active test session and send the user's answer through the WebSocket.
  const handleTestAnswer = (sessionId: string, answer: string, conversationId: string) => {

    if (
      !activeTestSessionIdRef.current ||
      sessionId !== activeTestSessionIdRef.current
    ) {
      setError('This test session is no longer active.')
      return
    }

    const socket = socketRef.current

    if (
      !socket ||
      socket.readyState !== WebSocket.OPEN ||
      pendingRequestRef.current
    ) {
      setError('Chat is connecting or busy. Please try again shortly.')
      return
    }

    const message: TestAnswerMessage = {
      type: 'test_answer',
      session_id: sessionId,
      conversation_id: conversationId,
      answer
    }

    setError('')
    setIsLoading(true)
    pendingRequestRef.current = true
    try {
      socket.send(JSON.stringify(message))
    } catch {
      resetPendingRequest('Unable to send your message. Please try again.')
    }
  }
  // Render each AI response type using its corresponding message component.
  const renderResponse = (response: AIServiceResponse) => {
    if (response.type === 'standard') {
      if (!('text' in response.data)) {
        return <p className="text-sm text-red-400">Unexpected standard response format.</p>
      }

      return <StandardMessage data={response.data} />
    }

    if (response.type === 'content') {
      if (!('content' in response.data)) {
        return <p className="text-sm text-red-400">Unexpected content response format.</p>
      }

      return <ContentCard data={response.data} />
    }

    if ('question' in response.data) {
      return (
        <>
          {response.data.question_number === 1 &&
            response.data.recovery_notice && (
              <div className="mb-3 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm text-zinc-300">
                <p className="mb-1 font-medium text-zinc-100">
                  About this test
                </p>
                <p>{response.data.recovery_notice}</p>
              </div>
            )}

          <TestComponent
            question={response.data}
            status={
              response.status === 'evaluating'
                ? 'evaluating'
                : 'awaiting_answer'
            }
            onSubmitAnswer={(answer) => {
              if (response.session_id) {
                handleTestAnswer(
                  response.session_id,
                  answer,
                  response.conversation_id,
                )
              } else {
                setError('Missing test session ID.')
              }
            }}
            isSubmitting={isLoading}
          />
        </>
      )
    }

    if ('evaluations' in response.data) {
      return (
        <TestComponent
          results={response.data}
          status="completed"
          onSubmitAnswer={() => {}}
        />
      )
    }

    return <p className="text-sm text-red-400">Unsupported response format.</p>
  }
  // Render the sidebar, conversation history, and message composer.
  
  return (
    <div className="flex h-dvh overflow-hidden bg-zinc-950">
      <Sidebar
        collapsed={collapsed && !mobileOpen}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
        onToggle={() => setCollapsed((previous) => !previous)}
        onNewChat={handleNewChat}
        onSelectConversation={handleSelectConversation}
        onDeleteConversation={handleDeleteConversation}
        onExploreQuestAI={handleExploreQuestAI}
        refreshStudyDataKey={refreshStudyDataKey}
        refreshChatHistoryKey={refreshChatHistoryKey}
      />

      <main
        className={`flex min-h-0 min-w-0 flex-1 flex-col transition-[margin-left] duration-200 ${
          collapsed ? 'lg:ml-[68px]' : 'lg:ml-[260px]'
        }`}
      >
        {/* Mobile header */}
        <header className="flex h-14 shrink-0 items-center gap-3 border-b border-zinc-800 px-3 lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={mobileOpen}
            aria-controls="questai-sidebar"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-zinc-300 hover:bg-zinc-800"
          >
            <Menu size={22} />
          </button>

          <span className="shrink-0 font-orbitron text-lg font-semibold">
            <span className="text-zinc-50">Quest</span>
            <span className="text-teal-300">AI</span>
          </span>
        </header>

        {/* Conversation area */}
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-3 py-4 sm:p-4 lg:p-6">
          {messages.length === 0 ? (
            <div className="flex min-h-full flex-col items-center justify-center px-4 text-center">
              <p className="text-base font-medium text-zinc-100 sm:text-lg">
                {isGuest ? 'Your' : 'Your next'}{' '}
                <span className="font-orbitron text-teal-400">Quest</span>
                {' begins here'}
                {!isGuest && firstName ? `, ${firstName}` : ''}.
              </p>

              <h1 className="mt-4 text-2xl font-medium tracking-tight text-zinc-100 sm:text-3xl">
                Where will your curiosity take you?
              </h1>

              <p className="mt-3 text-base text-zinc-100 sm:text-lg">
                Every <span className="font-orbitron text-teal-400">Quest</span> leads somewhere...
              </p>

              <p className="mt-4 max-w-md text-sm leading-7 text-zinc-400">
                Ask a question, explore an idea, or bring something you're learning.
                Let's discover it together.
              </p>
            </div>
          ) : (
            messages.map((message) => (
              <div
                key={message.id}
                className={`mx-auto w-full max-w-3xl min-w-0 ${
                  message.role === 'user' ? 'text-right' : 'text-left'
                }`}
              >
                <span className="mb-1 block text-xs text-zinc-500">
                  {message.role === 'user' ? 'You' : 'Assistant'}
                </span>

                {message.role === 'user' ? (
                  <p className="break-words whitespace-pre-wrap text-sm leading-6 text-zinc-100">
                    {message.content}
                  </p>
                ) : 'response' in message ? (
                  renderResponse(message.response)
                ) : (
                  <p className="break-words whitespace-pre-wrap text-sm leading-6 text-zinc-100">
                    {message.streamingText || (
                      <span className="text-zinc-500">Thinking...</span>
                    )}
                  </p>
                )}
              </div>
            ))
          )}

          {isLoading &&
            !messages.some(
              (message) =>
                message.role === 'assistant' &&
                'streamingText' in message,
            ) && (
              <p className="mx-auto max-w-3xl text-sm text-zinc-500">
                Thinking...
              </p>
            )}

          {error && (
            <p className="mx-auto max-w-3xl break-words text-sm text-red-400">
              {error}
            </p>
          )}
        </div>

        {/* Message composer */}
        <div className="shrink-0 border-t border-zinc-900 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:p-4">
          <div className="mx-auto w-full max-w-3xl">
            <ChatComposer onSend={handleSend} disabled={isLoading} />
          </div>
        </div>
      </main>
    </div>
  )

}

export default ChatUI