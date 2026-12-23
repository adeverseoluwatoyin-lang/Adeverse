import { useState } from 'react'
import { Eye, EyeOff, Printer, ShieldCheck, Upload, IdCard } from 'lucide-react'
import './identity-tools.css'

const clean = (value: string) => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] ?? c))

export function NinReferenceCard() {
  const [nin, setNin] = useState('')
  const [name, setName] = useState('')
  const [show, setShow] = useState(false)
  const [notice, setNotice] = useState('')
  const [ninTemplate,setNinTemplate]=useState<'paper'|'navy'|'emerald'>('paper')
  const valid = /^\d{11}$/.test(nin)
  function printCard() {
    if (!valid || !name.trim()) { setNotice('Enter your full name and a valid 11-digit NIN.'); return }
    const masked = '••••••' + nin.slice(-5)
    const value = show ? nin : masked
    const w = window.open('', '_blank')
    if (!w) { setNotice('Allow pop-ups to print your reference card.'); return }
    const themes={paper:{bg:'#ffffff',ink:'#142b45',accent:'#315b80',soft:'#f1f5f9'},navy:{bg:'#102b49',ink:'#ffffff',accent:'#83c7e8',soft:'#1c4266'},emerald:{bg:'#073f35',ink:'#ffffff',accent:'#79d8b0',soft:'#15594b'}};const t=themes[ninTemplate];
    w.document.write('<!doctype html><html><head><title>Personal NIN Reference Card</title><style>body{font:14px Arial;background:#eef2f6;padding:30px}.card{max-width:620px;margin:auto;background:'+t.bg+';border:2px solid '+t.accent+';border-radius:18px;padding:28px;color:'+t.ink+'}.top{display:flex;justify-content:space-between;border-bottom:1px solid '+t.accent+';padding-bottom:16px}.tag{font-size:10px;font-weight:bold;color:'+t.accent+'}.name{font-size:24px;font-weight:bold;margin:25px 0 12px}.number{font-size:22px;letter-spacing:3px;background:'+t.soft+';color:'+t.ink+';padding:16px;border-radius:8px}.warning{margin-top:22px;padding:12px;background:#fff0e7;color:#843c16;font-weight:bold;font-size:11px;line-height:1.6}.foot{font-size:10px;opacity:.75;margin-top:16px}@media print{body{background:white}}</style></head><body><main class="card"><div class="top"><strong>PERSONAL IDENTITY REFERENCE</strong><span class="tag">PRIVATE COPY</span></div><div class="name">'+clean(name)+'</div><small>NATIONAL IDENTIFICATION NUMBER · PERSONAL REFERENCE ONLY</small><div class="number">'+clean(value)+'</div><div class="warning">NOT A VALID ID CARD · NOT ISSUED OR VERIFIED BY NIMC · NOT FOR IDENTITY VERIFICATION OR OFFICIAL TRANSACTIONS.</div><div class="foot">Keep this reference private. This document does not replace an official NIN slip or NIMC credential.</div></main><script>window.onload=()=>window.print()</script></body></html>')
    w.document.close(); setNotice('Print window opened. Store the printed copy securely.')
  }
  return <section className="identity-tool">
    <div className="identity-tool-intro"><ShieldCheck size={25}/><div><span className="eyebrow">PRIVATE PERSONAL REFERENCE</span><h3>NIN reference card</h3><p>Prepare a simple reference copy for your own records. Your NIN stays in this page's temporary form state and is not saved to ADEVERSE.</p></div></div>
    <div className="identity-form">
      <label>Full name<input value={name} maxLength={100} onChange={e=>setName(e.target.value)} placeholder="Name as shown on your record"/></label>
      <label>11-digit NIN<div className="nin-input"><input inputMode="numeric" autoComplete="off" maxLength={11} value={nin} onChange={e=>setNin(e.target.value.replace(/\D/g,'').slice(0,11))} placeholder="Enter NIN locally"/><button type="button" onClick={()=>setShow(v=>!v)} aria-label={show?'Mask NIN':'Reveal NIN'}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>
      <label>Reference card design<select value={ninTemplate} onChange={e=>setNinTemplate(e.target.value as any)}><option value="paper">Clean paper</option><option value="navy">Midnight navy</option><option value="emerald">Emerald archive</option></select></label><div className={'identity-nin-preview '+ninTemplate}><span>PERSONAL IDENTITY REFERENCE · PRIVATE COPY</span><strong>{name||'Your full name'}</strong><small>PERSONAL NIN REFERENCE · {show?'VISIBLE':'MASKED'}</small><b>{nin?(show?nin:'••••••'+nin.slice(-5)):'•••••••••••'}</b><em>NOT AN OFFICIAL ID · NOT ISSUED OR VERIFIED BY NIMC</em></div>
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
  const [cardTemplate,setCardTemplate]=useState<'executive'|'clean'|'emerald'|'horizontal'>('executive')
  const [accent,setAccent]=useState('#5ca6c8')
  const [tagline,setTagline]=useState('PRIVATE ORGANISATION IDENTITY CARD')
  const [logo,setLogo]=useState('')
  function chooseLogo(file?:File){if(!file)return;if(!file.type.startsWith('image/')||file.size>2*1024*1024){setNotice('Use a logo image up to 2 MB.');return}const reader=new FileReader();reader.onload=()=>setLogo(String(reader.result||''));reader.readAsDataURL(file)}
  function choosePhoto(file?:File) {
    if(!file) return
    if(!['image/jpeg','image/png','image/webp'].includes(file.type) || file.size>3*1024*1024){setNotice('Use JPG, PNG or WebP up to 3 MB.');return}
    const reader=new FileReader(); reader.onload=()=>setPhoto(String(reader.result)); reader.readAsDataURL(file)
  }
  function printCard(){
    if(!person.trim() || !organisation.trim()){setNotice('Add a name and organisation first.');return}
    const w=window.open('','_blank'); if(!w){setNotice('Allow pop-ups to print your card.');return}
    const portrait=photo?'<img src="'+photo+'">':'<div class="avatar">ID</div>';const logoMarkup=logo?'<img class="logo" src="'+logo+'">':'';const themes={executive:{bg:'#102b49',ink:'#fff',soft:'#b9d9e9'},clean:{bg:'#fff',ink:'#19334d',soft:'#61758a'},emerald:{bg:'#073f35',ink:'#fff',soft:'#b8ead6'},horizontal:{bg:'#f6f8fb',ink:'#1d344c',soft:'#5d7188'}};const t=themes[cardTemplate];
    w.document.write('<!doctype html><html><head><title>Custom Private Identity Card</title><style>body{font:14px Arial;background:#eef2f6;padding:30px}.card{width:800px;max-width:100%;margin:auto;padding:26px;border-radius:18px;background:'+t.bg+';color:'+t.ink+';border:3px solid '+accent+'}.brand{display:flex;align-items:center;gap:14px;font-size:22px;font-weight:bold;letter-spacing:1px}.logo{max-width:65px;max-height:55px;object-fit:contain}.sub{color:'+t.soft+';font-size:10px;letter-spacing:2px;margin-top:7px}.body{display:flex;gap:22px;align-items:center;margin:28px 0}.body img:not(.logo),.avatar{width:125px;height:145px;object-fit:cover;border-radius:10px;border:2px solid '+accent+'}.avatar{display:grid;place-items:center;font-size:30px}.person{font-size:25px;font-weight:bold}.meta{line-height:2;color:'+t.soft+';margin-top:8px}.stamp{border-top:1px solid '+accent+';padding-top:12px;font-size:10px;color:'+t.soft+';letter-spacing:1px}.horizontal .body{flex-direction:row}.clean .card{border-radius:4px}.emerald .card{border-radius:28px}.tagline{font-size:10px;letter-spacing:2px;color:'+accent+';font-weight:bold;margin-top:4px}@media print{body{background:white}}</style></head><body><main class="card '+cardTemplate+'"><div class="brand">'+logoMarkup+clean(organisation)+'</div><div class="sub">'+clean(tagline)+'</div><div class="body">'+portrait+'<div><div class="person">'+clean(person)+'</div><strong>'+clean(role||'Member')+'</strong><div class="meta">Card reference: '+clean(identifier||'Not assigned')+'</div></div></div><div class="stamp">CUSTOM DESIGN · NOT A GOVERNMENT OR OFFICIAL NATIONAL ID · VALIDITY AND AUTHORITY DETERMINED BY THE ISSUING PRIVATE ORGANISATION</div></main><script>window.onload=()=>window.print()</script></body></html>')
    w.document.close()
  }
  return <section className="identity-tool">
    <div className="identity-tool-intro"><IdCard size={25}/><div><span className="eyebrow">ORIGINAL PRIVATE CARD DESIGN</span><h3>Custom identity card maker</h3><p>Create a new card design for a private club, business, association or personal project. This tool does not copy an existing government or institutional credential.</p></div></div>
    <div className="identity-form">
      <label>Organisation / project name<input value={organisation} maxLength={80} onChange={e=>setOrganisation(e.target.value)} placeholder="Organisation name"/></label>
      <label>Cardholder full name<input value={person} maxLength={100} onChange={e=>setPerson(e.target.value)} placeholder="Full name"/></label>
      <label>Role / position<input value={role} maxLength={60} onChange={e=>setRole(e.target.value)} placeholder="Member, staff, founder…"/></label>
      <label>Private card reference<input value={identifier} maxLength={40} onChange={e=>setIdentifier(e.target.value)} placeholder="Optional reference number"/></label>
      <label>Design template<select value={cardTemplate} onChange={e=>setCardTemplate(e.target.value as any)}><option value="executive">Executive navy</option><option value="clean">Clean white</option><option value="emerald">Emerald premium</option><option value="horizontal">Horizontal modern</option></select></label><label>Accent colour<input type="color" value={accent} onChange={e=>setAccent(e.target.value)}/></label><label>Card subtitle / tagline<input value={tagline} maxLength={90} onChange={e=>setTagline(e.target.value)}/></label><label className="identity-upload"><Upload size={15}/> Add organisation logo<input type="file" accept="image/*" onChange={e=>chooseLogo(e.target.files?.[0])}/></label><label className="identity-upload"><Upload size={15}/> Add cardholder photo<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>choosePhoto(e.target.files?.[0])}/></label>
      {notice && <p role="status">{notice}</p>}
      <button className="executive-create" type="button" onClick={printCard}><Printer size={16}/> Preview / Print custom card</button>
    </div>
    <div className={'identity-custom-preview '+cardTemplate} style={{'--identity-accent':accent} as React.CSSProperties}><header>{logo&&<img src={logo} alt="Organisation logo"/>}<div><strong>{organisation||'ORGANISATION NAME'}</strong><small>{tagline}</small></div></header><div className="identity-custom-preview-body">{photo?<img src={photo} alt="Cardholder"/>:<span className="identity-custom-avatar">ID</span>}<div><b>{person||'Cardholder name'}</b><strong>{role||'Member / Position'}</strong><small>REFERENCE · {identifier||'Not assigned'}</small></div></div><footer>ORIGINAL PRIVATE DESIGN · NOT A GOVERNMENT CREDENTIAL</footer></div>
    <div className="identity-warning"><strong>Cloning boundary:</strong> You can create an original private card or archive a scan of a card you own. ADEVERSE will not reproduce government IDs, NIN slips, passports, licences, security features or verification codes.</div>
  </section>
}
