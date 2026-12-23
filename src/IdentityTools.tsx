import { useState } from 'react'
import { Eye, EyeOff, Printer, ShieldCheck, Upload, IdCard } from 'lucide-react'
import './identity-tools.css'

const clean = (value: string) => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] ?? c))

export function NinReferenceCard() {
  const [nin, setNin] = useState('')
  const [name, setName] = useState('')
  const [show, setShow] = useState(false)
  const [notice, setNotice] = useState('')
  const valid = /^\\d{11}$/.test(nin)
  function printCard() {
    if (!valid || !name.trim()) { setNotice('Enter your full name and a valid 11-digit NIN.'); return }
    const masked = '••••••' + nin.slice(-5)
    const value = show ? nin : masked
    const w = window.open('', '_blank')
    if (!w) { setNotice('Allow pop-ups to print your reference card.'); return }
    w.document.write('<!doctype html><html><head><title>Personal NIN Reference Card</title><style>body{font:14px Arial;background:#eef2f6;padding:30px}.card{max-width:620px;margin:auto;background:#fff;border:2px solid #163c65;border-radius:18px;padding:28px;color:#142b45}.top{display:flex;justify-content:space-between;border-bottom:1px solid #ccd5df;padding-bottom:16px}.tag{font-size:10px;font-weight:bold;color:#9a4b18}.name{font-size:24px;font-weight:bold;margin:25px 0 12px}.number{font-size:22px;letter-spacing:3px;background:#f1f5f9;padding:16px;border-radius:8px}.warning{margin-top:22px;padding:12px;background:#fff0e7;color:#843c16;font-weight:bold;font-size:11px;line-height:1.6}.foot{font-size:10px;color:#66788a;margin-top:16px}@media print{body{background:white}}</style></head><body><main class="card"><div class="top"><strong>PERSONAL IDENTITY REFERENCE</strong><span class="tag">PRIVATE COPY</span></div><div class="name">'+clean(name)+'</div><small>NATIONAL IDENTIFICATION NUMBER · PERSONAL REFERENCE ONLY</small><div class="number">'+clean(value)+'</div><div class="warning">NOT A VALID ID CARD · NOT ISSUED OR VERIFIED BY NIMC · NOT FOR IDENTITY VERIFICATION OR OFFICIAL TRANSACTIONS.</div><div class="foot">Keep this reference private. This document does not replace an official NIN slip or NIMC credential.</div></main><script>window.onload=()=>window.print()</script></body></html>')
    w.document.close(); setNotice('Print window opened. Store the printed copy securely.')
  }
  return <section className="identity-tool">
    <div className="identity-tool-intro"><ShieldCheck size={25}/><div><span className="eyebrow">PRIVATE PERSONAL REFERENCE</span><h3>NIN reference card</h3><p>Prepare a simple reference copy for your own records. Your NIN stays in this page's temporary form state and is not saved to ADEVERSE.</p></div></div>
    <div className="identity-form">
      <label>Full name<input value={name} maxLength={100} onChange={e=>setName(e.target.value)} placeholder="Name as shown on your record"/></label>
      <label>11-digit NIN<div className="nin-input"><input inputMode="numeric" autoComplete="off" maxLength={11} value={nin} onChange={e=>setNin(e.target.value.replace(/\\D/g,'').slice(0,11))} placeholder="Enter NIN locally"/><button type="button" onClick={()=>setShow(v=>!v)} aria-label={show?'Mask NIN':'Reveal NIN'}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>
      <div className="identity-privacy"><ShieldCheck size={16}/> {nin.length}/11 digits · {valid?'Number format valid':'Enter exactly 11 digits'} · Never share this card publicly.</div>
      {notice && <p role="status">{notice}</p>}
      <button className="executive-create" type="button" disabled={!valid || !name.trim()} onClick={printCard}><Printer size={16}/> Print / Save reference card</button>
    </div>
    <div className="identity-warning"><strong>Important:</strong> This is not an NIMC-issued card and does not reproduce official NIMC design, security features, QR codes, seals or verification marks. Use official NIMC channels for an official slip or replacement.</div>
  </section>
}

