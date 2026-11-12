import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { BrowserRouter } from 'react-router-dom'
import { AppContextProvider } from './context/AppContext.jsx'


const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element not found');
}

// Mount the React application to the root element in index.html.
createRoot(rootElement).render(
  // Enables client-side routing using React Router.
  <BrowserRouter>
    {/* // Provides shared authentication and user state to the entire application. */}
    <AppContextProvider>
      <App />
    </AppContextProvider>
  </BrowserRouter>,
)