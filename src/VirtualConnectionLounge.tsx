import {useEffect,useMemo,useState} from 'react'
import {Search,MessageCircle,Globe2,Heart,Users} from 'lucide-react'
import './virtual-connection-lounge.css'

type Person=any
export default function VirtualConnectionLounge({people,onOpen}:{people:Person[];onOpen:(person:any)=>void}){
 const [query,setQuery]=useState('')
 const [kind,setKind]=useState('All')
 const [tab,setTab]=useState<'discover'|'chats'>('discover')
 const [chatRevision,setChatRevision]=useState(0)
 useEffect(()=>{const refresh=()=>setChatRevision(v=>v+1);window.addEventListener('adeverse:relationship-chat-updated',refresh);window.addEventListener('storage',refresh);return()=>{window.removeEventListener('adeverse:relationship-chat-updated',refresh);window.removeEventListener('storage',refresh)}},[])
 const recent=(person:Person)=>{try{const raw=localStorage.getItem('adeverse-relationship-chat-'+person.id);const messages=raw?JSON.parse(raw):[];return Array.isArray(messages)&&messages.length?messages[messages.length-1]:null}catch{return null}}
 const sortedChats=useMemo(()=>[...people].sort((a,b)=>{const at=Number(localStorage.getItem('adeverse-relationship-chat-updated-'+a.id)||0);const bt=Number(localStorage.getItem('adeverse-relationship-chat-updated-'+b.id)||0);return bt-at}),[people,chatRevision])
 const filtered=useMemo(()=>people.filter(p=>{
  const hay=[p.name,p.role,p.personality,p.origin,p.heritage,p.history,(p.languages||[]).join(' ')].join(' ').toLowerCase()
  return hay.includes(query.toLowerCase())&&(kind==='All'||(kind==='Women'&&p.gender==='Woman')||(kind==='Men'&&p.gender==='Man')||(kind==='Romance'&&(p.relationshipType||'').toLowerCase().includes('romantic')))
 }),[people,query,kind])
 return <section className="vcl-shell">
  <div className="vcl-heading"><div><span>YOUR SOCIAL WORLD · COMMUNICATION LOUNGE</span><h2>Meet people. Discover their stories.</h2><p>Choose a virtual friend or companion, learn about their background, then open a private conversation.</p></div><div className="vcl-count"><Users size={17}/><b>{people.length}</b><small>FICTIONAL RESIDENTS</small></div></div>
  <div className="vcl-tabs"><button className={tab==="discover"?"active":""} onClick={()=>setTab("discover")}>Discover people</button><button className={tab==="chats"?"active":""} onClick={()=>setTab("chats")}>My chats <span>{people.filter(p=>!!recent(p)).length}</span></button></div>
  {tab==="discover"&&<><div className="vcl-toolbar"><label><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search names, places, languages, interests..."/></label><div>{['All','Women','Men','Romance'].map(x=><button key={x} className={kind===x?'active':''} onClick={()=>setKind(x)}>{x}</button>)}</div></div>
  <div className="vcl-grid">{filtered.map(p=><article className="vcl-card" key={p.id}><div className="vcl-card-top"><span className="vcl-avatar">{p.name.slice(0,1).toUpperCase()}</span><span className="vcl-type">{p.relationshipType||'Friend'}</span></div><h3>{p.name}</h3><p className="vcl-role">{p.role}</p><div className="vcl-tags"><span><Globe2 size={12}/>{p.origin||'Origin profile pending'}</span><span>{p.heritage||'Heritage not specified'}</span><span>Race / broad identity: {p.race||'Not specified'}</span><span>Speaks {(p.languages||['Not specified']).join(' · ')}</span></div><p className="vcl-personality">{p.personality}</p><p className="vcl-history">{p.history||'Personal history is being developed.'}</p><button className="vcl-chat" onClick={()=>onOpen(p)}><MessageCircle size={15}/> Open conversation <Heart size={14}/></button></article>)}</div>
  {!filtered.length&&<p className="vcl-empty">No residents match that search. Try a different name, place or language.</p>}
  </>}
  {tab==="chats"&&<div className="vcl-chat-list">{sortedChats.map(p=>{const last=recent(p);return <article key={p.id}><span className="vcl-avatar">{p.name.slice(0,1).toUpperCase()}</span><div><strong>{p.name}</strong><small>{last?.text||"No messages yet — start a conversation"}</small></div><button onClick={()=>onOpen(p)}><MessageCircle size={15}/>{last?"Continue":"Message"}</button></article>})}</div>}
  <div className="vcl-note"><strong>Culture without stereotypes.</strong> Every resident has an individual personality, life story, interests and boundaries. Tribe, ethnicity, nationality, race/heritage and birthplace describe fictional character backgrounds only; they do not determine character or behaviour. These are locally simulated characters, not real people or live AI conversations yet.</div>
 </section>
}
