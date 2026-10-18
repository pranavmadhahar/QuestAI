
import { useState } from 'react'

type TestType = 'mcq' | 'open-ended'

type Question = {
  id: number
  question: string
  description?: string
  options?: string[]
  correctAnswer?: string
}

const mcqQuestions: Question[] = [
  {
    id: 1,
    question: 'Which Python data structure stores key-value pairs?',
    options: ['List', 'Tuple', 'Dictionary', 'Set'],
    correctAnswer: 'Dictionary',
  },
  {
    id: 2,
    question: 'Which keyword defines a function in Python?',
    options: ['func', 'def', 'function', 'define'],
    correctAnswer: 'def',
  },
  {
    id: 3,
    question: 'Which collection is immutable?',
    options: ['List', 'Dictionary', 'Set', 'Tuple'],
    correctAnswer: 'Tuple',
  },
  {
    id: 4,
    question: 'What does len() return?',
    options: [
      'The data type',
      'The number of items',
      'The memory address',
      'The last item',
    ],
    correctAnswer: 'The number of items',
  },
  {
    id: 5,
    question: 'Which block handles an exception?',
    options: ['if', 'for', 'except', 'return'],
    correctAnswer: 'except',
  },
]

const openEndedQuestions: Question[] = [
  {
    id: 1,
    question: 'Explain the difference between a list and a tuple in Python.',
    description:
      'Describe their mutability and give one practical use case for each.',
  },
  {
    id: 2,
    question: 'What is a Python dictionary, and when would you use one?',
    description:
      'Explain key-value pairs and include a simple example.',
  },
  {
    id: 3,
    question: 'Explain how exception handling works in Python.',
    description:
      'Describe try and except, and explain why exception handling is useful.',
  },
  {
    id: 4,
    question: 'What is the difference between == and is in Python?',
  },
  {
    id: 5,
    question: 'Explain the purpose of a Python function.',
    description:
      'Discuss parameters, return values, and code reuse.',
  },
]

