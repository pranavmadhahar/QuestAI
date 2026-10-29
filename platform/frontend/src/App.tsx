import { Routes, Route } from 'react-router-dom'

import Home from './pages/Home'
import Login from './pages/Login'
import EmailVerify from './pages/EmailVerify'
import ResetPassword from './pages/ResetPassword'
import ChatUI from './pages/ChatUI'



import { ToastContainer } from 'react-toastify';

import WSConnection from './components/WSConnection'

const App = () => {
  return (
    <div>

      {/* Global container for displaying toast notifications. */}
      <ToastContainer />

  
      {/* Define the application's client-side routes. */}
      <Routes>

        <Route path='/' element={<Home />}  />
        <Route path='/login' element={<Login />} />
        <Route path='/email-verify' element={<EmailVerify />} />
        <Route path='/reset-password' element={<ResetPassword />} />
        <Route path='/chat' element={<ChatUI />}  />
        <Route path="/ws-test" element={<WSConnection />} />
       
        
      </Routes>
      
    </div>
  )
}

export default App