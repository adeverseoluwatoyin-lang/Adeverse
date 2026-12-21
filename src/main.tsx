import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import AuthGate from './AuthGate'
import GuestInvitationPage from './GuestInvitationPage'
import './styles.css'
import './auth.css'

const isGuestInvitationRoute = window.location.pathname === '/accept-invitation'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isGuestInvitationRoute ? <GuestInvitationPage /> : <AuthGate><App /></AuthGate>}
  </React.StrictMode>,
)
