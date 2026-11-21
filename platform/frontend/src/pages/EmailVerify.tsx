import { useContext, useEffect, useRef } from 'react'
import { assets } from '../assets/assets'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { AppContext } from '../context/AppContextDefinition'
import { toast } from 'react-toastify'


/** Handles email verification through a six-digit OTP. */
const EmailVerify = () => {

  const navigate = useNavigate()

  const context = useContext(AppContext)

  if(!context){
    throw new Error("AppContext must be used within AppContextProvider")
  }

  const { backendUrl, isLoggedIn, userData, getUserData } = context

  // Store references to the six OTP input fields.
  const inputRefs = useRef<(HTMLInputElement | null)[]>([])

  // Move focus to the next OTP input after entering a digit.
  const handleInput = (
    e: React.InputEvent<HTMLInputElement>,
    index: number
  ) => {

    if (
      e.currentTarget.value.length > 0 &&
      index < inputRefs.current.length - 1
    ) {
      inputRefs.current[index + 1]?.focus()
    }
  }

  // Move focus back when deleting from an empty OTP input.
  const handleKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
    index: number
  ) => {

    if (
      e.key === 'Backspace' &&
      e.currentTarget.value === '' &&
      index > 0
    ) {
      inputRefs.current[index - 1]?.focus()
    }
  }

  // Fill the OTP inputs when the user pastes the complete code.
  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {

    const paste = e.clipboardData.getData('text')
    const pasteArray = paste.split('')

    pasteArray.forEach((char, index) => {

      if (inputRefs.current[index]) {
        inputRefs.current[index]!.value = char
      }
    })
  }

  // Submit the OTP to verify the user's email account.
  const onSubmitHandler = async (
    e: React.SubmitEvent<HTMLFormElement>
  ) => {

    e.preventDefault()

    try {

      // Collect the six individual inputs into a single OTP string.
      const otpArray = inputRefs.current.map(input => input?.value ?? '')
      const otp = otpArray.join('')

      const { data } = await axios.post(
        backendUrl + '/api/auth/verify-account',
        { otp },
        { withCredentials: true }
      )

      if (data.success) {

        toast.success(data.message)

        // Refresh user data so the verified status is updated globally.
        await getUserData()

        navigate('/chat', { replace: true })

      } else {

        toast.error(data.message)
      }

    } catch (error: unknown) {

      if (axios.isAxiosError(error)) {
        toast.error(error.response?.data?.message || error.message)
      } else if (error instanceof Error) {
        toast.error(error.message)
      } else {
        toast.error('Something went wrong')
      }
    }
  }

  // Redirect already-verified users away from the verification page.
  useEffect(() => {

    if (
      isLoggedIn &&
      userData &&
      userData.isAccountVerified
    ) {
      navigate('/chat', { replace: true })
    }

  }, [isLoggedIn, userData, navigate])



  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#090a0b] px-5 py-16 text-zinc-100">

      {/* Subtle ambient background lighting */}
      <div className="pointer-events-none absolute -left-40 top-1/4 h-96 w-96 rounded-full bg-teal-500/[0.04] blur-[120px]" />
      <div className="pointer-events-none absolute -right-40 bottom-0 h-96 w-96 rounded-full bg-teal-500/[0.035] blur-[120px]" />

      {/* Branding */}
      <img
        onClick={() => navigate('/login')}
        src={assets.logo}
        alt="QuestAI"
        className="absolute left-6 top-6 h-10 w-10 cursor-pointer object-contain sm:left-10 sm:top-8"
      />

      {/* Verification card */}
      <form
        onSubmit={onSubmitHandler}
        className="relative w-full max-w-md rounded-2xl border border-zinc-700/70 bg-[#141619]/95 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-9"
      >

        <div className="mb-8 text-center">
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
            Verify your email
          </h1>

          <p className="mt-3 text-sm leading-6 text-zinc-400">
            Enter the six-digit verification code sent to your email address.
          </p>
        </div>

        {/* OTP inputs */}
        <div
          className="mb-8 flex justify-between gap-2"
          onPaste={handlePaste}
        >
          {Array(6).fill(0).map((_, index) => (
            <input
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={1}
              key={index}
              required
              aria-label={`Verification digit ${index + 1}`}
              className="h-12 min-w-0 w-12 rounded-xl border border-zinc-700/70 bg-zinc-900/80 text-center text-xl font-semibold text-zinc-100 outline-none transition-all duration-200 focus:border-teal-500/60 focus:ring-1 focus:ring-teal-500/20"
              ref={element => {
                inputRefs.current[index] = element
              }}
              onInput={(e) => handleInput(e, index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
            />
          ))}
        </div>

        {/* Verify button */}
        <button
          type="submit"
          className="w-full rounded-xl border border-teal-400/30 bg-teal-500/15 py-3 text-sm font-semibold text-teal-300 transition-all duration-200 hover:border-teal-400/50 hover:bg-teal-500/25 hover:text-teal-200 active:bg-teal-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#141619]"
        >
          Verify Email
        </button>

      </form>
    </main>
  )

}

export default EmailVerify

