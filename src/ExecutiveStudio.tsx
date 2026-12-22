import { useMemo, useState } from 'react'
import { Award, CalendarDays, Image as ImageIcon, Printer, ShieldCheck } from 'lucide-react'
import './executive-studio.css'

type StudioKind = 'invitation' | 'certificate' | 'poster'

const today = () => new Date().toISOString().slice(0, 10)
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, char => { const entities: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }; return entities[char] ?? char })

export default function ExecutiveStudio() {
  const [kind, setKind] = useState<StudioKind>('invitation')
  const [title, setTitle] = useState('You are warmly invited')
  const [recipient, setRecipient] = useState('')
  const [body, setBody] = useState('Join me for a special occasion. Your presence will make the moment memorable.')
  const [date, setDate] = useState(today())
  const [venue, setVenue] = useState('')
  const [signature, setSignature] = useState('Abdul Rahman Shuaib')
  const [accent, setAccent] = useState('#c89b45')

  const labels = useMemo(() => ({
    invitation: { eyebrow: 'A PERSONAL INVITATION', action: 'Prepare invitation' },
    certificate: { eyebrow: 'CERTIFICATE OF RECOGNITION', action: 'Prepare certificate' },
    poster: { eyebrow: 'PERSONAL ANNOUNCEMENT', action: 'Prepare poster' },
  }[kind]), [kind])

  function printDesign() {
    const popup = window.open('', '_blank', 'width=900,height=700')
    if (!popup) return
    const safe = {
      title: escapeHtml(title), recipient: escapeHtml(recipient), body: escapeHtml(body),
      date: escapeHtml(date), venue: escapeHtml(venue), signature: escapeHtml(signature),
      eyebrow: labels.eyebrow,
    }
    const certificate = kind === 'certificate'
    popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${safe.title}</title><style>
      *{box-sizing:border-box}body{margin:0;padding:24px;background:#eef1f6;font-family:Georgia,serif;color:#18243a}
      .sheet{width:100%;max-width:900px;min-height:620px;margin:auto;padding:58px;border:8px double ${accent};background:#fff;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center}
      .brand{font:800 13px Arial,sans-serif;letter-spacing:5px;color:#172b49}.eyebrow{margin:35px 0 18px;font:700 12px Arial,sans-serif;letter-spacing:3px;color:${accent}}
      h1{font-size:42px;line-height:1.15;margin:0 0 22px;color:#172b49}.recipient{font-size:29px;font-weight:bold;margin:14px 0 20px}
      .body{max-width:650px;font-size:18px;line-height:1.8;white-space:pre-wrap}.meta{margin-top:24px;font:13px Arial,sans-serif;line-height:2;color:#59677d}
      .signature{margin-top:55px;padding-top:10px;min-width:240px;border-top:1px solid #9ba5b5;font:italic 18px Georgia,serif}.signature small{display:block;margin-top:7px;font:10px Arial,sans-serif;color:#68758a}
      .foot{margin-top:36px;font:9px Arial,sans-serif;color:#7a8494;letter-spacing:1px}
      @page{size:A4 landscape;margin:10mm}@media print{body{padding:0;background:#fff}.sheet{max-width:none;min-height:185mm;break-inside:avoid}}
    </style></head><body><main class="sheet"><div class="brand">ADEVERSE</div><div class="eyebrow">${safe.eyebrow}</div><h1>${safe.title}</h1>
      ${certificate ? '<div>THIS IS PRESENTED TO</div>' : ''}
      ${safe.recipient ? '<div class="recipient">' + safe.recipient + '</div>' : ''}
      <div class="body">${safe.body}</div>
      <div class="meta">${safe.date ? 'Date: ' + safe.date : ''}${safe.venue ? '<br>Venue: ' + safe.venue : ''}</div>
      <div class="signature">${safe.signature}<small>PERSONAL SIGNATURE</small></div>
      <div class="foot">PERSONAL ADEVERSE DESIGN · NOT AN INSTITUTIONAL OR GOVERNMENT DOCUMENT</div></main><script>window.onload=()=>window.print()</script></body></html>`)
    popup.document.close()
  }

  return <section className="executive-studio">
    <div className="studio-intro"><div><span className="eyebrow">PERSONAL DESIGN & DOCUMENT STUDIO</span><h3>Create a polished personal design.</h3><p>Prepare invitations, personal posters and certificates, then print or save them as PDF.</p></div><span className="studio-mark"><Award size={25}/></span></div>
    <div className="studio-layout">
      <form className="studio-controls" onSubmit={event => { event.preventDefault(); printDesign() }}>
        <label>Design type<select value={kind} onChange={event => setKind(event.target.value as StudioKind)}><option value="invitation">Invitation</option><option value="certificate">Certificate</option><option value="poster">Personal poster</option></select></label>
        <label>Main heading<input value={title} onChange={event => setTitle(event.target.value)} maxLength={90} required/></label>
        <label>{kind === 'certificate' ? 'Recipient name' : 'Name / recipient (optional)'}<input value={recipient} onChange={event => setRecipient(event.target.value)} maxLength={100} placeholder="Enter a name"/></label>
        <label>Message / description<textarea rows={5} value={body} onChange={event => setBody(event.target.value)} maxLength={900}/></label>
        <div className="studio-row"><label><CalendarDays size={13}/> Date<input type="date" value={date} onChange={event => setDate(event.target.value)}/></label><label>Accent<input type="color" value={accent} onChange={event => setAccent(event.target.value)}/></label></div>
        <label>Venue / additional detail<input value={venue} onChange={event => setVenue(event.target.value)} maxLength={140} placeholder="Optional venue or detail"/></label>
        <label>Signature name<input value={signature} onChange={event => setSignature(event.target.value)} maxLength={100}/></label>
        <button className="executive-create" type="submit"><Printer size={16}/> Print / Save as PDF</button>
      </form>
      <div className="studio-preview-wrap"><div className="studio-preview" style={{ borderColor: accent }}>
        <div className="studio-preview-brand">ADEVERSE</div><span className="studio-preview-eyebrow" style={{ color: accent }}>{labels.eyebrow}</span>
        <h2>{title || 'Your heading'}</h2>{kind === 'certificate' && <small>THIS IS PRESENTED TO</small>}
        {recipient && <strong>{recipient}</strong>}<p>{body}</p>
        <div className="studio-preview-meta">{date && <span>{new Date(date + 'T00:00:00').toLocaleDateString()}</span>}{venue && <span>{venue}</span>}</div>
        <div className="studio-preview-signature">{signature}<small>PERSONAL SIGNATURE</small></div>
        <footer>PERSONAL ADEVERSE DESIGN · NOT AN INSTITUTIONAL DOCUMENT</footer>
      </div><p className="studio-preview-note"><ImageIcon size={14}/> Live preview · A4 landscape print layout <ShieldCheck size={14}/></p></div>
    </div>
  </section>
}
