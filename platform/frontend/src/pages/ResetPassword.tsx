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
    <div className='flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-200 to-purple-400'>

      <img
        onClick={() => navigate('/')}
        src={assets.logo}
        alt=""
        className='absolute left-5 sm:left-20 top-5 w-28 sm:w-32 cursor-pointer'
      />

      {/* Step 1: Enter email address and request a reset OTP. */}
      {!isEmailSent &&

        <form
          onSubmit={onSubmitEmail}
          className='bg-slate-900 p-8 rounded-lg shadow-lg w-96 text-sm'
        >

          <h1 className='text-white text-2xl font-semibold text-center mb-4'>
            Reset Password
          </h1>

          <p className='text-center mb-6 text-indigo-300'>
            Enter your registered email address.
          </p>

          <div className='mb-4 flex items-center gap-3 w-full px-5 py-2.5 rounded-full bg-[#333A5C]'>

            <img
              className='w-3 h-3'
              src={assets.mail_icon}
              alt=""
            />

            <input
              type="email"
              value={email}
              placeholder='Email Id'
              className='bg-transparent outline-none text-white'
              onChange={e => setEmail(e.target.value)}
              required
            />

          </div>

          <button
            className='w-full py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-900 text-white rounded-full mt-3 cursor-pointer'
          >
            Submit
          </button>

        </form>
      }

      {/* Step 2: Enter the six-digit OTP sent to the email. */}
      {!isOtpSubmitted && isEmailSent &&

        <form
          onSubmit={onSubmitOtp}
          className='bg-slate-900 p-8 rounded-lg shadow-lg w-96 text-sm'
        >

          <h1 className='text-white text-2xl font-semibold text-center mb-4'>
            Reset Password OTP
          </h1>

          <p className='text-center mb-6 text-indigo-300'>
            Enter the six digit code sent to your email id.
          </p>

          <div
            className='flex justify-between mb-8'
            onPaste={handlePaste}
          >

            {Array(6).fill(0).map((_, index) => (
              <input
                type='text'
                maxLength={1}
                key={index}
                required
                className='w-12 h-12 bg-[#333A5C] text-white text-center text-xl rounded-md'
                ref={element => {
                  inputRefs.current[index] = element
                }}
                onChange={(e) => handleInput(e, index)}
                onKeyDown={(e) => handleKeyDown(e, index)}
              />
            ))}

          </div>

          <button
            className='w-full py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-900 text-white rounded-full cursor-pointer'
          >
            Submit
          </button>

        </form>
      }

      {/* Step 3: Enter and submit the new password. */}
      {isOtpSubmitted && isEmailSent &&

        <form
          onSubmit={onSubmitNewPassword}
          className='bg-slate-900 p-8 rounded-lg shadow-lg w-96 text-sm'
        >

          <h1 className='text-white text-2xl font-semibold text-center mb-4'>
            New Password
          </h1>

          <p className='text-center mb-6 text-indigo-300'>
            Enter new password below.
          </p>

          <div className='mb-4 flex items-center gap-3 w-full px-5 py-2.5 rounded-full bg-[#333A5C]'>

            <img
              className='w-3 h-3'
              src={assets.lock_icon}
              alt=""
            />

            <input
              type="password"
              value={newPassword}
              placeholder='Password'
              className='bg-transparent outline-none text-white'
              onChange={e => setNewPassword(e.target.value)}
              required
            />

          </div>

          <button
            className='w-full py-2.5 bg-gradient-to-r from-indigo-500 to-indigo-900 text-white rounded-full mt-3 cursor-pointer'
          >
            Submit
          </button>

        </form>
      }

    </div>
  )
}

export default ResetPassword