export function CustomIdentityCard() {
  const [person,setPerson]=useState(''), [organisation,setOrganisation]=useState(''), [role,setRole]=useState(''), [identifier,setIdentifier]=useState('')
  const [photo,setPhoto]=useState('')
  const [notice,setNotice]=useState('')
  function choosePhoto(file?:File) {
    if(!file) return
    if(!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>3*1024*1024){setNotice('Use JPG, PNG or WebP up to 3 MB.');return}
    const reader=new FileReader(); reader.onload=()=>setPhoto(String(reader.result)); reader.readAsDataURL(file)
  }
  function printCard(){
    if(!person.trim() || !organisation.trim()){setNotice('Add a name and organisation first.');return}
    const w=window.open('','_blank'); if(!w){setNotice('Allow pop-ups to print your card.');return}
    const portrait=photo?'<img src="'+photo+'">':'<div class="avatar">ID</div>'
    w.document.write('<!doctype html><html><head><title>Custom Private Identity Card</title><style>body{font:14px Arial;background:#eef2f6;padding:30px}.card{width:800px;max-width:100%;margin:auto;padding:26px;border-radius:18px;background:#102b49;color:white;border:3px solid #5ca6c8}.brand{font-size:22px;font-weight:bold;letter-spacing:2px}.sub{color:#b9d9e9;font-size:10px;letter-spacing:2px}.body{display:flex;gap:22px;align-items:center;margin:28px 0}.body img,.avatar{width:125px;height:145px;object-fit:cover;border-radius:10px;border:2px solid #8bc5df}.avatar{display:grid;place-items:center;font-size:30px}.person{font-size:25px;font-weight:bold}.meta{line-height:2;color:#d5e5ef;margin-top:8px}.stamp{border-top:1px solid #ffffff55;padding-top:12px;font-size:10px;color:#c2d8e5;letter-spacing:1px}@media print{body{background:white}}</style></head><body><main class="card"><div class="brand">'+clean(organisation)+'</div><div class="sub">PRIVATE ORGANISATION IDENTITY CARD</div><div class="body">'+portrait+'<div><div class="person">'+clean(person)+'</div><strong>'+clean(role||'Member')+'</strong><div class="meta">Card reference: '+clean(identifier||'Not assigned')+'</div></div></div><div class="stamp">CUSTOM DESIGN · NOT A GOVERNMENT OR OFFICIAL NATIONAL ID · VALIDITY AND AUTHORITY DETERMINED BY THE ISSUING PRIVATE ORGANISATION</div></main><script>window.onload=()=>window.print()</script></body></html>')
    w.document.close()
  }
  return <section className="identity-tool">
    <div className="identity-tool-intro"><IdCard size={25}/><div><span className="eyebrow">ORIGINAL PRIVATE CARD DESIGN</span><h3>Custom identity card maker</h3><p>Create a new card design for a private club, business, association or personal project. This tool does not copy an existing government or institutional credential.</p></div></div>
    <div className="identity-form">
      <label>Organisation / project name<input value={organisation} maxLength={80} onChange={e=>setOrganisation(e.target.value)} placeholder="Organisation name"/></label>
      <label>Cardholder full name<input value={person} maxLength={100} onChange={e=>setPerson(e.target.value)} placeholder="Full name"/></label>
      <label>Role / position<input value={role} maxLength={60} onChange={e=>setRole(e.target.value)} placeholder="Member, staff, founder…"/></label>
      <label>Private card reference<input value={identifier} maxLength={40} onChange={e=>setIdentifier(e.target.value)} placeholder="Optional reference number"/></label>
      <label className="identity-upload"><Upload size={15}/> Add cardholder photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>choosePhoto(e.target.files?.[0])}/></label>
      {notice && <p role="status">{notice}</p>}
      <button className="executive-create" type="button" onClick={printCard}><Printer size={16}/> Preview / Print custom card</button>
    </div>
    <div className="identity-warning"><strong>Cloning boundary:</strong> You can create an original private card or archive a scan of a card you own. ADEVERSE will not reproduce government IDs, NIN slips, passports, licences, security features or verification codes.</div>
  </section>
}
