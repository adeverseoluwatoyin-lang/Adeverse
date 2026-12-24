import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Bot, Plus, Send, Sparkles, MessageSquare, LoaderCircle } from 'lucide-react'
import { supabase } from './lib/supabase'
import './as-creations-ai.css'

type Assistant={key:string;label:string;office:string;description:string}
type ChatMessage={id?:string;role:'user'|'assistant';content:string}
const assistants:Assistant[]=[
 {key:'creative_management',label:'Creative Management AI',office:'Creative Management Office',description:'Business coordination, project priorities and operations.'},
 {key:'graphics_design',label:'Graphics Design AI',office:'Graphics Design Studio',description:'Brand direction, layouts, design briefs and quality review.'},
 {key:'celebration',label:'Celebration AI',office:'Celebration Studio',description:'Event concepts, budgets, programmes and logistics.'},
 {key:'video_production',label:'Video Production AI',office:'Video Production Studio',description:'Scripts, storyboards, shot lists and production planning.'},
 {key:'creative_writing',label:'Creative Writing AI',office:'Project & Proposal Writing Studio',description:'Proposals, business plans, reports, speeches and scripts.'},
 {key:'client_delivery',label:'Client Delivery AI',office:'Client Delivery Centre',description:'Quality checks, handovers, delivery notes and aftercare.'},
 {key:'client_crm',label:'Client CRM AI',office:'Client Relationship Management',description:'Lead qualification, follow-up planning and client pipeline insights.'},
 {key:'finance',label:'Finance AI',office:'Finance & Billing Office',description:'Quotations, invoices, payments, expenses and cashflow.'},
 {key:'office_records',label:'Office Records AI',office:'Office Records Office',description:'Correspondence, decisions, registers and follow-up.'},
 {key:'asset_library',label:'Asset Library AI',office:'Asset Library',description:'Asset cataloguing, naming, versioning and archive hygiene.'},
 {key:'business_reporting',label:'Business Reporting AI',office:'Business Intelligence',description:'Evidence-based summaries, metrics and improvement plans.'},
]
export default function ASCreationsAI(){
 const [assistantKey,setAssistantKey]=useState(assistants[0].key)
 const [conversationId,setConversationId]=useState('')
 const [messages,setMessages]=useState<ChatMessage[]>([])
 const [input,setInput]=useState('')
 const [busy,setBusy]=useState(false)
 const [notice,setNotice]=useState('')
 const [history,setHistory]=useState<{id:string;title:string;assistant_key:string}[]>([])
 const current=useMemo(()=>assistants.find(a=>a.key===assistantKey)||assistants[0],[assistantKey])
 async function loadHistory(){
  const client=supabase
  if(!client){setNotice('Supabase is not configured.');return}
  const {data,error}=await client.from('as_ai_conversations').select('id,title,assistant_key').order('updated_at',{ascending:false}).limit(30)
  if(error){setNotice('AI history unavailable. Run migration 031 first. '+error.message);return}
  setHistory(data||[])
 }
 async function openConversation(id:string,key:string){
  const client=supabase
  if(!client){setNotice('Supabase is not configured.');return}
  setAssistantKey(key);setConversationId(id);setNotice('')
  const {data,error}=await client.from('as_ai_messages').select('id,role,content').eq('conversation_id',id).order('created_at',{ascending:true}).limit(100)
  if(error){setNotice(error.message);return}
  setMessages((data||[]) as ChatMessage[])
 }
 useEffect(()=>{void loadHistory()},[])
 function newChat(){setConversationId('');setMessages([]);setNotice('');}
 async function send(e?:FormEvent){
  e?.preventDefault()
  const prompt=input.trim()
  const client=supabase
  if(!client){setNotice('Supabase is not configured.');return}
  if(!prompt||busy)return
  setMessages(old=>[...old,{role:'user',content:prompt}]);setInput('');setBusy(true);setNotice('')
  try{
   const {data,error}=await client.functions.invoke('as-creations-ai',{body:{assistant_key:assistantKey,message:prompt,conversation_id:conversationId||null}})
   if(error)throw error
   if(data?.error)throw new Error(data.error)
   setMessages(old=>[...old,{role:'assistant',content:data.answer}])
   setConversationId(data.conversation_id)
   await loadHistory()
  }catch(error:any){setNotice(error?.message||'A&S AI could not respond.');}
  finally{setBusy(false)}
 }
 return <section className="as-ai-workspace">
  <header className="as-ai-heading"><div><small>PRIVATE BUSINESS INTELLIGENCE</small><h1><Sparkles size={25}/> A&S Creative Intelligence</h1><p>Eleven specialised assistants. One private business workspace.</p></div><button onClick={newChat}><Plus size={16}/> New conversation</button></header>
  <div className="as-ai-layout">
   <aside className="as-ai-assistants"><div className="as-ai-section-label">SPECIALISED OFFICES</div>{assistants.map(a=><button key={a.key} className={assistantKey===a.key?'active':''} onClick={()=>{setAssistantKey(a.key);newChat()}}><Bot size={17}/><span><b>{a.label}</b><small>{a.office}</small></span></button>)}
    <div className="as-ai-section-label as-ai-history-label">RECENT CONVERSATIONS</div>{history.map(h=><button key={h.id} className={conversationId===h.id?'history-active':''} onClick={()=>void openConversation(h.id,h.assistant_key)}><MessageSquare size={14}/><span><b>{h.title}</b><small>{assistants.find(a=>a.key===h.assistant_key)?.label||h.assistant_key}</small></span></button>)}
   </aside>
   <div className="as-ai-chat"><div className="as-ai-chat-top"><div><b>{current.label}</b><small>{current.description}</small></div><span>OWNER-PRIVATE · READ ONLY</span></div>
    <div className="as-ai-messages">{messages.length===0?<div className="as-ai-welcome"><div><Sparkles size={30}/></div><h2>{current.label}</h2><p>{current.description}</p><small>Ask a question about your A&S work, or request a plan, draft, analysis or checklist.</small></div>:messages.map((m,i)=><article key={m.id||i} className={'as-ai-message '+m.role}><div>{m.role==='assistant'?'A&S AI':'YOU'}</div><p>{m.content}</p></article>)}{busy&&<article className="as-ai-message assistant"><div>A&S AI</div><p><LoaderCircle className="as-ai-spinner" size={17}/> Reviewing your workspace and preparing a response…</p></article>}</div>
    {notice&&<div className="as-ai-notice">{notice}</div>}
    <form className="as-ai-composer" onSubmit={send}><textarea value={input} onChange={e=>setInput(e.target.value)} placeholder={'Message '+current.label+'…'} rows={2} maxLength={12000}/><button disabled={!input.trim()||busy}><Send size={17}/><span>{busy?'Working…':'Send'}</span></button></form>
    <div className="as-ai-footnote">AI responses can be wrong. Verify financial figures and important business decisions against your original records. Assistants can read authorised records but cannot modify them.</div>
   </div>
  </div>
 </section>
}
