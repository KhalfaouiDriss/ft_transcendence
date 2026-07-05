import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './landingpage.css'
import Landingpage from './landingpage.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <Landingpage />
  </StrictMode>,
)
