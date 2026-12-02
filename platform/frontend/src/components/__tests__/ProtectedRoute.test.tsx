import { describe, it, expect } from 'vitest'
import type { ComponentProps } from 'react'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { AppContext } from '../../context/AppContextDefinition'
import ProtectedRoute from '../ProtectedRoute'

type AppContextValue = NonNullable<
  ComponentProps<typeof AppContext.Provider>['value']
>

const createContextValue = (
  overrides: Partial<AppContextValue> = {},
): AppContextValue => ({
  backendUrl: '',
  isLoggedIn: false,
  setIsLoggedIn: () => {},
  userData: null,
  setUserData: () => {},
  getUserData: async () => {},
  isGuest: false,
  startGuestSession: async () => true,
  clearGuestState: () => {},
  endGuestSession: async () => true,
  trackFileUpload: () => {},
  handleRagProgress: () => {},
  isAuthLoading: false,
  ...overrides,
})

const renderTree = (contextValue: AppContextValue) => (
  <AppContext.Provider value={contextValue}>
    <MemoryRouter initialEntries={['/private']}>
      <Routes>
        <Route
          path="/private"
          element={
            <ProtectedRoute>
              <p>Protected content</p>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<p>Login page</p>} />
      </Routes>
    </MemoryRouter>
  </AppContext.Provider>
)

describe('ProtectedRoute', () => {
  it('displays a loading state while authentication is being resolved', () => {
    render(renderTree(createContextValue({ isAuthLoading: true })))

    expect(screen.getByText('Loading...')).toBeInTheDocument()
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument()
    expect(screen.queryByText('Login page')).not.toBeInTheDocument()
  })

  it('redirects unauthenticated visitors to the login page', () => {
    render(renderTree(createContextValue()))

    expect(screen.getByText('Login page')).toBeInTheDocument()
    expect(screen.queryByText('Protected content')).not.toBeInTheDocument()
  })

  it('renders protected content for authenticated and guest users', () => {
    const { rerender } = render(
      renderTree(createContextValue({ isLoggedIn: true })),
    )

    expect(screen.getByText('Protected content')).toBeInTheDocument()

    rerender(
      renderTree(createContextValue({ isGuest: true })),
    )

    expect(screen.getByText('Protected content')).toBeInTheDocument()
  })
})
