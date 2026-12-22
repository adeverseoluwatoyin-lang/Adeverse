import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Printer, Upload, ShieldCheck } from 'lucide-react'
import { supabase } from './lib/supabase'
import './founder-identity.css'

export default function FounderIdentity() {
  const [name, setName] = useState('Abdul Rahman Shuaib')
  const [photoPath, setPhotoPath] = useState<string | null>(null)
  const [photoUrl, setPhotoUrl] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')

  useEffect(() => {
    async function load() {
      if (!supabase) return
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) return
      const { data, error } = await supabase.from('owner_profiles')
        .select('display_name,avatar_url').eq('id', auth.user.id).maybeSingle()
      if (error) { setNotice(error.message); return }
      if (data) {
        setName(data.display_name || 'Abdul Rahman Shuaib')
        setPhotoPath(data.avatar_url || null)
        if (data.avatar_url) {
          const { data: signed } = await supabase.storage.from('owner-identity').createSignedUrl(data.avatar_url, 3600)
          setPhotoUrl(signed?.signedUrl ?? null)
        }
      }
    }
    void load()
  }, [])

  async function uploadPhoto(file?: File) {
    if (!supabase || !file) return
    if (!file.type.startsWith('image/') || file.size > 5 * 1024 * 1024) {
      setNotice('Choose a JPG, PNG or WebP image up to 5 MB.')
      return
    }
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) return
    setBusy(true)
    const path = auth.user.id + '/portrait-' + Date.now()
    const { error } = await supabase.storage.from('owner-identity').upload(path, file, { contentType: file.type })
    if (error) setNotice('Upload failed: ' + error.message)
    else {
      setPhotoPath(path)
      const { data } = await supabase.storage.from('owner-identity').createSignedUrl(path, 3600)
      setPhotoUrl(data?.signedUrl ?? null)
      setNotice('Photo uploaded. Save your profile to attach it to your identity card.')
    }
    setBusy(false)
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setBusy(true)
    const { data: auth } = await supabase.auth.getUser()
    if (!auth.user) { setNotice('Sign in again to update your profile.'); setBusy(false); return }
    const { error } = await supabase.from('owner_profiles').upsert({
      id: auth.user.id, display_name: name.trim(), avatar_url: photoPath
    })
    setNotice(error ? 'Could not save: ' + error.message : 'Founder profile saved.')
    setBusy(false)
  }

  function printCard() {
    const popup = window.open('', '_blank', 'width=760,height=560')
    if (!popup) { setNotice('Allow pop-ups to print your identity card.'); return }
    const safeName = name.replace(/[<>&"]/g, '')
    const portrait = photoUrl
      ? '<img src="' + photoUrl + '" alt="Founder portrait">'
      : '<div class="placeholder">AS</div>'
    const qr = '<img class="qr" src="https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=ADEVERSE%3AFOUNDER%3AADE-OWNER" alt="ADEVERSE identity QR code">'
    popup.document.write('<!doctype html><html><head><title>ADEVERSE Founder ID</title><style>body{font-family:Arial;background:#eef1f7;padding:30px}.card{max-width:650px;margin:auto;padding:28px;border-radius:20px;background:#101b32;color:white;border:2px solid #e5ad45}.top{display:flex;justify-content:space-between;border-bottom:1px solid #ffffff44;padding-bottom:15px}.brand{font-size:23px;font-weight:bold;letter-spacing:3px}.gold{color:#e5ad45}.body{display:flex;gap:22px;align-items:center;padding:25px 0}.body img,.placeholder{width:125px;height:145px;object-fit:cover;border-radius:12px;border:2px solid #e5ad45}.placeholder{display:grid;place-items:center;background:#263a5b;color:#e5ad45;font-size:30px;font-weight:bold}.name{font-size:24px;font-weight:bold}.meta{color:#c8d2e2;font-size:12px;line-height:2;margin-top:12px}.qr{width:88px;height:88px;padding:5px;background:#fff;border-radius:8px;margin-left:auto}.foot{border-top:1px solid #ffffff44;padding-top:14px;font-size:10px;color:#c8d2e2}@media print{body{padding:0;background:white}}</style></head><body><div class="card"><div class="top"><div><div class="brand">ADEVERSE</div><div class="gold">THE WORLD WITHIN YOUR WORLD</div></div><div class="gold">FOUNDER IDENTITY</div></div><div class="body">' + portrait + '<div><div class="name">' + safeName + '</div><div class="gold">Founder & Owner</div><div class="meta">Personal Digital Universe<br>Identity: ADE-OWNER<br>Access: Owner-controlled</div></div>' + qr + '</div><div class="foot">ONE INDIVIDUAL. MULTIPLE LIVES. UNLIMITED POSSIBILITIES.<br>Personal identity card — not a government-issued ID.</div></div><script>window.onload=function(){window.print()}</script></body></html>')
    popup.document.close()
  }

  return <div className="founder-identity-grid">
    <form className="founder-profile-panel" onSubmit={save}>
      <span className="eyebrow">FOUNDER PROFILE</span><h3>Your identity</h3>
      <div className="founder-portrait">{photoUrl ? <img src={photoUrl} alt="Founder portrait"/> : <span>AS</span>}</div>
      <label>Display name<input value={name} maxLength={100} required onChange={e => setName(e.target.value)}/></label>
      <label className="founder-upload"><Upload size={15}/> Upload profile photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => void uploadPhoto(e.target.files?.[0])}/></label>
      {notice && <p className="founder-notice">{notice}</p>}
      <button className="executive-save" disabled={busy}>{busy ? 'Please wait…' : 'Save founder profile'}</button>
    </form>
    <section className="founder-card-panel">
      <span className="eyebrow">DIGITAL IDENTITY CARD</span>
      <div className="founder-id-card"><div className="founder-id-top"><div><strong>ADEVERSE</strong><small>THE WORLD WITHIN YOUR WORLD</small></div><span>FOUNDER</span></div>
        <div className="founder-id-body">{photoUrl ? <img src={photoUrl} alt="Founder portrait"/> : <div className="founder-id-placeholder">AS</div>}
          <div><h3>{name}</h3><b>Founder & Owner</b><p>Personal Digital Universe<br/>Identity: ADE-OWNER<br/>Access: Owner-controlled</p></div>
        </div><div className="founder-id-footer"><span>ONE INDIVIDUAL. MULTIPLE LIVES. UNLIMITED POSSIBILITIES.</span><img className="founder-id-qr" src="https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=ADEVERSE%3AFOUNDER%3AADE-OWNER" alt="Non-secret ADEVERSE identity QR code"/><small>QR: ADE-OWNER</small></div></div>
      <p className="founder-disclaimer"><ShieldCheck size={14}/> Personal ADEVERSE identity card; not a government or institutional ID. The QR contains only the non-secret ADE-OWNER label and is not an authentication credential.</p>
      <button className="executive-create" type="button" onClick={printCard}><Printer size={16}/> Print / Save as PDF</button>
    </section>
  </div>
}
