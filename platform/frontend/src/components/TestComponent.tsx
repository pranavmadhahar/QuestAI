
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

const TestComponent = ({
  question,
  results,
  status,
  onSubmitAnswer,
  isSubmitting = false,
}: TestComponentProps) => {
  const [answer, setAnswer] = useState('')

  useEffect(() => {
    setAnswer('')
  }, [question?.question_number])

  const handleSubmit = () => {
    if (!answer.trim() || isSubmitting) return
    onSubmitAnswer(answer.trim())
  }

  if (results) {
    return (
      <section className="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
        <div>
          <h3 className="text-lg font-semibold text-zinc-100">
            Test Results
          </h3>

          <p className="mt-1 text-sm text-zinc-400">
            {results.score} points · {results.question_count} questions
          </p>
        </div>

        <p className="text-sm leading-6 text-zinc-300">
          {results.summary}
        </p>

        <div className="space-y-4">
          {results.evaluations.map((evaluation, index) => (
            <article
              key={`${index}-${evaluation.question}`}
              className="space-y-2 rounded-lg border border-zinc-800 p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <h4 className="text-sm font-medium text-zinc-100">
                  {index + 1}. {evaluation.question}
                </h4>

                <span
                  className={
                    evaluation.correct
                      ? 'shrink-0 text-xs text-emerald-400'
                      : 'shrink-0 text-xs text-red-400'
                  }
                >
                  {evaluation.correct ? 'Correct' : 'Incorrect'}
                </span>
              </div>

              <p className="text-sm text-zinc-400">
                Your answer: {evaluation.user_answer}
              </p>

              {!evaluation.correct && (
                <p className="text-sm text-zinc-300">
                  Correct answer: {evaluation.correct_answer}
                </p>
              )}

              <p className="text-sm leading-6 text-zinc-400">
                {evaluation.feedback}
              </p>
            </article>
          ))}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg bg-zinc-800/50 p-4">
            <h4 className="mb-2 text-sm font-medium text-zinc-200">
              Strengths
            </h4>

            {results.strengths.length > 0 ? (
              <ul className="list-inside list-disc space-y-1 text-sm text-zinc-400">
                {results.strengths.map((strength, index) => (
                  <li key={`${index}-${strength}`}>{strength}</li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-zinc-500">No strengths listed.</p>
            )}
          </div>

          <div className="rounded-lg bg-zinc-800/50 p-4">
            <h4 className="mb-2 text-sm font-medium text-zinc-200">
              Areas to Improve
            </h4>

            {results.areas_to_improve.length > 0 ? (
              <ul className="list-inside list-disc space-y-1 text-sm text-zinc-400">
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

  if (!question) {
    return (
      <p className="text-sm text-zinc-500">
        No test question to display.
      </p>
    )
  }

  const totalQuestions = question.question_count

  return (
    <section className="space-y-5 rounded-xl border border-zinc-800 bg-zinc-900/60 p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-zinc-100">
          Test in Progress
        </h3>

        <span className="text-xs text-zinc-400">
          Question {question.question_number}
          {totalQuestions != null ? ` of ${totalQuestions}` : ''}
        </span>
      </div>

      {totalQuestions != null && totalQuestions > 0 && (
        <div className="h-1.5 overflow-hidden rounded-full bg-zinc-800">
          <div
            className="h-full rounded-full bg-zinc-400 transition-all"
            style={{
              width: `${Math.min(
                (question.question_number / totalQuestions) * 100,
                100,
              )}%`,
            }}
          />
        </div>
      )}

      <h4 className="text-base font-medium leading-7 text-zinc-100">
        {question.question.text}
      </h4>

      {question.question.options.length > 0 ? (
        <div className="space-y-2">
          {question.question.options.map((option, index) => (
            <button
              key={`${index}-${option}`}
              type="button"
              disabled={status !== 'awaiting_answer' || isSubmitting}
              onClick={() => setAnswer(option)}
              className={`w-full rounded-lg border px-4 py-3 text-left text-sm transition-colors disabled:cursor-not-allowed ${
                answer === option
                  ? 'border-zinc-400 bg-zinc-800 text-white'
                  : 'border-zinc-800 text-zinc-300 hover:bg-zinc-800/70'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      ) : (
        <textarea
          value={answer}
          onChange={(event) => setAnswer(event.target.value)}
          disabled={status !== 'awaiting_answer' || isSubmitting}
          placeholder="Write your answer..."
          rows={4}
          className="w-full resize-y rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-3 text-sm text-zinc-100 outline-none placeholder:text-zinc-600 focus:border-zinc-600 disabled:opacity-60"
        />
      )}

      {status === 'evaluating' && (
        <p className="text-sm text-zinc-400">
          Evaluating your answer...
        </p>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSubmit}
          disabled={
            !answer.trim() ||
            status !== 'awaiting_answer' ||
            isSubmitting
          }
          className="rounded-lg bg-zinc-100 px-4 py-2 text-sm font-medium text-zinc-950 transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Answer'}
        </button>
      </div>
    </section>
  )
}

export default TestComponent
