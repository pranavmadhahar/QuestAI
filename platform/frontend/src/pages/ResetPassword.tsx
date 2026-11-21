import React, { useContext, useState } from 'react'
import { assets } from '../assets/assets'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContextDefinition'
import axios from 'axios'
import { toast } from 'react-toastify'

interface ApiResponse {
    success: boolean;
    message: string;
}

interface SendResetOtpRequest {
    email: string;
}

interface ResetPasswordRequest {
    email: string;
    otp: string;
    newPassword: string;
}

/** Handles the email verification and password reset flow. */
const ResetPassword = () => {

  const context = useContext(AppContext)

  if (!context) {
    throw new Error('AppContext must be used within AppContextProvider')
  }

  const { backendUrl } = context

  const navigate = useNavigate()

  // Form state for email, OTP, and new password.
  const [email, setEmail] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [isEmailSent, setIsEmailSent] = useState(false)
  const [otp, setOtp] = useState('')
  const [isOtpSubmitted, setIsOtpSubmitted] = useState(false)

  // Store references to the six OTP input fields.
  const inputRefs = React.useRef<(HTMLInputElement | null)[]>([])

  // Move focus to the next OTP input after entering a digit.
  const handleInput = (
    e: React.ChangeEvent<HTMLInputElement>,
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
        inputRefs.current[index].value = char
      }
    })
  }

  // Send an OTP to the user's registered email address.
  const onSubmitEmail = async (
    e: React.SubmitEvent<HTMLFormElement>
  ) => {

    e.preventDefault()

    try {

      const requestData: SendResetOtpRequest = {
          email
      };

      const { data } = await axios.post<ApiResponse>(
          backendUrl + '/api/auth/send-reset-otp',
          requestData,
          { withCredentials: true }
      );

      if (data.success) {
          toast.success(data.message)
          setIsEmailSent(true)
      } else {
          toast.error(data.message)
      };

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

  // Collect the six OTP inputs and move to the new-password step.
  const onSubmitOtp = (
    e: React.SubmitEvent<HTMLFormElement>
  ) => {

    e.preventDefault()

    const otpArray = inputRefs.current.map(
      input => input?.value ?? ''
    )

    setOtp(otpArray.join(''))
    setIsOtpSubmitted(true)
  }

  // Submit the email, OTP, and new password to reset the account password.
  const onSubmitNewPassword = async (
    e: React.SubmitEvent<HTMLFormElement>
  ) => {

    e.preventDefault()

    try {

      const requestData: ResetPasswordRequest = {
          email,
          otp,
          newPassword
      };

      const { data } = await axios.post<ApiResponse>(
          backendUrl + '/api/auth/reset-password',
          requestData,
          { withCredentials: true }
      );

      if (data.success) {
          toast.success(data.message)
          navigate('/login')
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

      {/* Step 1: Enter email address and request a reset OTP. */}
      {!isEmailSent && (
        <form
          onSubmit={onSubmitEmail}
          className="relative w-full max-w-md rounded-2xl border border-zinc-700/70 bg-[#141619]/95 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-9"
        >
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
              Reset Password
            </h1>

            <p className="mt-3 text-sm leading-6 text-zinc-400">
              Enter your registered email address to receive a reset code.
            </p>
          </div>

          <label className="mb-2 block text-xs font-medium text-zinc-300">
            Email
          </label>

          <div className="flex items-center gap-3 rounded-xl border border-zinc-700/70 bg-zinc-900/80 px-4 py-3.5 transition-all duration-200 focus-within:border-teal-500/60 focus-within:ring-1 focus-within:ring-teal-500/20">
            <img
              className="h-4 w-4 opacity-60"
              src={assets.mail_icon}
              alt=""
            />

            <input
              type="email"
              value={email}
              placeholder="Enter your email"
              autoComplete="email"
              className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 outline-none"
              onChange={e => setEmail(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="mt-6 w-full rounded-xl border border-teal-400/30 bg-teal-500/15 py-3 text-sm font-semibold text-teal-300 transition-all duration-200 hover:border-teal-400/50 hover:bg-teal-500/25 hover:text-teal-200 active:bg-teal-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#141619]"
          >
            Send Reset Code
          </button>
        </form>
      )}

      {/* Step 2: Enter the six-digit OTP sent to the email. */}
      {!isOtpSubmitted && isEmailSent && (
        <form
          onSubmit={onSubmitOtp}
          className="relative w-full max-w-md rounded-2xl border border-zinc-700/70 bg-[#141619]/95 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-9"
        >
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
              Verify Reset Code
            </h1>

            <p className="mt-3 text-sm leading-6 text-zinc-400">
              Enter the six-digit code sent to your email address.
            </p>
          </div>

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
                onChange={(e) => handleInput(e, index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
              />
            ))}
          </div>

          <button
            type="submit"
            className="w-full rounded-xl border border-teal-400/30 bg-teal-500/15 py-3 text-sm font-semibold text-teal-300 transition-all duration-200 hover:border-teal-400/50 hover:bg-teal-500/25 hover:text-teal-200 active:bg-teal-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#141619]"
          >
            Verify Code
          </button>
        </form>
      )}

      {/* Step 3: Enter and submit the new password. */}
      {isOtpSubmitted && isEmailSent && (
        <form
          onSubmit={onSubmitNewPassword}
          className="relative w-full max-w-md rounded-2xl border border-zinc-700/70 bg-[#141619]/95 p-7 shadow-[0_24px_80px_rgba(0,0,0,0.45)] sm:p-9"
        >
          <div className="mb-8 text-center">
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-100">
              New Password
            </h1>

            <p className="mt-3 text-sm leading-6 text-zinc-400">
              Choose a new password for your account.
            </p>
          </div>

          <label className="mb-2 block text-xs font-medium text-zinc-300">
            New password
          </label>

          <div className="flex items-center gap-3 rounded-xl border border-zinc-700/70 bg-zinc-900/80 px-4 py-3.5 transition-all duration-200 focus-within:border-teal-500/60 focus-within:ring-1 focus-within:ring-teal-500/20">
            <img
              className="h-4 w-4 opacity-60"
              src={assets.lock_icon}
              alt=""
            />

            <input
              type="password"
              value={newPassword}
              placeholder="Enter your new password"
              autoComplete="new-password"
              className="w-full bg-transparent text-sm text-zinc-100 placeholder:text-zinc-500 outline-none"
              onChange={e => setNewPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="mt-6 w-full rounded-xl border border-teal-400/30 bg-teal-500/15 py-3 text-sm font-semibold text-teal-300 transition-all duration-200 hover:border-teal-400/50 hover:bg-teal-500/25 hover:text-teal-200 active:bg-teal-500/30 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#141619]"
          >
            Reset Password
          </button>
        </form>
      )}

    </main>
  )

}

export default ResetPassword
