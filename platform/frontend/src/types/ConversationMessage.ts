
import type { AIServiceResponse } from './AIServiceResponse'

export interface ConversationMessage {
  id: string | number
  conversation_id: string
  role: 'user' | 'assistant'
  content: string | null
  response: AIServiceResponse | null
  created_at: string
}
