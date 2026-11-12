import { useContext } from 'react'
import { assets } from '../assets/assets'
import { useNavigate } from 'react-router-dom'
import { AppContext } from '../context/AppContextDefinition'
import axios from 'axios'
import { toast } from 'react-toastify'


const Navbar = () => {

  const navigate = useNavigate();

  const context = useContext(AppContext)

  if(!context){
    throw new Error("AppContext must be used within AppContextProvider")
  }

  // Access authenticated user data and global auth state from Context.
  const {userData, backendUrl, setUserData, setIsLoggedIn} = context

  // Request a new email verification OTP for the logged-in user.
  const sendVerificationOtp = async () => {

    try {

      axios.defaults.withCredentials = true;

      const {data} = await axios.post(backendUrl + '/api/auth/send-verify-otp')

      if(data.success){

        navigate('/email-verify')

        toast.success(data.message)

      }else{
        toast.error(data.message)
      }
      
    } catch (error: unknown) {

      toast.error(error instanceof Error ? error.message : "Something went wrong")
      
    }
  }


  // Log out the current user and clear the global authentication state.
  const logout = async () => {
      try {
          axios.defaults.withCredentials = true;

          const { data } = await axios.post(
              backendUrl + '/api/auth/logout'
          );

          if (!data.success) {
              toast.error(data.message || "Unable to log out.");
              return;
          }

          setIsLoggedIn(false);
          setUserData(null);
          navigate('/');

      } catch (error: unknown) {
          toast.error(
              error instanceof Error
                  ? error.message
                  : "Something went wrong"
          );
      }
  };

  return (
    <div className='w-full flex justify-between items-center p-4 sm:p-6 sm:px-24 absolute top-0 bg-gray-800'>

      <div className='text-white flex flex-col text-2xl'>
        <img src={assets.logo} alt="" />  {/* className='w-28 sm:w-32' */}
        <span className='mt-1.5'>QuestAI</span>

        </div>
       
      
     

      {
        userData ? 

        // Show the user's initial and account menu when logged in.
        <div className='w-8 h-8 flex justify-center items-center rounded-full bg-black text-white relative group' >

          {userData.name[0].toUpperCase()}

          <div className='absolute hidden group-hover:block top-0 right-0 z-10 text-black rounded pt-10' >

            <ul className='list-none m=0 p-2 bg-gray-100 text-sm' >

              {/* Show email verification option only for unverified accounts. */}
              {!userData.isAccountVerified && (
                <li 
                  onClick={sendVerificationOtp} 
                  className='py-1 px-2 hover:bg-gray-200 cursor-pointer'
                >
                  Verify Email
                </li>
              )}
              
              <li 
                onClick={logout}
                className='py-1 px-2 hover:bg-gray-200 cursor-pointer pr-10' 
              >
                Logout
              </li>

            </ul>

          </div>

        </div> 

        // Show login button when no user data is available.
        : <button 
            onClick={() => navigate('/login')}
            className='flex items-center gap-2 border border-gray-500 rounded-full px-6 py-2 text-white hover:bg-white hover:text-gray-800 transition-all cursor-pointer'
          >
            Login <img className='text-white' src={assets.arrow_icon} alt="" /> 
          </button>
      }

    </div>
  )
}

export default Navbar