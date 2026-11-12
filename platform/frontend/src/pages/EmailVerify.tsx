import { useContext, useEffect, useRef } from 'react'
import { assets } from '../assets/assets'
import { useNavigate } from 'react-router-dom'
import axios from 'axios'
import { AppContext } from '../context/AppContextDefinition'
import { toast } from 'react-toastify'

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
        getUserData()

        navigate('/')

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
      navigate('/')
    }

  }, [isLoggedIn, userData, navigate])


  return (
    <div className='flex items-center justify-center min-h-screen bg-gradient-to-br from-blue-200 to-purple-400'>

      <img
        onClick={() => navigate('/')}
        src={assets.logo}
        alt=""
        className='absolute left-5 sm:left-20 top-5 w-28 sm:w-32 cursor-pointer'
      />

      <form
        onSubmit={onSubmitHandler}
        className='bg-slate-900 p-8 rounded-lg shadow-lg w-96 text-sm'
      >

        <h1 className='text-white text-2xl font-semibold text-center mb-4'>
          Email Verify OTP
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
              onInput={(e) => handleInput(e, index)}
              onKeyDown={(e) => handleKeyDown(e, index)}
            />
          ))}

        </div>

        <button className='w-full py-3 bg-gradient-to-r from-indigo-500 to-indigo-900 text-white rounded-full cursor-pointer'>
          Verify Email
        </button>

      </form>

    </div>
  )
}

export default EmailVerify

