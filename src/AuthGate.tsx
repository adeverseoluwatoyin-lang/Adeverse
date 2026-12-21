import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ArrowRight, Eye, EyeOff, LockKeyhole, ShieldCheck, Stars } from 'lucide-react'
import { hasSupabaseConfig, supabase } from './lib/supabase'

type Props = { children: ReactNode }

export default function AuthGate({ children }: Props) {
  const [sessionReady, setSessionReady] = useState(false)
  const [ownerVerified, setOwnerVerified] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function verifyOwner() {
    if (!supabase) {
      setOwnerVerified(false)
      setSessionReady(true)
      return
    }
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) {
      setOwnerVerified(false)
      setSessionReady(true)
      return
    }
    const { data, error: accessError } = await supabase
      .from('app_access')
      .select('role')
      .eq('user_id', session.user.id)
      .maybeSingle()

    if (accessError || data?.role !== 'owner') {
      await supabase.auth.signOut()
      setOwnerVerified(false)
      setError(accessError
        ? 'We could not verify owner access. Check that the app_access table and its read policy are configured.'
        : 'This account does not have ADEVERSE Founder access.')
    } else {
      setOwnerVerified(true)
      setError('')
    }
    setSessionReady(true)
  }

  useEffect(() => {
    if (!supabase) {
      setSessionReady(true)
      return
    }
    void verifyOwner()
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        setOwnerVerified(false)
        setSessionReady(true)
      } else {
        window.setTimeout(() => { void verifyOwner() }, 0)
      }
    })
    return () => listener.subscription.unsubscribe()
  }, [])

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setError('')
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (signInError) {
        const message = signInError.message.toLowerCase()
        if (message.includes('invalid login credentials')) {
          setError('Supabase could not match this email and password. Check that you are using the exact email registered under Supabase Authentication → Users. If the password is uncertain, use Forgot password to create a new one.')
        } else if (message.includes('email not confirmed')) {
          setError('This account email has not been confirmed. Confirm the email in Supabase Authentication → Users, then try again.')
        } else {
          setError(`Sign-in error: ${signInError.message}`)
        }
      } else {
        await verifyOwner()
      }
    } catch (signInException) {
      setError(signInException instanceof Error ? signInException.message : 'An unexpected sign-in error occurred.')
    } finally {
      setBusy(false)
    }
  }

  async function resetPassword() {
    if (!supabase || !email.trim()) {
      setError('Enter your account email first, then choose Forgot password.')
      return
    }
    setBusy(true)
    setError('')
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: window.location.origin,
    })
    setError(resetError
      ? 'We could not send a recovery email. Check your Supabase email settings.'
      : 'If password recovery is enabled, a reset link has been sent to your account email.')
    setBusy(false)
  }

  if (!sessionReady) return <div className="auth-loading">Verifying your private world…</div>
  if (ownerVerified) return <>{children}</>

  return <main className="auth-screen">
    <div className="auth-orbit auth-orbit-one"/><div className="auth-orbit auth-orbit-two"/>
    <section className="auth-card">
      <div className="auth-brand-mark">A<span/></div>
      <div className="auth-eyebrow"><Stars size={13}/> FOUNDER AUTHENTICATION</div>
      <h1>Welcome <em>back.</em></h1>
      <p className="auth-intro">Sign in with your registered owner credentials to enter your private digital universe.</p>
      {!hasSupabaseConfig ? <div className="auth-warning"><strong>Connection setup required</strong><span>Add the Supabase project URL and publishable key to the Vercel environment variables, then redeploy.</span></div> : <form onSubmit={signIn} className="auth-form">
        <label>Email address
          <input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="Enter your registered email"/>
        </label>
        <label>Password
          <span className="auth-password-wrap">
            <input type={showPassword ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)} placeholder="Enter your password"/>
            <button type="button" className="auth-password-toggle" onClick={()=>setShowPassword(v=>!v)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button>
          </span>
        </label>
        <div className="auth-form-options">
          <label className="auth-remember"><input type="checkbox" checked={rememberMe} onChange={e=>setRememberMe(e.target.checked)}/> Remember this device</label>
          <button type="button" className="auth-text-button" onClick={resetPassword} disabled={busy}>Forgot password?</button>
        </div>
        {error && <div className="auth-error" role="alert">{error}</div>}
        <button className="auth-submit" disabled={busy}>{busy ? 'Verifying access…' : 'Sign in to ADEVERSE'} <ArrowRight size={17}/></button>
      </form>}
      <div className="auth-privacy"><ShieldCheck size={15}/><span>FOUNDER ACCESS · PRIVATE BY DEFAULT</span></div>
      <div className="auth-note"><LockKeyhole size={13}/><span>Only the account assigned the owner role can enter. Public registration is disabled.</span></div>
    </section>
    <div className="auth-footer">ADEVERSE · THE WORLD WITHIN YOUR WORLD</div>
  </main>
}
