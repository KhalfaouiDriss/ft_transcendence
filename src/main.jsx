import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// import { BrowserRouter } from 'react-router-dom'

import './landingpage.css'
import './Pages/login/authpage.css'
// import App from './App.jsx'

// import LandingPage from './landingpage.jsx'
// import AuthPage from './Pages/login/authpage.jsx'
import Home from './Pages/home/home.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* <LandingPage /> */}
    {/* <AuthPage /> */}
    <Home />
  </StrictMode>,
    {/* <BrowserRouter>
      <App />
    </BrowserRouter> */}
)
