import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { registerOwnerAlertWorker } from './services/ownerAlertService'
import { bindVisualViewportBottom } from './utils/visualViewportInset'

registerOwnerAlertWorker()
bindVisualViewportBottom()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
