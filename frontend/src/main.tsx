import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { AuthProvider } from './lib/auth'
import { PlayerProvider } from './lib/player'
import { ToastProvider } from './lib/toast'
import { router } from './router'
import './styles/index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <PlayerProvider>
        <ToastProvider>
          <RouterProvider router={router} />
        </ToastProvider>
      </PlayerProvider>
    </AuthProvider>
  </StrictMode>,
)
