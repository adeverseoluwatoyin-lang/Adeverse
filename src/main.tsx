import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import AuthGate from './AuthGate'
import GuestInvitationPage from './GuestInvitationPage'
import IYCONTemplateHeadquarters from '../apps/iycon-template-headquarters/src/App'
import '../apps/iycon-template-headquarters/src/style.css'
import './styles.css'
import './auth.css'

const isGuestInvitationRoute = window.location.pathname === '/accept-invitation'
const isIYCONHeadquartersRoute = (window.location.pathname.endsWith('/') ? window.location.pathname.slice(0, -1) : window.location.pathname) === '/iycon-template-headquarters'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {isIYCONHeadquartersRoute ? <><button type="button" onClick={() => window.location.assign('/')} style={{position:'fixed',zIndex:10000,top:12,left:12,border:0,borderRadius:10,padding:'10px 14px',background:'#123b72',color:'#fff',fontWeight:700,boxShadow:'0 4px 18px #0002'}}>← ADEVERSE</button><IYCONTemplateHeadquarters /></> : isGuestInvitationRoute ? <GuestInvitationPage /> : <AuthGate><App /></AuthGate>}
  </React.StrictMode>,
)
