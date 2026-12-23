import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { Toaster } from './components/common/Toaster'
import './index.css'
import { store } from './store'
import { bootstrapSession } from './utils/session'

// Restore the session from the httpOnly refresh cookie before rendering protected routes.
void bootstrapSession(store.dispatch)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <App />
        <Toaster />
      </BrowserRouter>
    </Provider>
  </StrictMode>,
)
