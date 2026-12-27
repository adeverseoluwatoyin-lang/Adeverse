import { useEffect, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { ArrowRight, Eye, EyeOff, Fingerprint, LockKeyhole, ShieldCheck, Stars } from 'lucide-react'
import { hasSupabaseConfig, supabase } from './lib/supabase'

type Props = { children: ReactNode }

export default function AuthGate({ children }: Props) {
  const [sessionReady, setSessionReady] = useState(false)
  const [ownerVerified, setOwnerVerified] = useState(false)
  const [isRecoveryMode, setIsRecoveryMode] = useState(false)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [rememberMe, setRememberMe] = useState(true)
  const [busy, setBusy] = useState(false)
  const [passkeyBusy, setPasskeyBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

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
    // The founder's verified Supabase password session is the primary identity proof.
    // app_access remains the database/RLS role record, but a stale/missing legacy UID
    // must never sign the founder out of their own app.
    const founderEmail = 'adeverseoluwatoyin@gmail.com'
    const isFounderAccount = (session.user.email ?? '').trim().toLowerCase() === founderEmail

    const { data, error: accessError } = await supabase
      .from('app_access')
      .select('role')
      .eq('user_id', session.user.id)
      .maybeSingle()

    if (data?.role === 'owner' || isFounderAccount) {
      setOwnerVerified(true)
      setError('')
      if (isFounderAccount && data?.role !== 'owner') {
        setNotice('Founder identity verified. Your legacy owner-role record needs synchronisation; your app access is being restored.')
      }
    } else {
      // Do not destroy a valid Supabase session because a role lookup failed.
      setOwnerVerified(false)
      setError(accessError
        ? 'Your account is signed in, but owner permissions could not be checked. Contact the app owner to repair the access record.'
        : 'This account does not have ADEVERSE Founder access.')
    }
    setSessionReady(true)
  }

  useEffect(() => {
    if (!supabase) {
      setSessionReady(true)
      return
    }
    const { data: listener } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true)
        setOwnerVerified(false)
        setError('')
        setNotice('Recovery link verified. Create a new password for your ADEVERSE account.')
        setSessionReady(true)
      } else if (!session) {
        setOwnerVerified(false)
        setSessionReady(true)
      } else {
        window.setTimeout(() => { void verifyOwner() }, 0)
      }
    })
    void verifyOwner()
    return () => listener.subscription.unsubscribe()
  }, [])

  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })
      if (signInError) {
        const message = signInError.message.toLowerCase()
        if (message.includes('invalid login credentials')) {
          setError('Supabase could not match this email and password. Check the exact email registered under Supabase Authentication → Users, or use Forgot password to create a new password.')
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


  function decodePasskeyBase64Url(value: string) {
    const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4)
    return Uint8Array.from(atob(padded), c => c.charCodeAt(0))
  }

  function encodePasskeyBase64Url(value: ArrayBuffer) {
    return btoa(String.fromCharCode(...new Uint8Array(value))).replace(/\\+/g, '-').replace(/\\//g, '_').replace(/=+$/g, '')
  }

  async function signInWithPasskey() {
    if (!supabase || !email.trim()) {
      setError('Enter your ADEVERSE account email first, then choose Face ID sign-in.')
      return
    }
    if (!window.isSecureContext || !navigator.credentials || !window.PublicKeyCredential) {
      setError('This browser does not support passkey sign-in. Open ADEVERSE over HTTPS in a compatible browser.')
      return
    }
    setPasskeyBusy(true); setError(''); setNotice('')
    try {
      const { data, error: optionsError } = await supabase.functions.invoke('adeverse-face-unlock', {
        body: { action: 'authentication-options', email: email.trim().toLowerCase() },
      })
      if (optionsError) throw new Error(optionsError.message)
      if (data?.error) throw new Error(data.error)
      const options = data.options
      options.challenge = decodePasskeyBase64Url(options.challenge)
      options.allowCredentials = (options.allowCredentials ?? []).map((item: any) => ({ ...item, id: decodePasskeyBase64Url(item.id) }))
      const credential = await navigator.credentials.get({ publicKey: options }) as PublicKeyCredential | null
      if (!credential) throw new Error('Passkey sign-in was cancelled.')
      const response = credential.response as AuthenticatorAssertionResponse
      const assertion = {
        id: credential.id,
        rawId: encodePasskeyBase64Url(credential.rawId),
        type: credential.type,
        response: {
          authenticatorData: encodePasskeyBase64Url(response.authenticatorData),
          clientDataJSON: encodePasskeyBase64Url(response.clientDataJSON),
          signature: encodePasskeyBase64Url(response.signature),
          userHandle: response.userHandle ? encodePasskeyBase64Url(response.userHandle) : null,
        },
        clientExtensionResults: credential.getClientExtensionResults(),
        authenticatorAttachment: credential.authenticatorAttachment,
      }
      const { data: verified, error: verifyError } = await supabase.functions.invoke('adeverse-face-unlock', {
        body: { action: 'authentication-verify', email: email.trim().toLowerCase(), response: assertion },
      })
      if (verifyError) throw new Error(verifyError.message)
      if (verified?.error) throw new Error(verified.error)
      if (!verified?.token_hash) throw new Error('Passkey verified, but secure session handoff was unavailable. Use password sign-in.')
      const { error: sessionError } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token_hash: verified.token_hash,
        type: 'magiclink',
      })
      if (sessionError) throw new Error(sessionError.message)
      await verifyOwner()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Passkey sign-in failed. Use your password as a recovery method.')
    } finally {
      setPasskeyBusy(false)
    }
  }

  async function resetPassword() {
    if (!supabase || !email.trim()) {
      setError('Enter your account email first, then choose Forgot password.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: window.location.origin,
      })
      if (resetError) {
        setError(`We could not send a recovery email: ${resetError.message}`)
      } else {
        setNotice('If this email belongs to an ADEVERSE account, Supabase will send a password recovery link. Check your inbox and spam folder.')
      }
    } catch (resetException) {
      setError(resetException instanceof Error ? resetException.message : 'Password recovery could not be started.')
    } finally {
      setBusy(false)
    }
  }

  async function saveNewPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    if (newPassword.length < 8) {
      setError('Your new password must contain at least 8 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setError('The two passwords do not match.')
      return
    }
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })
      if (updateError) {
        setError(`Password could not be updated: ${updateError.message}. Request a fresh recovery link if this one has expired.`)
      } else {
        await supabase.auth.signOut()
        setIsRecoveryMode(false)
        setNewPassword('')
        setConfirmPassword('')
        setPassword('')
        setNotice('Your password has been updated successfully. Sign in with your new password.')
      }
    } catch (updateException) {
      setError(updateException instanceof Error ? updateException.message : 'An unexpected password update error occurred.')
    } finally {
      setBusy(false)
    }
  }

  if (!sessionReady && !isRecoveryMode) return <div className="auth-loading">Verifying your private world…</div>
  if (ownerVerified && !isRecoveryMode) return <>{children}</>

  return <main className="auth-screen">
    <div className="auth-orbit auth-orbit-one"/><div className="auth-orbit auth-orbit-two"/>
    <section className="auth-card">
      <div className="auth-brand-mark">A<span/></div>
      <div className="auth-eyebrow"><Stars size={13}/> FOUNDER AUTHENTICATION</div>
      {isRecoveryMode ? <>
        <h1>Reset <em>password.</em></h1>
        <p className="auth-intro">Choose a new secure password for your private ADEVERSE account.</p>
        <form onSubmit={saveNewPassword} className="auth-form">
          <label>New password
            <span className="auth-password-wrap">
              <input type={showNewPassword ? 'text' : 'password'} autoComplete="new-password" minLength={8} required value={newPassword} onChange={e=>setNewPassword(e.target.value)} placeholder="At least 8 characters"/>
              <button type="button" className="auth-password-toggle" onClick={()=>setShowNewPassword(v=>!v)} aria-label={showNewPassword ? 'Hide password' : 'Show password'}>{showNewPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button>
            </span>
          </label>
          <label>Confirm new password
            <input type="password" autoComplete="new-password" minLength={8} required value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Enter the new password again"/>
          </label>
          {error && <div className="auth-error" role="alert">{error}</div>}
          {notice && <div className="auth-success" role="status">{notice}</div>}
          <button className="auth-submit" disabled={busy}>{busy ? 'Updating password…' : 'Save new password'} <ArrowRight size={17}/></button>
        </form>
      </> : <>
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
          {notice && <div className="auth-success" role="status">{notice}</div>}
          <button className="auth-submit" disabled={busy || passkeyBusy}>{busy ? 'Verifying access…' : 'Sign in with password'} <ArrowRight size={17}/></button>
          <button type="button" className="auth-passkey-submit" onClick={() => void signInWithPasskey()} disabled={busy || passkeyBusy}>
            <Fingerprint size={18}/>{passkeyBusy ? 'Waiting for device verification…' : 'Sign in with Face ID / Passkey'}
          </button>
        </form>}
      </>}
      <div className="auth-privacy"><ShieldCheck size={15}/><span>FOUNDER ACCESS · PRIVATE BY DEFAULT</span></div>
      <div className="auth-note"><LockKeyhole size={13}/><span>Only the account assigned the owner role can enter. Public registration is disabled.</span></div>
    </section>
    <div className="auth-footer">ADEVERSE · THE WORLD WITHIN YOUR WORLD</div>
  </main>
}
