import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { registerSW } from 'virtual:pwa-register'
import { listenForInstall } from './pwa/installApp'

// Keeps the app on the device so it opens offline. Does nothing while developing.
registerSW({ immediate: true })
// The browser says once, early, that the app can be installed.
listenForInstall()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