const TestMode = () => {
  const [testType, setTestType] = useState<TestType>('mcq')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [showConfirmation, setShowConfirmation] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const questions =
    testType === 'mcq' ? mcqQuestions : openEndedQuestions

  const question = questions[currentIndex]
  const totalQuestions = questions.length
  const progress = ((currentIndex + 1) / totalQuestions) * 100
  const answeredCount = questions.filter(
    (item) => answers[item.id]?.trim(),
  ).length

  const selectTestType = (type: TestType) => {
    setTestType(type)
    setCurrentIndex(0)
    setAnswers({})
    setShowConfirmation(false)
    setSubmitted(false)
  }

  const updateAnswer = (value: string) => {
    setAnswers((previous) => ({
      ...previous,
      [question.id]: value,
    }))
  }

  const submitTest = () => {
    setSubmitted(true)
    setShowConfirmation(false)
  }

  const score = mcqQuestions.filter(
    (item) => answers[item.id] === item.correctAnswer,
  ).length

  if (submitted) {
    return (
      <div className="mx-auto w-full max-w-3xl p-4 sm:p-8">
        <div className="mb-6">
          <p className="text-sm text-teal-300">TEST COMPLETED</p>
          <h1 className="mt-2 text-2xl font-semibold text-zinc-100">
            Your results
          </h1>
          <p className="mt-2 text-sm text-zinc-400">
            You answered {answeredCount} of {totalQuestions} questions.
          </p>
        </div>

        <div className="rounded-2xl border border-zinc-700 bg-zinc-900 p-6">
          {testType === 'mcq' ? (
            <>
              <p className="text-sm text-zinc-400">MCQ score</p>
              <p className="mt-2 text-4xl font-semibold text-teal-300">
                {score}/{totalQuestions}
              </p>
              <p className="mt-2 text-sm text-zinc-400">
                {Math.round((score / totalQuestions) * 100)}% correct
              </p>

              <div className="mt-6 space-y-5">
                {mcqQuestions.map((item, index) => {
                  const correct =
                    answers[item.id] === item.correctAnswer

                  return (
                    <div
                      key={item.id}
                      className="border-t border-zinc-700 pt-4"
                    >
                      <p className="text-sm font-medium text-zinc-100">
                        {index + 1}. {item.question}
                      </p>
                      <p className="mt-2 text-sm text-zinc-400">
                        Your answer:{' '}
                        {answers[item.id] || 'Not answered'}
                      </p>
                      <p className="mt-1 text-sm text-teal-300">
                        Correct answer: {item.correctAnswer}
                      </p>
                      <p
                        className={
                          correct
                            ? 'mt-1 text-xs text-teal-300'
                            : 'mt-1 text-xs text-rose-400'
                        }
                      >
                        {correct ? 'Correct' : 'Incorrect'}
                      </p>
                    </div>
                  )
                })}
              </div>
            </>
          ) : (
            <>
              <p className="text-sm font-medium text-zinc-100">
                Your answers have been submitted.
              </p>
              <p className="mt-2 text-sm leading-6 text-zinc-400">
                Detailed feedback and scoring will be provided by the
                connected AI evaluation workflow.
              </p>

              <div className="mt-6 space-y-5">
                {openEndedQuestions.map((item, index) => (
                  <div
                    key={item.id}
                    className="border-t border-zinc-700 pt-4"
                  >
                    <p className="text-sm font-medium text-zinc-100">
                      {index + 1}. {item.question}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-300">
                      {answers[item.id] || 'Not answered'}
                    </p>
                  </div>
                ))}
              </div>
            </>
          )}

          <div className="mt-8 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                setAnswers({})
                setCurrentIndex(0)
                setSubmitted(false)
              }}
              className="rounded-xl bg-teal-500 px-4 py-2.5
                text-sm font-medium text-zinc-950 transition-colors
                hover:bg-teal-400"
            >
              Retake test
            </button>

            <button
              type="button"
              onClick={() => selectTestType(testType)}
              className="rounded-xl border border-zinc-700 px-4 py-2.5
                text-sm text-zinc-300 transition-colors
                hover:bg-zinc-800"
            >
              Reset test
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl p-4 sm:p-8">
      {/* Page heading */}
      <div className="mb-6">
        <p className="text-sm font-medium text-teal-300">
          STUDY / TEST MODE
        </p>
        <h1 className="mt-2 text-2xl font-semibold text-zinc-100">
          Test yourself
        </h1>
        <p className="mt-2 text-sm text-zinc-400">
          Check your understanding and track your progress.
        </p>
      </div>

      {/* Test type selector */}
      <div className="mb-6 flex rounded-xl border border-zinc-800
        bg-zinc-900 p-1">
        <button
          type="button"
          onClick={() => selectTestType('mcq')}
          aria-pressed={testType === 'mcq'}
          className={`flex-1 rounded-lg px-3 py-2.5 text-sm
            font-medium transition-colors ${
              testType === 'mcq'
                ? 'bg-zinc-800 text-teal-300'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
        >
          Multiple choice
        </button>

        <button
          type="button"
          onClick={() => selectTestType('open-ended')}
          aria-pressed={testType === 'open-ended'}
          className={`flex-1 rounded-lg px-3 py-2.5 text-sm
            font-medium transition-colors ${
              testType === 'open-ended'
                ? 'bg-zinc-800 text-teal-300'
                : 'text-zinc-400 hover:text-zinc-100'
            }`}
        >
          Open-ended
        </button>
      </div>

      {/* Progress */}
      <div className="mb-4">
        <div className="mb-2 flex items-center justify-between gap-3">
          <p className="text-sm text-zinc-400">
            Question {currentIndex + 1} of {totalQuestions}
          </p>
          <p className="text-xs text-zinc-500">
            {answeredCount} answered
          </p>
        </div>

        <div
          className="h-1.5 overflow-hidden rounded-full bg-zinc-800"
          role="progressbar"
          aria-label="Test progress"
          aria-valuemin={0}
          aria-valuemax={totalQuestions}
          aria-valuenow={currentIndex + 1}
        >
          <div
            className="h-full rounded-full bg-teal-400 transition-all
              duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Question card */}
      <section className="rounded-2xl border border-zinc-700
        bg-zinc-900 p-5 sm:p-7">
        <p className="text-xs font-semibold tracking-wider text-teal-300">
          QUESTION {String(currentIndex + 1).padStart(2, '0')}
        </p>

        <h2 className="mt-4 text-lg font-semibold leading-7 text-zinc-100">
          {question.question}
        </h2>

        {question.description && (
          <p className="mt-2 text-sm leading-6 text-zinc-400">
            {question.description}
          </p>
        )}

        {testType === 'mcq' ? (
          <div className="mt-6 space-y-3">
            {question.options?.map((option, index) => {
              const selected = answers[question.id] === option

              return (
                <button
                  key={option}
                  type="button"
                  onClick={() => updateAnswer(option)}
                  aria-pressed={selected}
                  className={`flex w-full items-center gap-3 rounded-xl
                    border p-3.5 text-left transition-colors ${
                      selected
                        ? 'border-teal-500 bg-teal-950/50'
                        : 'border-zinc-700 bg-zinc-950 hover:bg-zinc-800'
                    }`}
                >
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center
                      justify-center rounded-lg border text-sm ${
                        selected
                          ? 'border-teal-400 text-teal-300'
                          : 'border-zinc-600 text-zinc-300'
                      }`}
                  >
                    {String.fromCharCode(65 + index)}
                  </span>

                  <span className="flex-1 text-sm text-zinc-100">
                    {option}
                  </span>

                  {selected && (
                    <span className="text-sm text-teal-300" aria-hidden="true">
                      ✓
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        ) : (
          <div className="mt-6">
            <label
              htmlFor="test-answer"
              className="mb-2 block text-sm font-medium text-zinc-300"
            >
              Your answer
            </label>

            <textarea
              id="test-answer"
              value={answers[question.id] ?? ''}
              onChange={(event) => updateAnswer(event.target.value)}
              placeholder="Write your answer here..."
              rows={7}
              className="w-full resize-y rounded-xl border border-zinc-700
                bg-zinc-950 p-4 text-sm leading-6 text-zinc-100
                placeholder:text-zinc-500 focus:border-teal-500
                focus:outline-none focus:ring-0"
            />

            <p className="mt-2 text-xs text-zinc-500">
              {(answers[question.id]?.trim()
                ? answers[question.id].trim().split(/\s+/).length
                : 0)}{' '}
              words
            </p>
          </div>
        )}

        {/* Navigation */}
        <div className="mt-7 flex items-center justify-between gap-3
          border-t border-zinc-700 pt-5">
          <button
            type="button"
            disabled={currentIndex === 0}
            onClick={() => setCurrentIndex((index) => index - 1)}
            className="rounded-xl border border-zinc-700 px-4 py-2.5
              text-sm text-zinc-300 transition-colors
              hover:bg-zinc-800 disabled:cursor-not-allowed
              disabled:opacity-40"
          >
            ← Previous
          </button>

          {currentIndex < totalQuestions - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentIndex((index) => index + 1)}
              className="rounded-xl bg-teal-500 px-4 py-2.5
                text-sm font-semibold text-zinc-950
                transition-colors hover:bg-teal-400"
            >
              Next question →
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowConfirmation(true)}
              className="rounded-xl bg-teal-500 px-4 py-2.5
                text-sm font-semibold text-zinc-950
                transition-colors hover:bg-teal-400"
            >
              Submit test
            </button>
          )}
        </div>
      </section>

      {/* Submission confirmation */}
      {showConfirmation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center
            bg-black/70 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-title"
        >
          <div className="w-full max-w-md rounded-2xl border
            border-zinc-700 bg-zinc-900 p-6 shadow-xl">
            <h2
              id="submit-title"
              className="text-lg font-semibold text-zinc-100"
            >
              Submit your test?
            </h2>

            <p className="mt-2 text-sm leading-6 text-zinc-400">
              You've answered {answeredCount} of {totalQuestions} questions.
              You won't be able to change your answers after submission.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmation(false)}
                className="rounded-xl border border-zinc-700 px-4 py-2.5
                  text-sm text-zinc-300 hover:bg-zinc-800"
              >
                Keep working
              </button>

              <button
                type="button"
                onClick={submitTest}
                className="rounded-xl bg-teal-500 px-4 py-2.5
                  text-sm font-semibold text-zinc-950
                  hover:bg-teal-400"
              >
                Submit now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default TestMode