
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
  data: AIServiceResponse & {
    download_action?: DownloadAction | null
  }
}

export interface TestResponseMessage {
  type: 'test_response'
  session_id: string
  conversation_id: string
  data: AIServiceResponse
}

export interface ErrorMessage {
  type: 'error'
  message: string
}

export type WebSocketRequestMessage =
  | ChatRequestMessage
  | TestAnswerMessage

export type FileUploadedMessage = {
    type: 'file_uploaded'
    data: {
        file_id: number
        file_name: string
        domain_id: number
        subdomain_id: number | null
    }
}

export type WebSocketResponseMessage =
  | ChatResponseMessage
  | TestResponseMessage
  | ErrorMessage
  | ChatDeltaMessage
  | RagProgressMessage
  | FileUploadedMessage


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


export interface DownloadAction {
  action: 'download_file'
  download_id: string
  filename: string
}