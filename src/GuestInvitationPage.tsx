import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowRight, LockKeyhole, ShieldCheck, Stars } from 'lucide-react'
import { supabase } from './lib/supabase'

export default function GuestInvitationPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [sessionReady, setSessionReady] = useState(false)
  const [signedInEmail, setSignedInEmail] = useState('')
  const [accepted, setAccepted] = useState(false)
  const token = new URLSearchParams(window.location.search).get('token') ?? ''

  useEffect(() => {
    const client = supabase
    if (!client) { setSessionReady(true); return }
    const sync = async () => {
      const { data } = await client.auth.getSession()
      setSignedInEmail(data.session?.user.email ?? '')
      setSessionReady(true)
    }
    void sync()
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => {
      setSignedInEmail(session?.user.email ?? '')
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const client = supabase
    if (!client) return
    setBusy(true); setError(''); setMessage('')
    try {
      if (mode === 'signup') {
        const { data, error: signUpError } = await client.auth.signUp({ email: email.trim().toLowerCase(), password })
        if (signUpError) throw signUpError
        if (!data.session) {
          setMessage('Account created. Confirm your email using the message from Supabase, then return to this invitation link and sign in.')
          setBusy(false)
          return
        }
        setSignedInEmail(data.user?.email ?? email)
      } else {
        const { data, error: signInError } = await client.auth.signInWithPassword({ email: email.trim().toLowerCase(), password })
        if (signInError) throw signInError
        setSignedInEmail(data.user?.email ?? email)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Authentication failed.')
    } finally { setBusy(false) }
  }

  async function accept() {
    if (!supabase || !token) return
    setBusy(true); setError(''); setMessage('')
    try {
      const { data, error: acceptError } = await supabase.functions.invoke('accept-guest-invitation', { body: { token } })
      if (acceptError) throw acceptError
      if (data?.error) throw new Error(data.error)
      setAccepted(true)
      setMessage(data?.message ?? 'Invitation accepted.')
      window.history.replaceState({}, '', window.location.pathname)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The invitation could not be accepted.')
    } finally { setBusy(false) }
  }

  if (!sessionReady) return <main className="guest-auth-screen"><section className="guest-auth-card">Checking invitation…</section></main>
  return <main className="guest-auth-screen">
    <section className="guest-auth-card">
      <div className="guest-auth-mark">A</div>
      <div className="auth-eyebrow"><Stars size={13}/> ADEVERSE GUEST NETWORK</div>
      <h1>{accepted ? 'Welcome to ADEVERSE.' : 'You’re invited.'}</h1>
      <p className="guest-auth-intro">This private invitation is personal and can only be redeemed by the email address it was sent to.</p>
      {!token && <div className="auth-error">This invitation link is missing its token. Ask the ADEVERSE owner to issue a new invitation.</div>}
      {signedInEmail && !accepted ? <>
        <div className="guest-auth-account"><ShieldCheck size={17}/> Signed in as <strong>{signedInEmail}</strong></div>
        <p className="guest-auth-intro">Continue to verify this account against the invited email address. If this is not the invited account, switch accounts first.</p>
        <button type="button" className="auth-text-button" onClick={async()=>{await supabase?.auth.signOut();setSignedInEmail('');setError('');setMessage('')}}>Use another account</button>
        <button className="auth-submit" disabled={busy || !token} onClick={()=>void accept()}>{busy?'Checking invitation…':'Accept invitation'} <ArrowRight size={17}/></button>
      </> : !accepted && token ? <>
        <div className="guest-auth-tabs"><button className={mode==='signin'?'active':''} onClick={()=>setMode('signin')}>Sign in</button><button className={mode==='signup'?'active':''} onClick={()=>setMode('signup')}>Create account</button></div>
        <form className="auth-form" onSubmit={submit}>
          <label>Invited email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="The email that received the invitation"/></label>
          <label>Password<input type="password" required minLength={8} autoComplete={mode==='signup'?'new-password':'current-password'} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/></label>
          <button className="auth-submit" disabled={busy}>{busy?'Please wait…':mode==='signup'?'Create guest account':'Sign in'} <ArrowRight size={17}/></button>
        </form>
      </> : null}
      {error && <div className="auth-error" role="alert">{error}</div>}
      {message && <div className="auth-success" role="status">{message}</div>}
      {accepted && <div className="guest-auth-account"><ShieldCheck size={17}/> Your invitation has been redeemed. Department access remains limited to spaces explicitly enabled by the owner.</div>}
      <div className="guest-auth-privacy"><LockKeyhole size={14}/> PRIVATE BY DEFAULT · INVITATION ONLY</div>
    </section>
  </main>
}
