import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import LifeLink from './LifeLink.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LifeLink />
  </StrictMode>,
)
