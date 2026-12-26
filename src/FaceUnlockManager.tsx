import { useCallback, useEffect, useState } from 'react'
import { Fingerprint, ShieldCheck, Smartphone, Trash2, Plus, RefreshCw, X, AlertTriangle } from 'lucide-react'
import { supabase } from './lib/supabase'
import './face-unlock.css'

type Credential = { id: string; device_name: string; created_at: string; last_used_at: string | null; device_type: string | null; backed_up: boolean }

function decodeBase64Url(value: string) {
  const padded = value.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - value.length % 4) % 4)
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0))
}
function encodeBase64Url(value: ArrayBuffer) {
  return btoa(String.fromCharCode(...new Uint8Array(value))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '')
}
function serializeCredential(credential: PublicKeyCredential) {
  const response = credential.response as AuthenticatorAttestationResponse
  return {
    id: credential.id,
    rawId: encodeBase64Url(credential.rawId),
    type: credential.type,
    response: {
      clientDataJSON: encodeBase64Url(response.clientDataJSON),
      attestationObject: encodeBase64Url(response.attestationObject),
      transports: response.getTransports?.() ?? [],
    },
    clientExtensionResults: credential.getClientExtensionResults(),
    authenticatorAttachment: credential.authenticatorAttachment,
  }
}

export default function FaceUnlockManager({ onClose }: { onClose: () => void }) {
  const [items, setItems] = useState<Credential[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    if (!supabase) return
    setBusy(true); setError('')
    const { data, error: queryError } = await supabase.from('adeverse_face_credentials')
      .select('id, device_name, created_at, last_used_at, device_type, backed_up')
      .order('created_at', { ascending: false })
    if (queryError) setError(queryError.message)
    else setItems((data ?? []) as Credential[])
    setBusy(false)
  }, [])

  useEffect(() => { void load() }, [load])

  async function enroll() {
    if (!supabase || busy) return
    if (!window.isSecureContext || !navigator.credentials || !window.PublicKeyCredential) {
      setError('This browser does not support secure passkey enrollment. Open ADEVERSE over HTTPS in a compatible browser.')
      return
    }
    setBusy(true); setError(''); setMessage('')
    try {
      const { data, error: optionsError } = await supabase.functions.invoke('adeverse-face-unlock', { body: { action: 'registration-options' } })
      if (optionsError) throw new Error(optionsError.message)
      if (data?.error) throw new Error(data.error)
      const options = data.options
      options.challenge = decodeBase64Url(options.challenge)
      options.user.id = decodeBase64Url(options.user.id)
      options.excludeCredentials = (options.excludeCredentials ?? []).map((item: any) => ({ ...item, id: decodeBase64Url(item.id) }))
      const credential = await navigator.credentials.create({ publicKey: options }) as PublicKeyCredential | null
      if (!credential) throw new Error('Enrollment was cancelled.')
      const { data: result, error: verifyError } = await supabase.functions.invoke('adeverse-face-unlock', {
        body: { action: 'registration-verify', response: serializeCredential(credential), deviceName: navigator.userAgent.includes('Android') ? 'Android device' : 'This device' },
      })
      if (verifyError) throw new Error(verifyError.message)
      if (result?.error) throw new Error(result.error)
      setMessage('Face Unlock credential enrolled. Your device may use face recognition, fingerprint or its configured screen lock.')
      await load()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Face Unlock enrollment failed.')
    } finally { setBusy(false) }
  }

  async function remove(id: string) {
    if (!supabase || busy) return
    if (!window.confirm('Remove this device credential? You can enrol it again later.')) return
    setBusy(true); setError(''); setMessage('')
    const { error: deleteError } = await supabase.from('adeverse_face_credentials').delete().eq('id', id)
    if (deleteError) setError(deleteError.message)
    else { setMessage('Device credential removed.'); await load() }
    setBusy(false)
  }

  return <div className="face-unlock-overlay" role="dialog" aria-modal="true" aria-labelledby="face-unlock-title">
    <section className="face-unlock-panel">
      <header><div className="face-unlock-heading"><span><Fingerprint size={22}/></span><div><small>SECURITY & DEVICE ACCESS</small><h2 id="face-unlock-title">Face Unlock</h2><p>Manage this device's biometric passkey.</p></div></div><button className="face-unlock-close" onClick={onClose} aria-label="Close"><X size={19}/></button></header>
      <div className="face-unlock-info"><ShieldCheck size={18}/><p>Your face or fingerprint template stays inside your device's secure authenticator. ADEVERSE stores only a cryptographic public key, never your face scan.</p></div>
      {!window.isSecureContext && <div className="face-unlock-warning"><AlertTriangle size={16}/> HTTPS is required for passkey enrollment.</div>}
      <button className="face-unlock-enroll" onClick={()=>void enroll()} disabled={busy}><Plus size={17}/>{busy?'Working…':'Enrol this device'}</button>
      {error && <div className="face-unlock-error" role="alert">{error}</div>}
      {message && <div className="face-unlock-success" role="status">{message}</div>}
      <div className="face-unlock-list-head"><strong>Enrolled devices</strong><button onClick={()=>void load()} disabled={busy}><RefreshCw size={14}/> Refresh</button></div>
      {items.length===0 ? <div className="face-unlock-empty"><Smartphone size={25}/><b>No device enrolled yet</b><span>Enrol this phone to enable its built-in biometric verification for ADEVERSE.</span></div> : <div className="face-unlock-list">{items.map(item=><article key={item.id}><span className="face-unlock-device"><Smartphone size={18}/></span><div><b>{item.device_name}</b><small>Added {new Date(item.created_at).toLocaleDateString()} · {item.device_type ?? 'Platform authenticator'}</small><small>{item.backed_up?'Synced passkey':'Device-bound credential'}</small></div><button title="Remove device" aria-label={'Remove '+item.device_name} onClick={()=>void remove(item.id)} disabled={busy}><Trash2 size={16}/></button></article>)}</div>}
      <footer><ShieldCheck size={14}/> Password sign-in remains available as a recovery method. Face Unlock support depends on your phone and browser.</footer>
    </section>
  </div>
}
