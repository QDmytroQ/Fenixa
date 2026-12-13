import './shared/i18n'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { AppBootstrap } from './app/AppBootstrap'
import { AppProviders } from './app/providers'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppProviders>
      <AppBootstrap />
    </AppProviders>
  </StrictMode>,
)
