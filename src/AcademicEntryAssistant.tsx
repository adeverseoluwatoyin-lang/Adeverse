import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Bot, Check, LoaderCircle, Send, Sparkles, X } from 'lucide-react'
import { supabase } from './lib/supabase'
import './academic-entry-assistant.css'

type Props={section?:string}
export default function AcademicEntryAssistant({section='Academic Director Office'}:Props){
 const [open,setOpen]=useState(false),[prompt,setPrompt]=useState(''),[answer,setAnswer]=useState(''),[busy,setBusy]=useState(false),[notice,setNotice]=useState(''),[conversationId,setConversationId]=useState<string|null>(null)
 const target=useRef<HTMLInputElement|HTMLTextAreaElement|null>(null)
 useEffect(()=>{
  const remember=(event:FocusEvent)=>{const el=event.target;if(!(el instanceof HTMLInputElement||el instanceof HTMLTextAreaElement))return;if(el.closest('.academic-entry-assistant'))return;if(el.disabled||el.readOnly||el.type==='file'||el.type==='button'||el.type==='submit')return;target.current=el}
  document.addEventListener('focusin',remember);return()=>document.removeEventListener('focusin',remember)
 },[])
 const context=()=>{
  const rows=Array.from(document.querySelectorAll<HTMLElement>('.academic-form-grid label,.academic-editor label')).map(label=>{
   const control=label.querySelector('input,textarea,select') as HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement|null
   if(!control)return ''
   const name=(label.childNodes[0]?.textContent||control.getAttribute('aria-label')||control.getAttribute('placeholder')||'Field').trim()
   return name+': '+control.value
  }).filter(Boolean)
  const active=target.current,activeLabel=active?.closest('label')?.textContent?.trim()||active?.getAttribute('placeholder')||'selected field'
  return 'Current workspace: '+section+'. Focused field: '+activeLabel+'. Current visible form values:\n'+rows.join('\n').slice(0,5200)
 }
 async function generate(e?:FormEvent){
  e?.preventDefault();if(!prompt.trim()||busy)return
  if(!supabase){setNotice('AI service is not configured.');return}
  setBusy(true);setNotice('');setAnswer('')
  try{
   const {data,error}=await supabase.auth.getSession(),token=data.session?.access_token
   if(error||!token)throw new Error('Your session has expired. Sign in again.')
   const message='You are the embedded Academic Entry Writer for U25 Microbiology. The user is drafting an entry in the Academic Director Office. Follow their prompt and produce polished, directly usable text for the focused field. Preserve all supplied facts. Never invent names, dates, attendance, decisions, approvals, marks or outcomes. If facts are missing, use clear [TO BE CONFIRMED] placeholders or ask one concise question. Return the draft only unless a brief clarification is essential.\n\nUSER REQUEST:\n'+prompt.trim()+'\n\nFORM CONTEXT:\n'+context()
   const response=await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/adeverse-ai`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`,apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({assistant_key:'academic',conversation_id:conversationId,message})})
   if(!response.ok){const payload=await response.json().catch(()=>({}));throw new Error(payload?.error||`AI request failed (${response.status}).`)}
   if(!response.body)throw new Error('AI response stream is unavailable.')
   const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',result='',done=false
   while(true){const chunk=await reader.read();if(chunk.done)break;buffer+=decoder.decode(chunk.value,{stream:true});const lines=buffer.split('\n');buffer=lines.pop()||'';for(const line of lines){if(!line.trim())continue;const packet=JSON.parse(line);if(packet.type==='start'&&typeof packet.conversation_id==='string')setConversationId(packet.conversation_id);if(packet.type==='delta'&&typeof packet.text==='string'){result+=packet.text;setAnswer(result)}if(packet.type==='done'){done=true;if(typeof packet.answer==='string')result=packet.answer}if(packet.type==='error')throw new Error(packet.error||'AI response failed.')}}
   if(!done)throw new Error('The AI response ended unexpectedly. Please retry.')
   setAnswer(result)
  }catch(error){setNotice(error instanceof Error?error.message:'Could not generate the entry.')}
  finally{setBusy(false)}
 }
 function insert(){
  const el=target.current
  if(!el||!el.isConnected){setNotice('Tap the form field where this draft belongs, then choose Insert again.');return}
  const value=answer.trim();if(!value)return
  const proto=el instanceof HTMLTextAreaElement?HTMLTextAreaElement.prototype:HTMLInputElement.prototype
  const setter=Object.getOwnPropertyDescriptor(proto,'value')?.set
  setter?.call(el,value)
  el.dispatchEvent(new Event('input',{bubbles:true}))
  el.dispatchEvent(new Event('change',{bubbles:true}))
  setNotice('Draft inserted into the selected field. Review it before saving.')
  setOpen(false)
 }
 return <div className="academic-entry-assistant">
  <button className="academic-entry-launch" type="button" onClick={()=>setOpen(v=>!v)}><Sparkles size={17}/><span>AI entry writer</span></button>
  {open&&<section className="academic-entry-panel" aria-label="Academic AI entry writer">
   <header><div><Bot size={19}/><span><b>Academic AI Writer</b><small>Draft directly into your forms</small></span></div><button type="button" onClick={()=>setOpen(false)} aria-label="Close AI writer"><X size={17}/></button></header>
   <form onSubmit={generate}><textarea rows={3} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Tell the AI what you want written. Example: Draft a professional meeting summary from these notes…" maxLength={6500}/><button type="submit" disabled={busy||!prompt.trim()}>{busy?<LoaderCircle size={16}/>:<Send size={16}/>} Generate draft</button></form>
   {busy&&!answer&&<div className="academic-entry-wait"><LoaderCircle size={15}/> Preparing your draft…</div>}
   {answer&&<div className="academic-entry-result"><label>GENERATED DRAFT</label><p>{answer}</p><button type="button" onClick={insert}><Check size={16}/> Insert into selected field</button></div>}
   {notice&&<small className="academic-entry-notice" role="status">{notice}</small>}
   <small className="academic-entry-footnote">AI drafts only. It will not save official records or invent missing facts.</small>
  </section>}
 </div>
}
