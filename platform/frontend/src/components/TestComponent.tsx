
import { useEffect, useState } from 'react'
import type {
  TestQuestionData,
  TestResultsData,
} from '../types/AIServiceResponse'

type TestComponentProps = {
  question?: TestQuestionData
  results?: TestResultsData
  status: 'awaiting_answer' | 'evaluating' | 'completed'
  onSubmitAnswer: (answer: string) => void
  isSubmitting?: boolean
}

/** Displays test questions, handles answer submission, and presents evaluation results. */
const TestComponent = ({
  question,
  results,
  status,
  onSubmitAnswer,
  isSubmitting = false,
}: TestComponentProps) => {
  const [answer, setAnswer] = useState('')

  // Reset the selected answer whenever a new question is received.
  useEffect(() => {
    setAnswer('')
  }, [question?.question_number])

  // Submit the trimmed answer only when submission is allowed.
  const handleSubmit = () => {
    if (!answer.trim() || isSubmitting) return
    onSubmitAnswer(answer.trim())
  }

  // Test results
  if (results) {
    return (
      <section className="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold text-zinc-100">
              Test Results
            </h3>

            <p className="mt-1 text-sm text-zinc-400">
              {results.question_count} questions completed
            </p>
          </div>

          <div className="rounded-lg border border-teal-500/20 bg-teal-500/10 px-4 py-2 text-right">
            <p className="text-2xl font-semibold text-teal-300">
              {results.score}
            </p>
            <p className="text-xs text-zinc-400">Points</p>
          </div>
        </div>

        <div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
          <p className="text-sm leading-6 text-zinc-300">
            {results.summary}
          </p>
        </div>

        {/* Question evaluations */}
        <div className="space-y-3">
          <h4 className="text-sm font-semibold text-zinc-200">
            Question Review
          </h4>

          {results.evaluations.map((evaluation, index) => (
            <article
              key={`${index}-${evaluation.question}`}
              className="space-y-3 rounded-lg border border-zinc-800 bg-zinc-950/40 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <h4 className="text-sm font-medium leading-6 text-zinc-100">
                  {index + 1}. {evaluation.question}
                </h4>

                <span
                  className={`shrink-0 rounded-md px-2 py-1 text-xs font-medium ${
                    evaluation.correct
                      ? 'border border-emerald-500/20 bg-emerald-500/10 text-emerald-400'
                      : 'border border-red-500/20 bg-red-500/10 text-red-400'
                  }`}
                >
                  {evaluation.correct ? 'Correct' : 'Incorrect'}
                </span>
              </div>

              <div className="space-y-2">
                <p className="text-sm text-zinc-400">
                  <span className="font-medium text-zinc-300">
                    Your answer:
                  </span>{' '}
                  {evaluation.user_answer}
                </p>

                {!evaluation.correct && (
                  <p className="text-sm text-zinc-400">
                    <span className="font-medium text-teal-300">
                      Correct answer:
                    </span>{' '}
                    {evaluation.correct_answer}
                  </p>
                )}
              </div>

              <div className="border-t border-zinc-800 pt-3">
                <p className="text-sm leading-6 text-zinc-400">
                  {evaluation.feedback}
                </p>
              </div>
            </article>
          ))}
        </div>

        {/* Strengths and improvement areas */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-emerald-500/15 bg-emerald-500/5 p-4">
            <h4 className="mb-3 text-sm font-semibold text-emerald-400">
              Strengths
            </h4>

            {results.strengths.length > 0 ? (
              <ul className="list-inside list-disc space-y-2 text-sm leading-6 text-zinc-400 marker:text-emerald-400">
                {results.strengths.map((strength, index) => (
                  <li key={`${index}-${strength}`}>{strength}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-zinc-500">
                No strengths listed.
              </p>
            )}
          </div>

          <div className="rounded-lg border border-teal-500/15 bg-teal-500/5 p-4">
            <h4 className="mb-3 text-sm font-semibold text-teal-300">
              Areas to Improve
            </h4>

            {results.areas_to_improve.length > 0 ? (
              <ul className="list-inside list-disc space-y-2 text-sm leading-6 text-zinc-400 marker:text-teal-400">
                {results.areas_to_improve.map((area, index) => (
                  <li key={`${index}-${area}`}>{area}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-zinc-500">
                No improvement areas listed.
              </p>
            )}
          </div>
        </div>
      </section>
    )
  }

  // No question available
  if (!question) {
    return (
      <p className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-4 text-sm text-zinc-500">
        No test question to display.
      </p>
    )
  }

  const totalQuestions = question.question_count

  return (
    <section className="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      {/* Header */}
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-zinc-100">
          Test in Progress
        </h3>

        <span className="rounded-md border border-zinc-700 bg-zinc-800/60 px-2.5 py-1 text-xs font-medium text-zinc-300">
          Question {question.question_number}
          {totalQuestions != null ? ` of ${totalQuestions}` : ''}
        </span>
      </div>

      {/* Progress bar */}
      {totalQuestions != null && totalQuestions > 0 && (
        <div
          className="h-1.5 overflow-hidden rounded-full bg-zinc-800"
          role="progressbar"
          aria-label="Test progress"
          aria-valuemin={0}
          aria-valuemax={totalQuestions}
          aria-valuenow={Math.min(question.question_number, totalQuestions)}
        >
          <div
            className="h-full rounded-full bg-teal-400 transition-all duration-300"
            style={{
              width: `${Math.min(
                (question.question_number / totalQuestions) * 100,
                100,
              )}%`,
            }}
          />
        </div>
      )}

      {/* Question */}
      <div className="rounded-lg border border-zinc-800 bg-zinc-950/50 p-4">
        <h4 className="text-base font-medium leading-7 text-zinc-100">
          {question.question.text}
        </h4>
      </div>

      {/* Answer options */}
      {question.question.options.length > 0 ? (
        <div className="space-y-2">
          {question.question.options.map((option, index) => (
            <button
              key={`${index}-${option}`}
              type="button"
              disabled={status !== 'awaiting_answer' || isSubmitting}
              onClick={() => setAnswer(option)}
              aria-pressed={answer === option}
              className={`w-full rounded-lg border bg-transparent px-4 py-3
                text-left text-sm leading-6 transition-colors
                disabled:cursor-not-allowed disabled:opacity-60 ${
                  answer === option
                    ? 'border-teal-400/60 bg-teal-400/10 text-teal-200'
                    : 'border-zinc-700 text-zinc-300 hover:border-teal-400/40 hover:bg-teal-400/5'
              }`}
            >
              <span className="flex items-center gap-3">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-medium ${
                    answer === option
                      ? 'border-teal-500/50 bg-teal-500/20 text-teal-300'
                      : 'border-zinc-700 bg-zinc-800 text-zinc-400'
                  }`}
                >
                  {String.fromCharCode(65 + index)}
                </span>

                {option}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <textarea
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          disabled={status !== 'awaiting_answer' || isSubmitting}
          placeholder="Write your answer..."
          aria-label="Your answer"
          rows={4}
          className="w-full resize-y rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-3 text-sm leading-6 text-zinc-100 outline-none placeholder:text-zinc-600 transition-colors focus:border-teal-500/50 disabled:cursor-not-allowed disabled:opacity-60"
        />
      )}

      {/* Evaluating status */}
      {status === 'evaluating' && (
        <div
          className="flex items-center gap-2 text-sm text-teal-300"
          role="status"
        >
          <span className="h-2 w-2 animate-pulse rounded-full bg-teal-400" />
          Evaluating your answer...
        </div>
      )}

      {/* Submit */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={
            !answer.trim() ||
            status !== 'awaiting_answer' ||
            isSubmitting
          }
          className="rounded-lg border border-teal-400/60 bg-transparent
            px-4 py-2 text-sm font-semibold text-teal-300
            transition-colors hover:border-teal-300 hover:bg-teal-400/10
            disabled:cursor-not-allowed disabled:border-zinc-700
            disabled:bg-transparent disabled:text-zinc-500"

        >
          {isSubmitting ? 'Submitting...' : 'Submit Answer'}
        </button>
      </div>
    </section>
  )
}

export default TestComponent
