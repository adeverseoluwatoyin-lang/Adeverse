import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Activity, ArrowLeft, ArrowUp, Bot, FileText, LoaderCircle, MessageSquarePlus, RefreshCw, ShieldCheck, Sparkles, Wrench } from 'lucide-react'
import { supabase } from './lib/supabase'
import './academic-office-ai.css'

type Conversation={id:string;title:string;updated_at:string}
type Message={id:string;role:'user'|'assistant';content:string;created_at:string}
type Snapshot={
 courses:{code:string;title:string}[]
 tasks:{title:string;course:string;due:string;status:string;priority:string}[]
 teamCount:number
 events:{date:string;title:string;type:string;venue:string}[]
 journal:{date:string;title:string}[]
 attendance:{date:string;session:string;status:string}[]
 assessments:{title:string;course:string;date:string;kind:string}[]
 reports:{title:string;period:string;summary:string;actions:string}[]
 support:{status:string;programme:string}[]
 resources:{title:string;type:string}[]
}
const id=()=>crypto.randomUUID()
const quickPrompts=[
 {label:'Draft an office entry',icon:FileText,prompt:'Help me draft a clear, professional entry for the Academic Director’s Office. Ask for any missing facts, then provide a ready-to-copy draft with an appropriate title and fields.'},
 {label:'Review progress',icon:Activity,prompt:'Review the current Academic Office snapshot. Identify what is progressing well, what is overdue or incomplete, gaps in the records, and the next five practical actions. Do not invent missing information.'},
 {label:'Prepare a status report',icon:Sparkles,prompt:'Prepare a concise but substantial Academic Team progress/status report from the current snapshot. Separate completed work, ongoing work, pending work, challenges, measurable indicators, and recommended next actions. Flag any data gaps.'},
 {label:'Diagnose an error',icon:Wrench,prompt:'I need help diagnosing an issue in the Academic Director’s Office. I will provide the exact error or behaviour. Explain the likely cause, what evidence is missing, and safe steps to resolve it. Do not claim to have inspected the live system.'}
]
export default function AcademicOfficeAI({snapshot,onBack}:{snapshot:Snapshot;onBack:()=>void}){
 const [conversations,setConversations]=useState<Conversation[]>([])
 const [conversationId,setConversationId]=useState<string|null>(null)
 const [messages,setMessages]=useState<Message[]>([])
 const [draft,setDraft]=useState('')
 const [busy,setBusy]=useState(false)
 const [notice,setNotice]=useState('')
 const [loading,setLoading]=useState(false)
 const progress=useMemo(()=>({courses:snapshot.courses.length,tasks:snapshot.tasks.length,completed:snapshot.tasks.filter(x=>x.status==='Completed').length,open:snapshot.tasks.filter(x=>x.status!=='Completed').length,events:snapshot.events.length,attendance:snapshot.attendance.length,reports:snapshot.reports.length}),[snapshot])
 async function loadConversations(){
  if(!supabase){setNotice('Supabase is not configured.');return}
  setLoading(true)
  const {data,error}=await supabase.from('adeverse_ai_conversations').select('id,title,updated_at').eq('assistant_key','academic').order('updated_at',{ascending:false}).limit(20)
  if(error)setNotice('Could not load AI history: '+error.message);else setConversations((data||[]) as Conversation[])
  setLoading(false)
 }
 useEffect(()=>{void loadConversations()},[])
 async function openConversation(item:Conversation){
  if(!supabase)return
  setLoading(true);setNotice('');setConversationId(item.id)
  const {data,error}=await supabase.from('adeverse_ai_messages').select('id,role,content,created_at').eq('conversation_id',item.id).order('created_at',{ascending:true}).limit(100)
  if(error)setNotice(error.message);else setMessages((data||[]) as Message[])
  setLoading(false)
 }
 function newChat(){setConversationId(null);setMessages([]);setDraft('');setNotice('')}
 async function send(event?:FormEvent){
  event?.preventDefault()
  const prompt=draft.trim()
  if(!prompt||busy)return
  if(!supabase){setNotice('Supabase is not configured.');return}
  setBusy(true);setNotice('');setDraft('')
  const userMessage:Message={id:id(),role:'user',content:prompt,created_at:new Date().toISOString()}
  const answerId=id()
  setMessages(old=>[...old,userMessage,{id:answerId,role:'assistant',content:'',created_at:new Date().toISOString()}])
  try{
   const {data:sessionData,error:sessionError}=await supabase.auth.getSession()
   const token=sessionData.session?.access_token
   if(sessionError||!token)throw new Error('Your session has expired. Sign in again and retry.')
   const snapshotText=JSON.stringify(snapshot);const officeContext='CURRENT ACADEMIC DIRECTOR OFFICE SNAPSHOT (read-only context; do not assume any unlisted activity):\n'+snapshotText.slice(0,4500)+(snapshotText.length>4500?'\n[Snapshot shortened to fit the AI request.]':'')
   const response=await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/adeverse-ai`,{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${token}`,apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({assistant_key:'academic',conversation_id:conversationId,message:'You are the Academic Director’s operations partner for U25 Microbiology. Help draft and improve office entries, structure plans, interpret the supplied progress snapshot, prepare factual status reports, identify missing records and troubleshoot pasted errors. Separate recorded facts from recommendations, never invent names, dates, attendance, outcomes or approvals, and never claim you changed or saved an office record. Ask for missing details when necessary.\\n\\n'+prompt+'\\n\\n'+officeContext})})
   if(!response.ok){const payload=await response.json().catch(()=>({}));throw new Error(payload?.error||`AI request failed (${response.status}).`)}
   if(!response.body)throw new Error('Your device could not open the AI response stream.')
   const reader=response.body.getReader(),decoder=new TextDecoder()
   let buffer='',answer='',doneReceived=false
   while(true){
    const chunk=await reader.read();if(chunk.done)break
    buffer+=decoder.decode(chunk.value,{stream:true})
    const lines=buffer.split('\n');buffer=lines.pop()||''
    for(const line of lines){if(!line.trim())continue;const packet=JSON.parse(line)
     if(packet.type==='start')setConversationId(packet.conversation_id)
     if(packet.type==='delta'&&typeof packet.text==='string'){answer+=packet.text;setMessages(old=>old.map(m=>m.id===answerId?{...m,content:answer}:m))}
     if(packet.type==='error')throw new Error(packet.error||'AI response failed.')
     if(packet.type==='done'){doneReceived=true;if(typeof packet.answer==='string')answer=packet.answer}
    }
   }
   if(!doneReceived)throw new Error('The AI response ended unexpectedly. Please retry.')
   setMessages(old=>old.map(m=>m.id===answerId?{...m,content:answer}:m))
   await loadConversations()
  }catch(error){setMessages(old=>old.filter(m=>m.id!==answerId));setNotice(error instanceof Error?error.message:'AI request failed.')}
  setBusy(false)
 }
 return <section className="academic-ai">
  <header className="academic-ai-header"><div><span>U25 MICROBIOLOGY · INTELLIGENCE SUPPORT</span><h2>Academic Director AI Partner</h2><p>Draft entries, review progress, prepare reports and troubleshoot office issues using your current records.</p></div><button onClick={onBack}><ArrowLeft size={15}/> Back to office</button></header>
  <div className="academic-ai-stats">{[['COURSES',progress.courses],['TASKS COMPLETE',progress.completed+'/'+progress.tasks],['OPEN TASKS',progress.open],['ACTIVITIES',progress.events],['ATTENDANCE RECORDS',progress.attendance],['SAVED REPORTS',progress.reports]].map(([label,value])=><article key={String(label)}><small>{label}</small><strong>{value}</strong></article>)}</div>
  <div className="academic-ai-layout">
   <aside className="academic-ai-history"><button className="academic-ai-new" onClick={newChat}><MessageSquarePlus size={15}/> New AI session</button><div className="academic-ai-history-title">RECENT ACADEMIC CHATS <button onClick={()=>void loadConversations()} aria-label="Refresh history"><RefreshCw size={13}/></button></div>{loading&&<small>Loading history…</small>}{conversations.map(c=><button key={c.id} className={conversationId===c.id?'active':''} onClick={()=>void openConversation(c)}>{c.title||'Academic discussion'}<small>{new Date(c.updated_at).toLocaleDateString()}</small></button>)}{!conversations.length&&!loading&&<small>No academic AI sessions yet.</small>}<div className="academic-ai-private"><ShieldCheck size={14}/> Private founder account · Academic assistant</div></aside>
   <div className="academic-ai-main">
    {!messages.length&&<div className="academic-ai-welcome"><div className="academic-ai-orb"><Bot size={28}/></div><span>YOUR ACADEMIC OPERATIONS PARTNER</span><h3>Turn your notes into<br/><em>clear action.</em></h3><p>I can help structure your entries and review the records already saved in this office. I will distinguish recorded facts from recommendations and flag missing information.</p><div className="academic-ai-quick">{quickPrompts.map(item=><button key={item.label} onClick={()=>setDraft(item.prompt)}><item.icon size={16}/><span>{item.label}</span></button>)}</div></div>}
    <div className="academic-ai-messages">{messages.map(m=><article key={m.id} className={'academic-ai-message '+m.role}><b>{m.role==='user'?'YOU':'ACADEMIC AI'}</b><p>{m.content||'Thinking…'}</p></article>)}{busy&&<div className="academic-ai-thinking"><LoaderCircle size={15}/> Reviewing your request and office snapshot…</div>}</div>
    {notice&&<div className="academic-ai-notice" role="status">{notice}</div>}
    <form className="academic-ai-composer" onSubmit={send}><textarea rows={3} value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();void send()}}} placeholder="Write an entry, ask for a progress review, prepare a report, or paste an error…" maxLength={6500}/><button disabled={busy||!draft.trim()} aria-label="Send to Academic AI">{busy?<LoaderCircle size={18}/>:<ArrowUp size={18}/>}</button></form>
    <small className="academic-ai-disclaimer">AI suggestions are drafts, not official approvals. Review names, dates, figures and institutional wording before saving or circulating.</small>
   </div>
  </div>
 </section>
}
