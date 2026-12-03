import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

// Los providers (Auth, Session, Cart) se montan dentro de App.tsx, debajo del
// BrowserRouter y del AuthProvider, para que dependan del usuario autenticado.
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
