
import type { AIServiceResponse } from './AIServiceResponse'

// Represents a chat request sent to the backend.
export interface ChatRequestMessage {
  type: 'chat'
  query: string
  conversation_id: string
}

// Represents a user's answer submitted for an active test session.
export interface TestAnswerMessage {
  type: 'test_answer'
  session_id: string
  answer: string
  conversation_id: string
}

// Represents a completed chat response, including an optional download action.
export interface ChatResponseMessage {
  type: 'chat_response'
  conversation_id: string
  data: AIServiceResponse & {
    download_action?: DownloadAction | null
  }
}

// Represents a response associated with a test session.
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

// Defines the message types the frontend can send through the WebSocket.
export type WebSocketRequestMessage =
  | ChatRequestMessage
  | TestAnswerMessage

// Notifies the frontend that a file has been uploaded successfully.
export type FileUploadedMessage = {
    type: 'file_uploaded'
    data: {
        file_id: number
        file_name: string
        domain_id: number
        subdomain_id: number | null
    }
}

// Defines the message types the frontend can receive through the WebSocket.
export type WebSocketResponseMessage =
  | ChatResponseMessage
  | TestResponseMessage
  | ErrorMessage
  | ChatDeltaMessage
  | RagProgressMessage
  | FileUploadedMessage

// Carries incremental text updates during a streamed AI response.
export type ChatDeltaMessage = {
  type: 'chat_delta'
  conversation_id: string
  data: {
    text: string
  }
}

// Reports the processing progress of an uploaded file through the RAG pipeline.
export interface RagProgressMessage {
  type: 'rag_progress'
  data: {
    file_id: number
    file_name: string
    stage: string
    status: 'started' | 'completed' | 'failed'
    message: string
  }
}

// Describes a file download action requested by the AI service.
export interface DownloadAction {
  action: 'download_file'
  download_id: string
  filename: string
}