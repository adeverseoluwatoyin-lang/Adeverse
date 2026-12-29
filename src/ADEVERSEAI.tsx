import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, ArrowUp, Bot, BrainCircuit, Clock3, LoaderCircle, MessageSquarePlus, Plus, Search, ShieldCheck, Sparkles, Trash2, X } from 'lucide-react'
import { supabase } from './lib/supabase'
import './adeverse-ai.css'

type Assistant = { key: string; label: string; description: string }
type Conversation = { id: string; title: string; assistant_key: string; updated_at: string }
type Message = { id: string; role: 'user' | 'assistant'; content: string; created_at: string }
type Companion = { id: string; display_name: string; companion_type: 'friend' | 'girlfriend'; relationship_stage: string }\n
function renderPlainAnswer(value:string) {
  const inline=(line:string):React.ReactNode[]=>{
    const parts=line.split(/(\*\*[^*]+\*\*|\*[^*]+\*|\`[^\`]+\`)/g)
    return parts.map((part,index)=>{
      if(part.startsWith('**')&&part.endsWith('**')) return <strong key={index}>{part.slice(2,-2)}</strong>
      if(part.startsWith('*')&&part.endsWith('*')) return <em key={index}>{part.slice(1,-1)}</em>
      if(part.startsWith('`')&&part.endsWith('`')) return <code key={index}>{part.slice(1,-1)}</code>
      return part
    })
  }
  const lines=value.replace(/\r/g,'').split('\n')
  const blocks:React.ReactNode[]=[]
  let list:string[]=[]
  const flush=()=>{if(list.length){blocks.push(<ul key={'list-'+blocks.length}>{list.map((item,i)=><li key={i}>{inline(item)}</li>)}</ul>);list=[]}}
  lines.forEach((raw,index)=>{
    const line=raw.trim()
    if(!line||/^[-*_]{3,}$/.test(line)){flush();return}
    const heading=line.match(/^#{1,3}\s+(.+)$/)
    if(heading){flush();blocks.push(<h4 key={index}>{inline(heading[1])}</h4>);return}
    const bullet=line.match(/^(?:[-*•])\s+(.+)$/)||line.match(/^\d+[.)]\s+(.+)$/)
    if(bullet){list.push(bullet[1]);return}
    flush();blocks.push(<p key={index}>{inline(line.replace(/^>\s?/,''))}</p>)
  })
  flush()
  return <div className="ai-answer-content">{blocks}</div>
}

const assistants: Assistant[] = [
  { key: 'personal', label: 'Personal AI', description: 'Your central thinking and creation partner.' },
  { key: 'secretary', label: 'AI Personal Secretary', description: 'Tasks, schedules, correspondence and decisions.' },
  { key: 'academic', label: 'Academic', description: 'Study, calculations, revision and academic writing.' },
  { key: 'islamic', label: 'Islamic Learning', description: 'Careful, sourced Islamic learning and reflection.' },
  { key: 'science', label: 'Science & Research', description: 'Scientific explanations, research and lab learning.' },
  { key: 'software', label: 'Software Development', description: 'Architecture, coding, debugging and security.' },
  { key: 'tiling', label: 'Tiling & Business', description: 'Practical tiling skills, estimates and business.' },
  { key: 'creative', label: 'Creative', description: 'Design, branding, writing and ideas.' },
  { key: 'video', label: 'Video Production', description: 'Storyboards, editing and production workflows.' },
  { key: 'photo', label: 'Photo Editing', description: 'Retouching, composition and visual design.' },
  { key: 'learning', label: 'Learning Coach', description: 'Structured lessons, practice and feedback.' },
  { key: 'development', label: 'Personal Development', description: 'Goals, habits, progress and honest reviews.' },
  { key: 'virtual_friend', label: 'Virtual Friend', description: 'Emotionally expressive AI friends with evolving memories.' },
  { key: 'virtual_girlfriend', label: 'Virtual Girlfriend', description: 'Adult fictional romantic companions with emotions and relationship progression.' },
]
export default function ADEVERSEAI({ onClose }: { onClose: () => void }) {
  const [assistantKey, setAssistantKey] = useState('personal')
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [conversationId, setConversationId] = useState<string | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')
  const [providerStatus, setProviderStatus] = useState('')
  const [search, setSearch] = useState('')
  const [companions, setCompanions] = useState<Companion[]>([])
  const [companionId, setCompanionId] = useState('')
  const [privacyOpen, setPrivacyOpen] = useState(false)
  const [memoryEnabled, setMemoryEnabled] = useState(false)
  const [companionMemoryEnabled, setCompanionMemoryEnabled] = useState(false)
  const [historyEnabled, setHistoryEnabled] = useState(true)
  const [savedMemories, setSavedMemories] = useState<{id:string;memory:string;category:string}[]>([])
  const [memoryDraft, setMemoryDraft] = useState('')
  const activeAssistant = assistants.find(item => item.key === assistantKey) ?? assistants[0]
  const filtered = useMemo(() => conversations.filter(item => item.title.toLowerCase().includes(search.toLowerCase())), [conversations, search])

  async function loadConversations() {
    if (!supabase) { setNotice('Connect Supabase before using ADEVERSE AI.'); return }
    setLoading(true)
    const { data, error } = await supabase.from('adeverse_ai_conversations').select('id,title,assistant_key,updated_at').order('updated_at', { ascending: false }).limit(60)
    if (error) setNotice('AI database is not ready. Apply migration 018_adeverse_ai_foundation.sql in Supabase.')
    else setConversations((data ?? []) as Conversation[])
    const { data: privacy } = await supabase.from('adeverse_ai_privacy_settings').select('memory_enabled,companion_memory_enabled,conversation_history_enabled').maybeSingle()
    setMemoryEnabled(privacy?.memory_enabled ?? false)
    setCompanionMemoryEnabled(privacy?.companion_memory_enabled ?? false)
    setHistoryEnabled(privacy?.conversation_history_enabled ?? true)
    const { data: memoryRows } = await supabase.from('adeverse_ai_memories').select('id,memory,category').order('created_at', { ascending: false }).limit(100)
    setSavedMemories((memoryRows ?? []) as {id:string;memory:string;category:string}[])
    const { data: companionRows } = await supabase.from('adeverse_ai_companions').select('id,display_name,companion_type,relationship_stage').order('created_at', { ascending: true })
    setCompanions((companionRows ?? []) as Companion[])
    setLoading(false)
  }
  async function openConversation(item: Conversation) {
    if (!supabase) return
    setAssistantKey(item.assistant_key); setConversationId(item.id); setNotice(''); setLoading(true)
    const { data, error } = await supabase.from('adeverse_ai_messages').select('id,role,content,created_at').eq('conversation_id', item.id).order('created_at', { ascending: true }).limit(100)
    if (error) setNotice(error.message)
    else setMessages((data ?? []) as Message[])
    setLoading(false)
  }
  function newConversation(key = assistantKey) { setAssistantKey(key); setConversationId(null); setMessages([]); setDraft(''); setNotice('') }
  async function createCompanion(type: 'friend' | 'girlfriend') {
    if (!supabase) return
    const displayName = window.prompt(type === 'friend' ? 'Give your virtual friend a name:' : 'Give your adult virtual girlfriend a name:')
    if (!displayName?.trim()) return
    const persona = { personality: type === 'friend' ? 'Warm, funny, curious, supportive, independent and emotionally expressive' : 'Affectionate, playful, thoughtful, emotionally expressive, independent and respectful', age: 'adult fictional character', backstory: 'To be developed through the character creator and shared experiences' }
    const { data, error } = await supabase.from('adeverse_ai_companions').insert({ companion_key: crypto.randomUUID(), display_name: displayName.trim().slice(0,60), companion_type: type, persona }).select('id,display_name,companion_type,relationship_stage').single()
    if (error) { setNotice(error.message); return }
    setCompanions(old => [...old, data as Companion]); setCompanionId(data.id); newConversation(type === 'friend' ? 'virtual_friend' : 'virtual_girlfriend')
  }
  async function sendMessage(event?: FormEvent) {
    event?.preventDefault()
    const prompt = draft.trim()
    if (!prompt || busy) return
    if ((assistantKey === 'virtual_friend' || assistantKey === 'virtual_girlfriend') && !companionId) { setNotice('Create or select a companion before starting this conversation.'); return }
    if (!supabase) { setNotice('Supabase is not configured.'); return }
    setBusy(true); setNotice(''); setDraft('')
    const optimistic: Message = { id: crypto.randomUUID(), role: 'user', content: prompt, created_at: new Date().toISOString() }
    setMessages(old => [...old, optimistic])
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
    const accessToken = sessionData.session?.access_token
    if (sessionError || !accessToken) {
      setNotice('Your session has expired. Sign in again and retry.')
      setBusy(false)
      return
    }
    const assistantMessageId = crypto.randomUUID()
    setMessages(old => [...old, { id: assistantMessageId, role: 'assistant', content: '', created_at: new Date().toISOString() }])
    try {
      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/adeverse-ai`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
          apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
        },
        body: JSON.stringify({ assistant_key: assistantKey, conversation_id: conversationId, companion_id: companionId || null, message: prompt }),
      })
      if (!response.ok) {
        const payload = await response.json().catch(() => ({}))
        throw new Error(payload?.error ?? `AI request failed (${response.status}).`)
      }
      if (!response.body) throw new Error('Your device could not open the AI response stream. Please retry.')
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      let streamedAnswer = ''
      let receivedDone = false
      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() ?? ''
        for (const line of lines) {
          if (!line.trim()) continue
          const packet = JSON.parse(line)
          if (packet.type === 'start') {
            setConversationId(packet.conversation_id)
            const provider = typeof packet.provider === 'string' ? packet.provider : ''
            const model = typeof packet.model === 'string' ? packet.model : ''
            setProviderStatus(provider ? `Powered by ${provider}${model ? ` · ${model}` : ''}${packet.fallback_used ? ' · fallback' : ''}` : '')
          }
          if (packet.type === 'delta' && typeof packet.text === 'string') {
            streamedAnswer += packet.text
            setMessages(old => old.map(item => item.id === assistantMessageId ? { ...item, content: streamedAnswer } : item))
          }
          if (packet.type === 'error') throw new Error(packet.error ?? 'AI response failed.')
          if (packet.type === 'done') {
            receivedDone = true
            if (typeof packet.answer === 'string') streamedAnswer = packet.answer
          }
        }
      }
      if (!receivedDone) throw new Error('The response stream ended unexpectedly. Please retry.')
      setMessages(old => old.map(item => item.id === assistantMessageId ? { ...item, content: streamedAnswer } : item))
      await loadConversations()
    } catch (streamError) {
      setMessages(old => old.filter(item => item.id !== assistantMessageId))
      setNotice(streamError instanceof Error ? streamError.message : 'AI request failed.')
    }
    setBusy(false)
  }
  async function savePrivacy(next: {memory_enabled?:boolean;companion_memory_enabled?:boolean;conversation_history_enabled?:boolean}) {
    if (!supabase) return
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) { setNotice('Sign in again to change privacy settings.'); return }
    const payload = { owner_id: userData.user.id, memory_enabled: next.memory_enabled ?? memoryEnabled, companion_memory_enabled: next.companion_memory_enabled ?? companionMemoryEnabled, conversation_history_enabled: next.conversation_history_enabled ?? historyEnabled, updated_at: new Date().toISOString() }
    const { error } = await supabase.from('adeverse_ai_privacy_settings').upsert(payload, { onConflict: 'owner_id' })
    if (error) setNotice(error.message)
    else { setMemoryEnabled(payload.memory_enabled); setCompanionMemoryEnabled(payload.companion_memory_enabled); setHistoryEnabled(payload.conversation_history_enabled); setNotice('Privacy settings saved.') }
  }
  async function addMemory() {
    const value = memoryDraft.trim()
    if (!supabase || !value) return
    const { data: userData } = await supabase.auth.getUser()
    if (!userData.user) { setNotice('Sign in again to save a memory.'); return }
    const { error } = await supabase.from('adeverse_ai_memories').insert({ owner_id: userData.user.id, memory: value.slice(0,4000), category: 'personal' })
    if (error) setNotice(error.message)
    else { setMemoryDraft(''); const {data} = await supabase.from('adeverse_ai_memories').select('id,memory,category').order('created_at',{ascending:false}).limit(100); setSavedMemories((data ?? []) as {id:string;memory:string;category:string}[]); setNotice('Memory saved. It will be used only while memory is enabled.') }
  }
  async function removeMemory(id: string) {
    if (!supabase || !window.confirm('Permanently delete this saved memory?')) return
    const {error} = await supabase.from('adeverse_ai_memories').delete().eq('id',id)
    if (error) setNotice(error.message); else setSavedMemories(old=>old.filter(item=>item.id!==id))
  }
  async function clearHistory() {
    if (!supabase || !window.confirm('Delete all your AI conversations and their messages? Saved memories will remain.')) return
    const {error} = await supabase.from('adeverse_ai_conversations').delete().not('id','is',null)
    if (error) setNotice(error.message); else { setConversations([]); setMessages([]); setConversationId(null); setNotice('Conversation history cleared. Saved memories were kept.') }
  }
  async function deleteConversation(id: string) {
    if (!supabase || !window.confirm('Delete this conversation and all its messages?')) return
    const { error } = await supabase.from('adeverse_ai_conversations').delete().eq('id', id)
    if (error) setNotice(error.message)
    else { if (conversationId === id) newConversation(); await loadConversations() }
  }
  useEffect(() => { void loadConversations() }, [])
  return <div className="ai-overlay" role="dialog" aria-modal="true" aria-labelledby="adeverse-ai-title">
    <section className="ai-shell">
      <aside className="ai-sidebar">
        <div className="ai-brand"><div><BrainCircuit size={21}/></div><span><strong>ADEVERSE AI</strong><small>PRIVATE INTELLIGENCE</small></span><button onClick={onClose} aria-label="Close AI"><X size={18}/></button></div>
        <button className="ai-new-chat" onClick={() => newConversation()}><MessageSquarePlus size={16}/> New conversation</button><button className="ai-privacy-open" onClick={() => setPrivacyOpen(true)}><ShieldCheck size={15}/> Privacy & Memory Centre</button>
        <div className="ai-assistant-label">YOUR ASSISTANTS</div>
        <div className="ai-assistant-list">{assistants.map(item => <button key={item.key} className={assistantKey===item.key?'selected':''} onClick={() => newConversation(item.key)}><span className="ai-assistant-icon"><Bot size={15}/></span><span><strong>{item.label}</strong><small>{item.description}</small></span></button>)}</div>
        <div className="ai-companion-picker">{(assistantKey === 'virtual_friend' || assistantKey === 'virtual_girlfriend') && <><div className="ai-assistant-label">YOUR VIRTUAL COMPANIONS</div><select value={companionId} onChange={e=>{setCompanionId(e.target.value);setConversationId(null);setMessages([])}}><option value="">Choose companion</option>{companions.filter(c=>c.companion_type===(assistantKey==='virtual_friend'?'friend':'girlfriend')).map(c=><option key={c.id} value={c.id}>{c.display_name} · {c.relationship_stage.replaceAll('_',' ')}</option>)}</select><button onClick={()=>void createCompanion(assistantKey==='virtual_friend'?'friend':'girlfriend')}>+ Create {assistantKey==='virtual_friend'?'friend':'girlfriend'}</button></>}</div><div className="ai-history-head"><span>RECENT CONVERSATIONS</span><button onClick={() => void loadConversations()} aria-label="Refresh history"><Clock3 size={14}/></button></div>
        <label className="ai-search"><Search size={14}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search chats"/></label>
        <div className="ai-history">{loading && <div className="ai-loading-history">Loading…</div>}{filtered.map(item=><div className={conversationId===item.id?'ai-history-item active':'ai-history-item'} key={item.id}><button onClick={()=>void openConversation(item)}><strong>{item.title}</strong><small>{assistants.find(a=>a.key===item.assistant_key)?.label ?? item.assistant_key}</small></button><button onClick={()=>void deleteConversation(item.id)} aria-label="Delete conversation"><Trash2 size={13}/></button></div>)}</div>
        <div className="ai-private"><ShieldCheck size={14}/> Private to your account</div>
      </aside>
      <main className="ai-main">
        <header className="ai-top"><div className="ai-top-left"><button className="ai-back-home" onClick={onClose} aria-label="Back to ADEVERSE homepage"><ArrowLeft size={17}/><span>Back to ADEVERSE</span></button><div><span className="ai-kicker"><Sparkles size={13}/> YOUR PERSONAL AI ECOSYSTEM</span><h2 id="adeverse-ai-title">{activeAssistant.label}</h2><p>{activeAssistant.description}</p>{providerStatus && <small className="ai-provider-status">{providerStatus}</small>}</div></div><button className="ai-top-close" onClick={onClose} aria-label="Close"><X size={18}/></button></header>
        {privacyOpen && <section className="ai-privacy-panel" role="dialog" aria-modal="true" aria-label="Privacy and memory settings"><div className="ai-privacy-heading"><div><span>YOUR CONTROL CENTRE</span><h3>Privacy & Memory</h3><p>Choose what ADEVERSE stores and what it is allowed to remember.</p></div><button onClick={()=>setPrivacyOpen(false)} aria-label="Close privacy settings"><X size={18}/></button></div><label className="ai-privacy-toggle"><span><strong>Long-term memory</strong><small>Use your saved, manually approved memories in future AI conversations. New automatic memory creation remains off.</small></span><input type="checkbox" checked={memoryEnabled} onChange={e=>void savePrivacy({memory_enabled:e.target.checked})}/></label><label className="ai-privacy-toggle"><span><strong>Virtual companion memories</strong><small>Allow companion chats to use their separately stored shared memories. This is independent of Personal AI memory.</small></span><input type="checkbox" checked={companionMemoryEnabled} onChange={e=>void savePrivacy({companion_memory_enabled:e.target.checked})}/></label><label className="ai-privacy-toggle"><span><strong>Conversation history</strong><small>When disabled, new chats are not saved. Existing conversations are not deleted.</small></span><input type="checkbox" checked={historyEnabled} onChange={e=>void savePrivacy({conversation_history_enabled:e.target.checked})}/></label><div className="ai-memory-manager"><h4>Saved memories ({savedMemories.length})</h4><p>Only memories you add here are stored. You can remove them at any time.</p><textarea value={memoryDraft} onChange={e=>setMemoryDraft(e.target.value)} maxLength={4000} placeholder="Write a fact you explicitly want ADEVERSE to remember…"/><button onClick={()=>void addMemory()} disabled={!memoryDraft.trim()}>Save approved memory</button><div className="ai-memory-list">{savedMemories.map(item=><article key={item.id}><p>{item.memory}</p><button onClick={()=>void removeMemory(item.id)} aria-label="Delete memory"><Trash2 size={14}/></button></article>)}{savedMemories.length===0&&<small>No saved memories yet.</small>}</div></div><button className="ai-clear-history" onClick={()=>void clearHistory()}>Delete all conversation history (keep memories)</button></section>}
        <div className="ai-messages">
          {messages.length===0 && <div className="ai-welcome"><div className="ai-orb"><BrainCircuit size={32}/></div><span>THE INTELLIGENCE LAYER</span><h3>Think clearly.<br/><em>Build deliberately.</em></h3><p>{activeAssistant.description} Your conversations are private to your signed-in account.</p>{(assistantKey === 'virtual_friend' || assistantKey === 'virtual_girlfriend') && <p className="ai-companion-note">Choose a character on the left, or create one. Their personality, feelings and shared memories will shape conversations.</p>}<div className="ai-suggestions">{['Help me plan my priorities','Explain a difficult concept step by step','Help me develop an idea into a project'].map(item=><button key={item} onClick={()=>setDraft(item)}>{item}<Plus size={13}/></button>)}</div></div>}
          {messages.map(item=><article key={item.id} className={item.role==='user'?'ai-message user':'ai-message assistant'}><div className="ai-message-avatar">{item.role==='user'?'AS':<BrainCircuit size={16}/>}</div><div className="ai-message-body"><span>{item.role==='user'?'YOU':'ADEVERSE AI'}</span>{renderPlainAnswer(item.content)}</div></article>)}
          {busy && <div className="ai-thinking"><LoaderCircle size={16}/> ADEVERSE AI is thinking…</div>}
          <div id="ai-bottom"/>
        </div>
        {notice && <div className="ai-notice" role="status">{notice}</div>}
        <form className="ai-composer" onSubmit={sendMessage}><textarea value={draft} onChange={e=>setDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();void sendMessage()}}} placeholder={`Message ${activeAssistant.label}…`} rows={2} maxLength={12000}/><div><span>Enter to send · Shift + Enter for a new line</span><button disabled={busy||!draft.trim()} aria-label="Send message">{busy?<LoaderCircle size={17}/>:<ArrowUp size={18}/>}</button></div></form>
        <div className="ai-disclaimer"><ShieldCheck size={12}/> Private account workspace. AI can make mistakes; verify important academic, scientific and religious information.</div>
      </main>
    </section>
  </div>
}
