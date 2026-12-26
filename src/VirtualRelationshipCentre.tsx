import {useEffect,useMemo,useState} from 'react'
import type {FormEvent} from 'react'
import {ArrowLeft,Heart,MessageCircle,Mic,Send,Sparkles,Users,X,Volume2} from 'lucide-react'
import {supabase} from './lib/supabase'
import {virtualResidents,type VirtualCharacter} from './VirtualUniverse'
import VirtualConnectionLounge from './VirtualConnectionLounge'
import './virtual-relationship-centre.css'

type Message={from:string;text:string}
type RelationshipProfile={friendship:number;trust:number;affection:number;status:string;notes:string;milestones:{id:string;title:string;date:string}[]}
const emptyProfile:RelationshipProfile={friendship:0,trust:0,affection:0,status:'New connection',notes:'',milestones:[]}
export default function VirtualRelationshipCentre({onClose}:{onClose:()=>void}){
 const [person,setPerson]=useState<VirtualCharacter|null>(null)
 const [messages,setMessages]=useState<Message[]>([])
 const [draft,setDraft]=useState('')
 const [busy,setBusy]=useState(false)
 const [notice,setNotice]=useState('')
 const [revision,setRevision]=useState(0)
 const [relationship,setRelationship]=useState<RelationshipProfile>(emptyProfile)
 const [noteDraft,setNoteDraft]=useState('')
 const [showMilestones,setShowMilestones]=useState(false)
 const profileKey=(id:string)=>'adeverse-relationship-profile-'+id
 const loadRelationship=(id:string):RelationshipProfile=>{try{const raw=localStorage.getItem(profileKey(id));if(raw){const value=JSON.parse(raw);return {...emptyProfile,...value,milestones:Array.isArray(value.milestones)?value.milestones:[]}}}catch{}return emptyProfile}
 const saveRelationship=(id:string,value:RelationshipProfile)=>{setRelationship(value);try{localStorage.setItem(profileKey(id),JSON.stringify(value))}catch{}}
 const adjustRelationship=(key:'friendship'|'trust'|'affection',amount:number)=>{if(!person)return;saveRelationship(person.id,{...relationship,[key]:Math.max(0,Math.min(100,relationship[key]+amount))})}
 const addMilestone=()=>{if(!person)return;saveRelationship(person.id,{...relationship,milestones:[{id:String(Date.now()),title:'Meaningful conversation',date:new Date().toISOString()},...relationship.milestones].slice(0,40)});setShowMilestones(true)}
 const saveNote=()=>{if(!person||!noteDraft.trim())return;saveRelationship(person.id,{...relationship,notes:noteDraft.trim()});setNoteDraft('')}
 const exportChat=()=>{if(!person)return;const payload={character:person.name,exportedAt:new Date().toISOString(),relationship, messages};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='adeverse-'+person.name.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'-journal.json';a.click();URL.revokeObjectURL(url)}
 const clearChat=()=>{if(!person||!window.confirm('Clear this conversation from this device? This cannot be undone.'))return;try{localStorage.removeItem(historyKey(person.id));localStorage.removeItem('adeverse-relationship-chat-updated-'+person.id);const storageKey='adeverse-ai-character-conversation-'+person.id;Object.keys(localStorage).filter(k=>k.startsWith('adeverse-ai-character-conversation-')&&k.endsWith('-'+person.id)).forEach(k=>localStorage.removeItem(k))}catch{};const fresh=[{from:person.name,text:person.greeting}];setMessages(fresh);persist(person.id,fresh)}
 const historyKey=(id:string)=>'adeverse-relationship-chat-'+id
 const persist=(id:string,next:Message[])=>{try{localStorage.setItem(historyKey(id),JSON.stringify(next.slice(-100)));localStorage.setItem('adeverse-relationship-chat-updated-'+id,String(Date.now()));window.dispatchEvent(new CustomEvent('adeverse:relationship-chat-updated',{detail:{personId:id}}));setRevision(v=>v+1)}catch{}}
 const openChat=(p:VirtualCharacter)=>{setPerson(p);setRelationship(loadRelationship(p.id));setNoteDraft('');setShowMilestones(false);setNotice('');try{const raw=localStorage.getItem(historyKey(p.id));const parsed=raw?JSON.parse(raw):[];setMessages(Array.isArray(parsed)&&parsed.length?parsed:[{from:p.name,text:p.greeting}])}catch{setMessages([{from:p.name,text:p.greeting}])}}
 const send=async(e?:FormEvent)=>{e?.preventDefault();if(!person||!draft.trim()||busy)return
  const p=person, message=draft.trim(),next=[...messages,{from:'You',text:message}]
  setMessages(next);persist(p.id,next);setDraft('');setBusy(true);setNotice('')
  try{
   if(!supabase)throw new Error('Supabase is not configured.')
   const {data:session,error:sessionError}=await supabase.auth.getSession()
   const token=session.session?.access_token,userId=session.session?.user.id
   if(sessionError||!token||!userId)throw new Error('Sign in to ADEVERSE to start an AI conversation. Your message is saved locally.')
   const companionKey='virtual-universe:'+p.id
   const {data:existing,error:lookupError}=await supabase.from('adeverse_ai_companions').select('id').eq('companion_key',companionKey).maybeSingle()
   if(lookupError)throw new Error(lookupError.message)
   let companionId=existing?.id as string|undefined
   if(!companionId){const persona={personality:p.personality||'Friendly, thoughtful and curious',occupation:p.role,origin:p.origin,heritage:p.heritage,race:p.race,languages:p.languages,backstory:p.history,relationshipType:p.relationshipType||'friend',greeting:p.greeting,age:'adult fictional character',communicationStyle:'Speak naturally as this individually authored fictional character. Never infer personality from identity or origin.',boundaries:'Respect user boundaries, encourage healthy real-world relationships, and never claim to be human or conscious.'};const {data:created,error}=await supabase.from('adeverse_ai_companions').insert({owner_id:userId,companion_key:companionKey,display_name:p.name,companion_type:'friend',persona}).select('id').single();if(error||!created)throw new Error(error?.message||'Could not create private companion.');companionId=created.id}
   const storageKey='adeverse-ai-character-conversation-'+userId+'-'+p.id
   let conversationId:string|null=null;try{conversationId=localStorage.getItem(storageKey)}catch{}
   const controller=new AbortController(),timeout=window.setTimeout(()=>controller.abort(),65000)
   let answer='',finished=false
   try{
    const response=await fetch(import.meta.env.VITE_SUPABASE_URL+'/functions/v1/adeverse-ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({assistant_key:'virtual_friend',conversation_id:conversationId,companion_id:companionId,message}),signal:controller.signal})
    if(!response.ok){const data=await response.json().catch(()=>({}));throw new Error(data?.error||'AI request failed ('+response.status+').')}
    if(!response.body)throw new Error('AI response stream unavailable.')
    const reader=response.body.getReader(),decoder=new TextDecoder();let buffer=''
    const packet=(row:string)=>{if(!row.trim())return;const item=JSON.parse(row);if(item.type==='start'&&item.conversation_id){conversationId=item.conversation_id;try{localStorage.setItem(storageKey,conversationId)}catch{}}if(item.type==='delta')answer+=item.text||'';if(item.type==='done'){finished=true;if(item.answer)answer=item.answer}if(item.type==='error')throw new Error(item.error||'AI response failed.')}
    try{while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const rows=buffer.split(/\r?\n/);buffer=rows.pop()||'';for(const row of rows)packet(row)}buffer+=decoder.decode();if(buffer.trim())packet(buffer)}finally{reader.releaseLock()}
   }finally{window.clearTimeout(timeout)}
   if(!finished||!answer.trim())throw new Error('The AI response ended unexpectedly.')
   const completed=[...next,{from:p.name,text:answer.trim()}];setMessages(completed);persist(p.id,completed)
  }catch(err){const reason=err instanceof Error?err.message:'AI service unavailable.';const failed=[...next,{from:'System',text:'AI companion unavailable: '+reason+' Your message remains saved on this device.'}];setMessages(failed);persist(p.id,failed)}
  finally{setBusy(false)}
 }
 const voiceInput=()=>{const w=window as Window&{webkitSpeechRecognition?:new()=>any;SpeechRecognition?:new()=>any};const Recognition=w.SpeechRecognition||w.webkitSpeechRecognition;if(!Recognition){setNotice('Voice input is not supported in this browser.');return}const rec=new Recognition();rec.lang='en-US';rec.interimResults=false;rec.onresult=(event:any)=>setDraft(event.results?.[0]?.[0]?.transcript||'');rec.onerror=()=>setNotice('Microphone permission or voice input is unavailable.');rec.start()}
 const speak=(value:string)=>{if('speechSynthesis'in window){window.speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(value);utterance.rate=.96;window.speechSynthesis.speak(utterance)}}
 const chatCount=useMemo(()=>virtualResidents.filter(p=>{try{const data=JSON.parse(localStorage.getItem(historyKey(p.id))||'[]');return Array.isArray(data)&&data.some((m:any)=>m.from==='You')}catch{return false}}).length,[revision])
 useEffect(()=>()=>{if('speechSynthesis'in window)window.speechSynthesis.cancel()},[])
 return <div className="vrc-overlay" role="dialog" aria-modal="true" aria-label="Virtual Relationship and Human Interaction Centre">
  <header className="vrc-header"><button onClick={onClose} aria-label="Close centre"><ArrowLeft size={18}/></button><div className="vrc-brand"><span><Heart size={19}/></span><div><strong>RELATIONSHIP & HUMAN INTERACTION</strong><small>ADEVERSE · YOUR SOCIAL WORLD</small></div></div><button onClick={onClose} aria-label="Close"><X size={19}/></button></header>
  <main className="vrc-main"><section className="vrc-welcome"><div><span>MEET · CONNECT · BUILD RELATIONSHIPS</span><h1>People make a world.</h1><p>Discover fictional residents, explore their stories and build meaningful conversations in your own private social space.</p><div className="vrc-stats"><b><Users size={16}/>{virtualResidents.length} residents</b><b><MessageCircle size={16}/>{chatCount} conversations</b><b><Sparkles size={16}/>AI companions</b></div></div><div className="vrc-heart-art"><Heart size={66}/><span>CONNECTIONS</span></div></section>
  {!person?<VirtualConnectionLounge people={virtualResidents} onOpen={openChat}/>:<>
   <section className="vrc-relationship-panel">
    <div className="vrc-rel-heading"><div><span>PRIVATE CONNECTION JOURNAL</span><h2>{person.name}</h2><p>Track your fictional storyline and reflect on conversations. These scores are your own journaling tools, not a measure of another person’s real feelings.</p></div><b>{relationship.status}</b></div>
    <div className="vrc-metrics">{([{key:"friendship",label:"Friendship"},{key:"trust",label:"Trust"},{key:"affection",label:"Affection"}] as const).map(item=><article key={item.key}><div><strong>{item.label}</strong><b>{relationship[item.key]}%</b></div><div className="vrc-meter"><i style={{width:relationship[item.key]+"%"}}/></div><div className="vrc-meter-actions"><button onClick={()=>adjustRelationship(item.key,-5)}>-5</button><button onClick={()=>adjustRelationship(item.key,5)}>+5</button></div></article>)}</div>
    <div className="vrc-rel-actions"><label>Story stage<select value={relationship.status} onChange={e=>saveRelationship(person.id,{...relationship,status:e.target.value})}><option>New connection</option><option>Getting to know each other</option><option>Friend</option><option>Close friend</option><option>Trusted companion</option><option>Romantic storyline</option><option>Taking a break</option></select></label><button onClick={addMilestone}>＋ Log meaningful moment</button><button onClick={()=>setShowMilestones(v=>!v)}>Milestones ({relationship.milestones.length})</button></div>
    <div className="vrc-notes"><label htmlFor="vrc-note">Private reflection</label><textarea id="vrc-note" value={noteDraft || relationship.notes} onChange={e=>setNoteDraft(e.target.value)} placeholder="What did you learn? What would you like to discuss next time?"/><button onClick={saveNote} disabled={!noteDraft.trim()}>Save note</button></div>
    {showMilestones&&<div className="vrc-milestones">{relationship.milestones.length?relationship.milestones.map(m=><article key={m.id}><span>🏆 {m.title}</span><small>{new Date(m.date).toLocaleDateString()}</small></article>):<p>No milestones yet. Log a meaningful moment to begin your timeline.</p>}</div>}
   </section>
   <section className="vrc-chat"><div className="vrc-chat-head"><button onClick={()=>setPerson(null)}><ArrowLeft size={16}/> All people</button><div><span className="vrc-chat-avatar">{person.name.slice(0,1)}</span><div><strong>{person.name}</strong><small>{person.role} · Fictional AI character</small></div></div><div className="vrc-chat-tools"><button onClick={exportChat} title="Export this chat and relationship journal">Export</button><button onClick={clearChat} title="Clear local conversation">Clear chat</button><span className="vrc-private">PRIVATE CHAT</span></div></div><div className="vrc-messages">{messages.map((m,i)=><article key={i} className={m.from==='You'?'mine':m.from==='System'?'system':''}><small>{m.from}</small><p>{m.text}</p>{m.from!=='You'&&m.from!=='System'&&<button onClick={()=>speak(m.text)} aria-label="Read message aloud"><Volume2 size={14}/></button>}</article>)}{busy&&<div className="vrc-typing">{person.name} is thinking…</div>}</div>{notice&&<p className="vrc-notice">{notice}</p>}<form className="vrc-composer" onSubmit={send}><button type="button" onClick={voiceInput} aria-label="Voice input"><Mic size={18}/></button><input value={draft} onChange={e=>setDraft(e.target.value)} placeholder={'Message '+person.name+'…'} disabled={busy}/><button type="submit" disabled={busy||!draft.trim()} aria-label="Send message"><Send size={18}/></button></form><p className="vrc-disclaimer">These are fictional AI characters, not real people. Conversations are subject to your ADEVERSE AI privacy settings and configured provider data practices.</p></section>}
   </>}
  </main>
 </div>
}
