
// Defines the supported AI response formats.
export type ResponseType = 'standard' | 'content' | 'test'

// Tracks the completion state or outcome of an AI response.
export type ResponseStatus =
  | 'completed'
  | 'awaiting_answer'
  | 'incomplete_configuration'
  | 'insufficient_context'
  | 'evaluating'
  | 'error'

export type ContextOrigin =
  | 'uploaded_material'
  | 'web_research'
  | 'unavailable'

// Represents a source cited in an AI-generated response.
export interface SourceReference {
  title: string
  url: string
  description: string | null
  source_type: 'web' | 'youtube' | 'document' | 'other'
}

// Shared metadata used to explain where test context came from.
export interface RecoveryMetadata {
  recovery_notice?: string | null
  context_origin?: ContextOrigin | null
}

// Defines the data structure for standard text-based AI responses.
export interface StandardData extends RecoveryMetadata {
  text: string
  missing_fields: string[]
  sources: SourceReference[]
}

export interface ContentData {
  title: string
  format: 'markdown'
  content: string
  sources: SourceReference[]
}

export interface TestQuestion {
  text: string
  options: string[]
}

// Contains an individual test question and its position in the test.
export interface TestQuestionData extends RecoveryMetadata {
  question_number: number
  question_count: number | null
  question: TestQuestion
}

export interface TestEvaluation {
  question: string
  user_answer: string
  correct_answer: string
  correct: boolean
  feedback: string
}

// Contains the completed test evaluation, score, and performance summary.
export interface TestResultsData {
  evaluations: TestEvaluation[]
  score: number
  question_count: number
  summary: string
  strengths: string[]
  areas_to_improve: string[]
}

// Defines the common response structure returned by the AI service.
export interface AIServiceResponse {
  type: ResponseType
  status: ResponseStatus
  conversation_id: string
  session_id: string | null
  data: StandardData | ContentData | TestQuestionData | TestResultsData
  metadata?: Record<string, unknown>
}
