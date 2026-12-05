import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import SystemMap from '../system-map/SystemMap'
import '../styles/globals.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SystemMap />
  </StrictMode>,
)