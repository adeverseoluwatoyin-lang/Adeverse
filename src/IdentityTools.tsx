import { useEffect, useState } from 'react'
import { Eye, EyeOff, Printer, ShieldCheck, Upload, IdCard } from 'lucide-react'
import './identity-tools.css'

const clean = (value: string) => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c] ?? c))

export function NinReferenceCard() {
  const [nin,setNin]=useState('')
  const [surname,setSurname]=useState('')
  const [firstName,setFirstName]=useState('')
  const [middleName,setMiddleName]=useState('')
  const [dob,setDob]=useState('')
  const [gender,setGender]=useState('')
  const [photo,setPhoto]=useState('')
  const [show,setShow]=useState(false)
  const [notice,setNotice]=useState('')
  const [template,setTemplate]=useState<'ivory'|'midnight'|'forest'>('ivory')
  const [qr,setQr]=useState('')
  const valid=/^\d{11}$/.test(nin)
  const fullName=[surname,firstName,middleName].filter(Boolean).join(' ')
  useEffect(()=>{let live=true;setQr('');void import('qrcode').then(mod=>{const generator=(mod.default??mod) as typeof import('qrcode');if(typeof generator.toDataURL!=='function')throw new Error('QR generator is unavailable');return generator.toDataURL('ADEVERSE PERSONAL NIN REFERENCE\nSELF-ISSUED\nNIN: '+(nin?'******'+nin.slice(-5):'NOT ENTERED'),{width:220,margin:1,errorCorrectionLevel:'M',color:{dark:'#142b3b',light:'#ffffff'}})}).then(value=>{if(live)setQr(value)}).catch(error=>{console.warn('Personal NIN reference QR could not be generated:',error);if(live)setQr('')});return()=>{live=false}},[nin])
  function choosePhoto(file?:File){if(!file)return;if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>3*1024*1024){setNotice('Use a JPG, PNG or WebP photo up to 3 MB.');return}const reader=new FileReader();reader.onload=()=>setPhoto(String(reader.result||''));reader.readAsDataURL(file)}
  function printCard(){
    if(!valid||!surname.trim()||!firstName.trim()||!dob||!gender){setNotice('Complete surname, first name, date of birth, gender and a valid 11-digit NIN.');return}
    const w=window.open('','_blank');if(!w){setNotice('Allow pop-ups to print your reference card.');return}
    const display=show?nin:'••••••'+nin.slice(-5)
    const themes={ivory:{bg:'#f8f5ed',ink:'#172c3b',muted:'#5d6e79',accent:'#9b783e',panel:'#ebe5d8'},midnight:{bg:'#102b40',ink:'#f7f4ed',muted:'#c0ced4',accent:'#d5b36d',panel:'#1c3b51'},forest:{bg:'#173c35',ink:'#f5f4e9',muted:'#c8d8ce',accent:'#c7a35b',panel:'#245348'}}
    const t=themes[template]
    const image=photo?'<img class="portrait" src="'+photo+'" alt="Passport photograph">':'<div class="portrait placeholder">PHOTO</div>'
    const qrMarkup=qr?'<img class="qr" src="'+qr+'" alt="Personal reference QR code">':'<div class="qr placeholder">QR</div>'
    w.document.write('<!doctype html><html><head><meta charset="utf-8"><title>Personal NIN Reference</title><style>*{box-sizing:border-box}body{margin:0;padding:28px;background:#e9edf0;font:14px Arial,sans-serif;color:'+t.ink+'}.card{width:860px;max-width:100%;margin:0 auto;background:'+t.bg+';border:1px solid '+t.accent+';border-radius:18px;overflow:hidden;box-shadow:0 15px 40px #152b3b22}.top{padding:19px 25px 15px;border-bottom:1px solid '+t.accent+';display:flex;justify-content:space-between;align-items:center;gap:15px}.country{font-size:10px;letter-spacing:2px;font-weight:800;color:'+t.muted+'}.title{font-family:Georgia,serif;font-size:23px;letter-spacing:.4px;margin-top:5px}.sub{font-size:9px;letter-spacing:1.5px;color:'+t.muted+';margin-top:5px}.body{display:grid;grid-template-columns:150px 1fr 112px;gap:22px;padding:24px;align-items:start}.portrait{width:145px;height:174px;object-fit:cover;border:2px solid '+t.accent+';border-radius:8px;background:'+t.panel+'}.placeholder{display:grid;place-items:center;color:'+t.muted+';font-size:12px;letter-spacing:2px}.fields{display:grid;grid-template-columns:1fr 1fr;gap:17px 20px}.field{min-width:0}.label{font-size:8px;letter-spacing:1.5px;color:'+t.muted+';font-weight:800;text-transform:uppercase}.value{font-size:15px;font-weight:700;margin-top:6px;overflow-wrap:anywhere}.nin{grid-column:1/-1;margin-top:3px;padding:13px 15px;border-radius:8px;background:'+t.panel+'}.nin .value{font-size:22px;letter-spacing:3px}.qr{width:102px;height:102px;object-fit:contain;background:#fff;padding:5px;border-radius:5px}.qrnote{text-align:center;font-size:7px;line-height:1.5;letter-spacing:1px;color:'+t.muted+';margin-top:7px}.bottom{display:flex;justify-content:space-between;align-items:center;gap:15px;padding:11px 24px;border-top:1px solid '+t.accent+';font-size:8px;color:'+t.muted+';letter-spacing:1px}.self{font-size:8px;letter-spacing:.7px;opacity:.72;font-weight:600}.notice{font-size:9px;color:'+t.muted+'}@media(max-width:620px){.body{grid-template-columns:105px 1fr;gap:14px;padding:16px}.portrait{width:100px;height:125px}.body>aside{grid-column:1/-1;display:flex;align-items:center;gap:12px}.qr{width:70px;height:70px}.title{font-size:18px}.value{font-size:12px}.nin .value{font-size:17px}}@media print{body{padding:0;background:white}.card{box-shadow:none;break-inside:avoid}}</style></head><body><main class="card"><header class="top"><div><div class="country">FEDERAL REPUBLIC OF NIGERIA</div><div class="title">Personal Identity Reference</div><div class="sub">NATIONAL IDENTIFICATION DETAILS · HOLDER-PROVIDED RECORD</div></div><div class="notice">PRIVATE RECORD</div></header><section class="body">'+image+'<div class="fields"><div class="field"><div class="label">Surname</div><div class="value">'+clean(surname)+'</div></div><div class="field"><div class="label">First name</div><div class="value">'+clean(firstName)+'</div></div><div class="field"><div class="label">Middle name</div><div class="value">'+clean(middleName||'—')+'</div></div><div class="field"><div class="label">Date of birth</div><div class="value">'+clean(dob)+'</div></div><div class="field"><div class="label">Sex / Gender</div><div class="value">'+clean(gender)+'</div></div><div class="field nin"><div class="label">National Identification Number · 11 digits</div><div class="value">'+clean(display)+'</div></div></div><aside>'+qrMarkup+'<div class="qrnote">PERSONAL REFERENCE QR<br>NOT AN NIMC VERIFICATION CODE</div></aside></section><footer class="bottom"><span class="self">SELF-ISSUED · PERSONAL REFERENCE ONLY</span><span>Keep this record secure</span></footer></main><script>window.onload=()=>window.print()</script></body></html>')
    w.document.close();setNotice('Print preview opened. Use Save as PDF to keep a private copy.')
  }
  return <section className="identity-tool nin-reference-tool">
    <div className="identity-tool-intro"><ShieldCheck size={25}/><div><span className="eyebrow">PRIVATE PERSONAL RECORD</span><h3>NIN reference card</h3><p>A private recall copy for your own registrations and records. Your information stays in this browser form and is not saved to ADEVERSE.</p></div></div>
    <div className="identity-form">
      <div className="nin-fields-grid">
        <label>Surname<input value={surname} maxLength={60} onChange={e=>setSurname(e.target.value)} placeholder="Surname"/></label>
        <label>First name<input value={firstName} maxLength={60} onChange={e=>setFirstName(e.target.value)} placeholder="First name"/></label>
        <label>Middle name<input value={middleName} maxLength={60} onChange={e=>setMiddleName(e.target.value)} placeholder="Middle name (optional)"/></label>
        <label>Date of birth<input type="date" value={dob} onChange={e=>setDob(e.target.value)}/></label>
        <label>Sex / Gender<select value={gender} onChange={e=>setGender(e.target.value)}><option value="">Select</option><option>Male</option><option>Female</option><option>Other / not specified</option></select></label>
      </div>
      <label>11-digit NIN<div className="nin-input"><input inputMode="numeric" autoComplete="off" maxLength={11} value={nin} onChange={e=>setNin(e.target.value.replace(/\D/g,'').slice(0,11))} placeholder="Enter your NIN on this device"/><button type="button" onClick={()=>setShow(v=>!v)} aria-label={show?'Mask NIN':'Reveal NIN'}>{show?<EyeOff size={17}/>:<Eye size={17}/>}</button></div></label>
      <label className="identity-upload"><Upload size={15}/> Upload passport photograph<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>choosePhoto(e.target.files?.[0])}/></label>
      {photo&&<div className="nin-photo-tools"><img src={photo} alt="Passport preview"/><button type="button" onClick={()=>setPhoto('')}>Remove photograph</button></div>}
      <label>Card finish<select value={template} onChange={e=>setTemplate(e.target.value as any)}><option value="ivory">Ivory & bronze</option><option value="midnight">Midnight blue</option><option value="forest">Heritage forest</option></select></label>
      <div className={'nin-live-card '+template}><header><div><small>FEDERAL REPUBLIC OF NIGERIA</small><strong>PERSONAL IDENTITY REFERENCE</strong><em>HOLDER-PROVIDED DETAILS</em></div>{photo?<img src={photo} alt="Passport preview"/>:<span className="nin-live-photo">PHOTO</span>}</header><div className="nin-live-name">{fullName||'YOUR FULL NAME'}</div><div className="nin-live-grid"><span>SURNAME<b>{surname||'—'}</b></span><span>FIRST NAME<b>{firstName||'—'}</b></span><span>MIDDLE NAME<b>{middleName||'—'}</b></span><span>DATE OF BIRTH<b>{dob||'—'}</b></span><span>GENDER<b>{gender||'—'}</b></span></div><div className="nin-live-number"><small>NATIONAL IDENTIFICATION NUMBER</small><b>{nin?(show?nin:'••••••'+nin.slice(-5)):'•••••••••••'}</b></div>{qr&&<div className="nin-live-qr"><img src={qr} alt="Masked personal reference QR code"/><small>PRIVATE REFERENCE · NOT OFFICIAL VERIFICATION</small></div>}<footer><span>SELF-ISSUED · PERSONAL REFERENCE ONLY</span><span>PRIVATE RECORD</span></footer></div>
      <div className="identity-privacy"><ShieldCheck size={16}/>{nin.length}/11 digits · {valid?'11-digit numeric format valid':'Enter exactly 11 digits'} · QR contains only a masked NIN reference.</div>
      {notice&&<p role="status">{notice}</p>}
      <button className="executive-create" type="button" disabled={!valid||!surname.trim()||!firstName.trim()||!dob||!gender} onClick={printCard}><Printer size={16}/> Print / Save as PDF</button>
    </div>
    <div className="identity-warning"><strong>Private reference only:</strong> NIMC details are supplied by the holder and are not verified by this tool. This is not an NIMC-issued slip or replacement credential. The QR code is an offline personal reference, not an official verification code.</div>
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
    <div className={'identity-custom-preview '+cardTemplate} style={{borderColor:accent}}><header>{logo&&<img src={logo} alt="Organisation logo"/>}<div><strong>{organisation||'ORGANISATION NAME'}</strong><small>{tagline}</small></div></header><div className="identity-custom-preview-body">{photo?<img src={photo} alt="Cardholder"/>:<span className="identity-custom-avatar">ID</span>}<div><b>{person||'Cardholder name'}</b><strong>{role||'Member / Position'}</strong><small>REFERENCE · {identifier||'Not assigned'}</small></div></div><footer>ORIGINAL PRIVATE DESIGN · NOT A GOVERNMENT CREDENTIAL</footer></div>
    <div className="identity-warning"><strong>Cloning boundary:</strong> You can create an original private card or archive a scan of a card you own. ADEVERSE will not reproduce government IDs, NIN slips, passports, licences, security features or verification codes.</div>
  </section>
}
