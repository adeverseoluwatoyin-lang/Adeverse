import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, FileText, Plus, Search, Save, Trash2, Printer, Copy, X, FolderOpen, FilePlus2, ShieldCheck } from 'lucide-react'
import { supabase } from './lib/supabase'
import './document-headquarters.css'

type Doc = { id:string; title:string; category:string; content:string; created_at:string; updated_at:string }
const templates = [
  { category:'Formal Letter', title:'Formal Correspondence', content:'[Your address]\n[Date]\n\n[Recipient name]\n[Recipient address]\n\nDear [Recipient],\n\nSUBJECT: [SUBJECT]\n\n[Write your message here. State the purpose clearly, provide relevant details and close respectfully.]\n\nYours faithfully,\n[Your name]\n[Designation]' },
  { category:'Report', title:'General Report', content:'REPORT TITLE\n\nPrepared by: [Name]\nDate: [Date]\n\n1. EXECUTIVE SUMMARY\n[Summarise the report.]\n\n2. BACKGROUND\n[Provide context.]\n\n3. OBJECTIVES\n[List the objectives.]\n\n4. FINDINGS\n[Present verified findings.]\n\n5. RECOMMENDATIONS\n[Set out practical recommendations.]\n\n6. CONCLUSION\n[Summarise the outcome.]' },
  { category:'Proposal', title:'Project Proposal', content:'PROJECT PROPOSAL\n\nSubmitted by: [Name]\nDate: [Date]\n\n1. PROJECT OVERVIEW\n[Describe the proposed project.]\n\n2. PROBLEM / NEED\n[Explain the need.]\n\n3. OBJECTIVES\n[Define measurable objectives.]\n\n4. IMPLEMENTATION PLAN\n[Describe activities, responsibilities and timeline.]\n\n5. BUDGET\n[Insert itemised estimates.]\n\n6. EXPECTED OUTCOMES\n[Describe expected results.]\n\n7. CONCLUSION\n[Close the proposal.]' },
  { category:'Meeting Minutes', title:'Meeting Minutes', content:'MEETING MINUTES\n\nMeeting: [Title]\nDate and time: [Date / Time]\nVenue: [Venue / Platform]\nChairperson: [Name]\nSecretary: [Name]\n\nATTENDANCE\n[List attendees and apologies.]\n\nAGENDA & DISCUSSIONS\n1. [Agenda item and discussion]\n\nDECISIONS / RESOLUTIONS\n[List agreed decisions.]\n\nACTION ITEMS\n[Task — Responsible person — Deadline]\n\nNEXT MEETING\n[Date / Time]\n\nPrepared by: [Name]' },
  { category:'Invoice', title:'Invoice', content:'INVOICE\n\nBusiness: [Business name]\nAddress / Contact: [Details]\nInvoice number: [Number]\nIssue date: [Date]\nDue date: [Date]\n\nBILL TO: [Client name and address]\n\nDESCRIPTION | QUANTITY | UNIT PRICE | AMOUNT\n[Item] | [Qty] | [Price] | [Amount]\n\nSubtotal: [Amount]\nTax / fees: [Amount]\nTOTAL DUE: [Amount and currency]\n\nPayment details: [Details]\nTerms: [Payment terms]' },
  { category:'Receipt', title:'Payment Receipt', content:'PAYMENT RECEIPT\n\nReceipt number: [Number]\nDate: [Date]\nReceived from: [Payer]\nAmount received: [Amount and currency]\nAmount in words: [Amount in words]\nFor: [Description / purpose]\nPayment method: [Method]\nReference: [Reference]\n\nReceived by: [Name]\nSignature: __________________' },
  { category:'Certificate', title:'Certificate of Recognition', content:'CERTIFICATE OF RECOGNITION\n\nThis certificate is presented to\n\n[RECIPIENT NAME]\n\nIn recognition of [achievement / contribution]\n\nAwarded on [date] at [place].\n\n__________________        __________________\nAuthorised signature             Name / Designation\n\n[Issuing organisation]' },
  { category:'CV / Resume', title:'Professional CV', content:'[FULL NAME]\n[Phone] · [Email] · [Location]\n\nPROFESSIONAL SUMMARY\n[Brief professional profile.]\n\nEDUCATION\n[Institution] — [Qualification] — [Dates]\n\nEXPERIENCE\n[Role / Organisation / Dates]\n• [Responsibility or achievement]\n\nSKILLS\n[List relevant skills.]\n\nPROJECTS / ACHIEVEMENTS\n[Selected work and outcomes.]\n\nREFERENCES\nAvailable on request.' },
  { category:'Contract', title:'Basic Agreement Outline', content:'AGREEMENT\n\nDate: [Date]\nParties: [Full legal names and addresses]\n\n1. PURPOSE AND SCOPE\n[Describe the arrangement.]\n\n2. RESPONSIBILITIES\n[Set out each party’s obligations.]\n\n3. PAYMENT / CONSIDERATION\n[State amounts, currency and due dates, if applicable.]\n\n4. TERM AND TERMINATION\n[State duration and termination process.]\n\n5. CONFIDENTIALITY / DATA\n[State applicable obligations.]\n\n6. DISPUTE RESOLUTION\n[Describe an agreed process.]\n\n7. SIGNATURES\n[Party A] __________________  [Party B] __________________\n\nDrafting outline only. Obtain qualified legal review before signing.' },
  { category:'Presentation Plan', title:'Presentation Outline', content:'PRESENTATION TITLE\nSubtitle / presenter / date\n\nSLIDE 1 — INTRODUCTION\n[Opening and context]\n\nSLIDE 2 — OBJECTIVES\n[What the audience should learn]\n\nSLIDE 3 — BACKGROUND\n[Key context]\n\nSLIDE 4 — MAIN CONTENT\n[Core points and evidence]\n\nSLIDE 5 — EXAMPLES / CASE STUDY\n[Illustration]\n\nSLIDE 6 — CONCLUSION\n[Key takeaways]\n\nSLIDE 7 — QUESTIONS\n[Discussion prompt]' },
]
const emptyDoc = { title:'', category:'Letter', content:'' }
export default function DocumentHeadquarters({onClose}:{onClose:()=>void}) {
 const [docs,setDocs]=useState<Doc[]>([])
 const [selected,setSelected]=useState<string|null>(null)
 const [form,setForm]=useState(emptyDoc)
 const [query,setQuery]=useState('')
 const [busy,setBusy]=useState(false)
 const [message,setMessage]=useState('')
 const [userId,setUserId]=useState<string|null>(null)
 const [ready,setReady]=useState(false)
 const load=useCallback(async()=>{
  if(!supabase){setMessage('Supabase is not configured.');setReady(true);return}
  const {data:{user}}=await supabase.auth.getUser()
  if(!user){setMessage('Sign in to access your private document archive.');setReady(true);return}
  setUserId(user.id)
  const {data,error}=await supabase.from('personal_documents').select('id,title,category,content,created_at,updated_at').eq('owner_id',user.id).order('updated_at',{ascending:false}).limit(500)
  if(error)setMessage('Document storage is not ready: '+error.message+'. Apply migration 020.')
  else {setDocs((data??[]) as Doc[]);setMessage('')}
  setReady(true)
 },[])
 useEffect(()=>{void load()},[load])
 const filtered=useMemo(()=>docs.filter(d=>(d.title+' '+d.category+' '+d.content).toLowerCase().includes(query.toLowerCase())),[docs,query])
 function newDoc(){setSelected(null);setForm(emptyDoc);setMessage('')}
 function useTemplate(index:number){const t=templates[index];setSelected(null);setForm({title:t.title,category:t.category,content:t.content});setMessage('Template loaded. Edit the content, then save it as your own document.')}
 async function save(e:FormEvent){e.preventDefault();if(!supabase||!userId)return;if(!form.title.trim()||!form.content.trim()){setMessage('Add a title and document content first.');return}setBusy(true);setMessage('')
  const payload={title:form.title.trim(),category:form.category,content:form.content,owner_id:userId}
  const result=selected?await supabase.from('personal_documents').update(payload).eq('id',selected).eq('owner_id',userId).select('id').single():await supabase.from('personal_documents').insert(payload).select('id').single()
  if(result.error)setMessage('Could not save: '+result.error.message)
  else {setSelected(result.data.id);await load();setMessage('Document saved securely to your private archive.')}
  setBusy(false)
 }
 async function remove(){if(!supabase||!selected||!userId||!window.confirm('Permanently delete this document?'))return;const {error}=await supabase.from('personal_documents').delete().eq('id',selected).eq('owner_id',userId);if(error)setMessage('Could not delete: '+error.message);else{setDocs(old=>old.filter(d=>d.id!==selected));newDoc();setMessage('Document deleted.')}}
 function openDoc(d:Doc){setSelected(d.id);setForm({title:d.title,category:d.category,content:d.content});setMessage('')}
 function duplicate(){setSelected(null);setForm(old=>({...old,title:old.title+' (copy)'}));setMessage('Copy prepared. Save to add it as a separate document.')}
 function print(){const win=window.open('','_blank');if(!win){setMessage('Allow pop-ups to print or save as PDF.');return}const safe=(s:string)=>s.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));win.document.write('<!doctype html><html><head><title>'+safe(form.title)+'</title><style>body{font:12pt Georgia,serif;line-height:1.65;color:#17212b;max-width:850px;margin:45px auto;padding:0 30px}h1{font:700 20pt Arial,sans-serif;border-bottom:2px solid #234e83;padding-bottom:14px}pre{white-space:pre-wrap;font:12pt Georgia,serif}@page{size:A4;margin:20mm}</style></head><body><h1>'+safe(form.title)+'</h1><pre>'+safe(form.content)+'</pre><script>window.onload=()=>window.print()<\/script></body></html>');win.document.close()}
 const categories=['Letter','Report','Proposal','Presentation Plan','Certificate','CV / Resume','Invoice','Receipt','Contract','Meeting Minutes','Other']
 return <div className="dh-overlay"><div className="dh-shell"><header className="dh-header"><button onClick={onClose}><ArrowLeft size={16}/> ADEVERSE</button><div><small>PERSONAL DOCUMENT PRODUCTION</small><h1>Document & Template Headquarters</h1></div><span><ShieldCheck size={14}/> PRIVATE</span><button aria-label="Close" onClick={onClose}><X size={18}/></button></header>
 <div className="dh-layout"><aside className="dh-sidebar"><div className="dh-side-title"><FolderOpen size={17}/> DOCUMENT ARCHIVE</div><div className="dh-search"><Search size={15}/><input placeholder="Search your documents" value={query} onChange={e=>setQuery(e.target.value)}/></div><button className="dh-new" onClick={newDoc}><Plus size={15}/> New document</button><div className="dh-list">{filtered.map(d=><button key={d.id} className={selected===d.id?'active':''} onClick={()=>openDoc(d)}><FileText size={15}/><span><b>{d.title}</b><small>{d.category} · {new Date(d.updated_at).toLocaleDateString()}</small></span></button>)}{ready&&filtered.length===0&&<p>{query?'No matching documents.':'Your saved documents will appear here.'}</p>}</div><div className="dh-private"><ShieldCheck size={14}/> Only your signed-in account can access these records.</div></aside>
 <main className="dh-main"><div className="dh-heading"><div><span>CREATE · EDIT · ORGANISE</span><h2>{selected?'Edit document':'Document Studio'}</h2><p>Create letters, reports, proposals, business records and reusable document drafts.</p></div><select aria-label="Load template" defaultValue="" onChange={e=>{if(e.target.value!=='')useTemplate(Number(e.target.value));e.target.value=''}}><option value="">Start from a template…</option>{templates.map((t,i)=><option value={i} key={t.title}>{t.category} — {t.title}</option>)}</select></div>
 <form className="dh-editor" onSubmit={save}><div className="dh-fields"><label>Document title<input value={form.title} onChange={e=>setForm({...form,title:e.target.value})} placeholder="Give this document a title" required/></label><label>Category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{categories.map(c=><option key={c}>{c}</option>)}</select></label></div><label className="dh-content-label">Document content<textarea value={form.content} onChange={e=>setForm({...form,content:e.target.value})} placeholder="Write or paste your document here…" rows={18} required/></label><div className="dh-actions"><button className="primary" type="submit" disabled={busy||!userId}><Save size={15}/>{busy?'Saving…':'Save document'}</button><button type="button" onClick={print} disabled={!form.content.trim()}><Printer size={15}/> Print / Save PDF</button><button type="button" onClick={duplicate} disabled={!form.content.trim()}><Copy size={15}/> Duplicate</button>{selected&&<button className="danger" type="button" onClick={()=>void remove()}><Trash2 size={15}/> Delete</button>}</div>{message&&<p className="dh-message" role="status">{message}</p>}</form>
 <div className="dh-note"><FilePlus2 size={17}/><div><b>Reusable templates and secure records</b><p>Choose a template above, customise it, and save it to your private archive. Print / Save PDF uses your browser’s print dialog. Contracts are drafting outlines, not legal advice. Presentation plans are editable outlines; full PowerPoint export is not yet implemented.</p></div></div>
 </main></div></div></div>
}
