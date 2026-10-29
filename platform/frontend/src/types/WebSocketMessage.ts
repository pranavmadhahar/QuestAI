
import type { AIServiceResponse } from './AIServiceResponse'

export interface ChatRequestMessage {
  type: 'chat'
  query: string
  conversation_id: string
}

export interface TestAnswerMessage {
  type: 'test_answer'
  session_id: string
  answer: string
  conversation_id: string
}

export interface ChatResponseMessage {
  type: 'chat_response'
  conversation_id: string
  data: AIServiceResponse
}

export interface TestResponseMessage {
  type: 'test_response'
  session_id: string
  data: AIServiceResponse
}

export interface ErrorMessage {
  type: 'error'
  message: string
}

export type WebSocketRequestMessage =
  | ChatRequestMessage
  | TestAnswerMessage

export type WebSocketResponseMessage =
  | ChatResponseMessage
  | TestResponseMessage
  | ErrorMessage
  | ChatDeltaMessage
  | RagProgressMessage


export type ChatDeltaMessage = {
  type: 'chat_delta'
  conversation_id: string
  data: {
    text: string
  }
}

export interface RagProgressMessage {
  type: 'rag_progress'
  data: {
    file_id: number
    stage: string
    status: 'started' | 'completed' | 'failed'
    message: string
  }
}