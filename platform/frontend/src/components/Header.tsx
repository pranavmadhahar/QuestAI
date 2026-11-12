import { useContext } from 'react'
import { assets } from '../assets/assets'
import { AppContext } from '../context/AppContextDefinition'


const Header = () => {

  const context = useContext(AppContext)

  if(!context){
    throw new Error("AppContext must be used within AppContextProvider")
  }

  // Get the authenticated user's data from the global Context.
  const {userData} = context

  return (
    <div className='flex flex-col items-center mt-20 px-4 text-center text-gray-800' >

      <img 
        src={assets.header_img} 
        alt="" 
        className='w-36 h-36 rounded-full mb-6'
      />

      <h1 className='flex items-center gap-2 text-xl sm:text-3xl font-medium mb-2'>
        Hey {userData ? userData.name : 'Learner'}!
        <img 
          className='w-8 aspect-square' 
          src={assets.hand_wave} 
          alt="" 
        /> 
      </h1>

      <h2 className='text-3xl sm:text-5xl font-semibold mb-4' >
        Welcome to Study Quest
      </h2>

      <p>
        Let's start with quick product tour and we'll have you up and running in no time
      </p>

      <button className='border border-gray-500 rounded-full px-8 py-2.5 hover:bg-gray-100 transition-all mt-4 cursor-pointer' >
        Get Started
      </button>

    </div>
  )
}

export default Header