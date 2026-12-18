import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { captureInstallPrompt } from './lib/install'
import { DirectionProvider } from './components/ui/direction'
import { ServiceWorkerUpdateNotice } from './components/service-worker-update-notice'
import { SubulTreeProvider } from './features/tree/SubulTree'
import './index.css'

captureInstallPrompt()

const root = document.getElementById('root')
if (!root) throw new Error('Missing #root element')

createRoot(root).render(
  <StrictMode>
    <DirectionProvider dir="rtl">
      <SubulTreeProvider>
        <ServiceWorkerUpdateNotice />
        <App />
      </SubulTreeProvider>
    </DirectionProvider>
  </StrictMode>,
)
