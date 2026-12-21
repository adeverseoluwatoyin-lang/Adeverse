import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ArrowRight, LockKeyhole, ShieldCheck, Stars } from 'lucide-react'
import { hasSupabaseConfig, supabase } from './lib/supabase'

type Props = { children: ReactNode }

export default function AuthGate({ children }: Props) {
  const [sessionReady, setSessionReady] = useState(false)
  const [signedIn, setSignedIn] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!supabase) { setSessionReady(true); return }
    supabase.auth.getSession().then(({ data }) => {
      setSignedIn(Boolean(data.session))
      setSessionReady(true)
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedIn(Boolean(session))
      setSessionReady(true)
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true); setError('')
    const { error: signInError } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (signInError) setError(signInError.message)
    setBusy(false)
  }

  if (!sessionReady) return <div className="auth-loading">Preparing your private world…</div>
  if (signedIn) return <>{children}</>

  return <main className="auth-screen">
    <div className="auth-orbit auth-orbit-one"/><div className="auth-orbit auth-orbit-two"/>
    <section className="auth-card">
      <div className="auth-brand-mark">A<span/></div>
      <div className="auth-eyebrow"><Stars size={13}/> YOUR PRIVATE DIGITAL UNIVERSE</div>
      <h1>Welcome <em>back.</em></h1>
      <p className="auth-intro">Your world is personal. Sign in to continue where your ambitions left off.</p>
      {!hasSupabaseConfig ? <div className="auth-warning"><strong>Connection setup required</strong><span>Add your Supabase project URL and publishable key to the app environment before signing in.</span></div> : <form onSubmit={signIn} className="auth-form">
        <label>Email address<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
        <label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/></label>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <button className="auth-submit" disabled={busy}>{busy ? 'Signing in…' : 'Enter ADEVERSE'} <ArrowRight size={17}/></button>
      </form>}
      <div className="auth-privacy"><ShieldCheck size={15}/><span>OWNER ACCESS ONLY · PRIVATE BY DEFAULT</span></div>
      <div className="auth-note"><LockKeyhole size={13}/> Accounts are created by the owner through Supabase. Public registration is intentionally disabled.</div>
    </section>
    <div className="auth-footer">ADEVERSE · THE WORLD WITHIN YOUR WORLD</div>
  </main>
}
