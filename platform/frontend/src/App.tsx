import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'

import { ToastContainer } from 'react-toastify'

import ProtectedRoute from './components/ProtectedRoute'

// Lazy-load page and component modules to reduce the initial bundle size.
const Login = lazy(() => import('./pages/Login'))
const EmailVerify = lazy(() => import('./pages/EmailVerify'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const ChatUI = lazy(() => import('./pages/ChatUI'))
const WSConnection = lazy(() => import('./components/WSConnection'))

/** Configures application routes, lazy loading, and global notifications. */
const App = () => {
  return (
    <div>
      <ToastContainer />

      <Suspense
        fallback={
          <div className="flex min-h-screen items-center justify-center bg-zinc-950 text-zinc-400">
            Loading...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/email-verify" element={<EmailVerify />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          {/* Restrict chat access to authenticated users or valid guest sessions. */}
          <Route
            path="/chat"
            element={
              <ProtectedRoute>
                <ChatUI />
              </ProtectedRoute>
            }
          />
          <Route path="/ws-test" element={<WSConnection />} />
        </Routes>
      </Suspense>
    </div>
  )
}


export default App