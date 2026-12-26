import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, BookHeart, CalendarDays, CircleUserRound, Clock3, Heart, LoaderCircle, MapPin, Plus, Search, ShieldCheck, Trash2, X } from 'lucide-react'
import { supabase } from './lib/supabase'
import './personal-memories.css'

type Memory = {
  id: string; person_name: string; connection_type: string; category: string
  first_met_on: string | null; location: string | null; notes: string | null
  lesson: string | null; important_date: string | null; created_at: string
}

const categories = ['Current Connections','Past Connections','New Acquaintances','Important People','Life Memories','Lessons from Relationships']
const emptyForm = { person_name:'', connection_type:'Friend', category:'Current Connections', first_met_on:'', location:'', notes:'', lesson:'', important_date:'' }

export default function PersonalMemories({ onClose }: { onClose: () => void }) {
  const [items,setItems] = useState<Memory[]>([])
  const [form,setForm] = useState(emptyForm)
  const [editing,setEditing] = useState<string|null>(null)
  const [showForm,setShowForm] = useState(false)
  const [busy,setBusy] = useState(false)
  const [notice,setNotice] = useState('')
  const [query,setQuery] = useState('')
  const [category,setCategory] = useState('All memories')
  const [view,setView] = useState<'cards'|'timeline'>('cards')

  async function load() {
    if (!supabase) { setNotice('Connect Supabase to securely store your private life memories.'); return }
    setBusy(true)
    const { data,error } = await supabase.from('adeverse_life_memories').select('*').order('created_at',{ascending:false}).limit(500)
    if(error) setNotice('Memory database is not ready. Run migration 202612260004 in Supabase: '+error.message)
    else setItems((data ?? []) as Memory[])
    setBusy(false)
  }
  useEffect(()=>{ void load() },[])
  const visible = useMemo(()=>items.filter(x=>(category==='All memories'||x.category===category)&&[x.person_name,x.connection_type,x.location,x.notes,x.lesson].join(' ').toLowerCase().includes(query.toLowerCase())),[items,category,query])
  const chronological = useMemo(()=>[...visible].sort((a,b)=>{
    const dateA=a.important_date||a.first_met_on||a.created_at
    const dateB=b.important_date||b.first_met_on||b.created_at
    return new Date(dateB).getTime()-new Date(dateA).getTime()
  }),[visible])
  function exportArchive(){
    const blob=new Blob([JSON.stringify({exported_at:new Date().toISOString(),archive:'ADEVERSE Personal Memories',records:items},null,2)],{type:'application/json'})
    const url=URL.createObjectURL(blob);const anchor=document.createElement('a');anchor.href=url;anchor.download='adeverse-personal-memories.json';anchor.click();URL.revokeObjectURL(url)
  }
  function openNew(){setForm(emptyForm);setEditing(null);setShowForm(true)}
  function openEdit(item:Memory){setForm({person_name:item.person_name,connection_type:item.connection_type,category:item.category,first_met_on:item.first_met_on||'',location:item.location||'',notes:item.notes||'',lesson:item.lesson||'',important_date:item.important_date||''});setEditing(item.id);setShowForm(true)}
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); if(!supabase)return
    const {data:auth}=await supabase.auth.getUser(); if(!auth.user){setNotice('Please sign in again.');return}
    setBusy(true);setNotice('')
    const payload={...form,first_met_on:form.first_met_on||null,important_date:form.important_date||null,location:form.location||null,notes:form.notes||null,lesson:form.lesson||null,owner_id:auth.user.id}
    const result=editing?await supabase.from('adeverse_life_memories').update(payload).eq('id',editing):await supabase.from('adeverse_life_memories').insert(payload)
    if(result.error)setNotice(result.error.message)
    else{setShowForm(false);setForm(emptyForm);setNotice(editing?'Memory updated.':'Memory saved privately.');await load()}
    setBusy(false)
  }
  async function remove(item:Memory){
    if(!supabase||!window.confirm('Permanently delete this memory record?'))return
    setBusy(true);const {error}=await supabase.from('adeverse_life_memories').delete().eq('id',item.id)
    if(error)setNotice(error.message);else{setItems(old=>old.filter(x=>x.id!==item.id));setNotice('Memory deleted.')}
    setBusy(false)
  }
  return <div className="pm-overlay" role="dialog" aria-modal="true" aria-label="Personal Memories and Life History">
    <section className="pm-shell">
      <header className="pm-header"><button onClick={onClose} aria-label="Back"><ArrowLeft size={18}/></button><div className="pm-brand"><span><BookHeart size={20}/></span><div><small>YOUR PRIVATE ARCHIVE</small><h2>Personal Memories & Life History</h2></div></div><button onClick={onClose} aria-label="Close"><X size={19}/></button></header>
      <section className="pm-hero"><div><span>PEOPLE · MOMENTS · LESSONS</span><h3>A life is made of<br/><em>people and moments.</em></h3><p>Keep a thoughtful, private record of people who have crossed your path, meaningful occasions and lessons worth carrying forward.</p></div><div className="pm-stat"><strong>{items.length}</strong><small>PRIVATE RECORDS</small></div></section>
      <div className="pm-privacy"><ShieldCheck size={17}/><span>Private by default. Records are stored under your signed-in account and protected by owner-only database policies. This is a personal journal, not a contact lookup service.</span></div>
      <div className="pm-actions"><label className="pm-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search people, moments or lessons"/></label><div className="pm-action-buttons"><button className="pm-view-toggle" onClick={()=>setView(view==='cards'?'timeline':'cards')}>{view==='cards'?'Timeline view':'Card view'}</button><button className="pm-view-toggle" onClick={exportArchive}>Export</button><button className="pm-add" onClick={openNew}><Plus size={16}/> Add memory</button></div></div>
      <nav className="pm-categories"><button className={category==='All memories'?'active':''} onClick={()=>setCategory('All memories')}>All memories</button>{categories.map(x=><button key={x} className={category===x?'active':''} onClick={()=>setCategory(x)}>{x}</button>)}</nav>
      {notice&&<div className="pm-notice" role="status">{notice}</div>}
      {showForm&&<form className="pm-form" onSubmit={save}><div className="pm-form-head"><div><small>{editing?'EDIT RECORD':'NEW PRIVATE RECORD'}</small><h3>{editing?'Update memory':'Preserve a memory'}</h3></div><button type="button" onClick={()=>setShowForm(false)} aria-label="Close form"><X size={18}/></button></div>
        <div className="pm-form-grid"><label>Person / memory title<input required maxLength={120} value={form.person_name} onChange={e=>setForm({...form,person_name:e.target.value})} placeholder="Name or a title for this memory"/></label><label>Connection type<input maxLength={80} value={form.connection_type} onChange={e=>setForm({...form,connection_type:e.target.value})} placeholder="Friend, mentor, teacher…"/></label><label>Archive category<select value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>{categories.map(x=><option key={x}>{x}</option>)}</select></label><label>When you met / event date<input type="date" value={form.first_met_on} onChange={e=>setForm({...form,first_met_on:e.target.value})}/></label><label>Place (optional)<input maxLength={160} value={form.location} onChange={e=>setForm({...form,location:e.target.value})} placeholder="Where you met or the event happened"/></label><label>Important date (optional)<input type="date" value={form.important_date} onChange={e=>setForm({...form,important_date:e.target.value})}/></label></div>
        <label className="pm-wide">Memory / conversation / reflection<textarea rows={4} maxLength={12000} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})} placeholder="What happened? What would you like your future self to remember?"/></label><label className="pm-wide">Lesson or personal reflection<textarea rows={3} maxLength={6000} value={form.lesson} onChange={e=>setForm({...form,lesson:e.target.value})} placeholder="What did this experience teach you?"/></label>
        <div className="pm-form-footer"><span>Keep sensitive details to a minimum. You control what you record.</span><button disabled={busy}>{busy?<LoaderCircle size={16}/>:null}{editing?'Save changes':'Save privately'}</button></div>
      </form>}
      <div className={'pm-list '+(view==='timeline'?'pm-timeline':'')}>{chronological.map(item=><article className="pm-card" key={item.id}><div className="pm-card-icon"><CircleUserRound size={20}/></div><div className="pm-card-body"><div className="pm-card-top"><div><span>{item.category}</span><h3>{item.person_name}</h3><small>{item.connection_type}</small></div><div className="pm-card-tools"><button onClick={()=>openEdit(item)}>Edit</button><button onClick={()=>void remove(item)} disabled={busy} aria-label="Delete record"><Trash2 size={15}/></button></div></div>{item.notes&&<p>{item.notes}</p>}{item.lesson&&<blockquote><Heart size={14}/>{item.lesson}</blockquote>}<div className="pm-meta">{item.first_met_on&&<span><CalendarDays size={13}/>{new Date(item.first_met_on+'T00:00:00').toLocaleDateString()}</span>}{item.location&&<span><MapPin size={13}/>{item.location}</span>}<span><Clock3 size={13}/>Saved {new Date(item.created_at).toLocaleDateString()}</span></div></div></article>)}{!busy&&visible.length===0&&<div className="pm-empty"><BookHeart size={30}/><strong>No records in this view yet.</strong><p>Add a person, occasion or reflection to begin your private archive.</p><button onClick={openNew}><Plus size={15}/> Create first memory</button></div>}</div>
      <footer className="pm-footer">YOUR STORY, YOUR RECORDS, YOUR CONTROL · PRIVATE BY DEFAULT</footer>
    </section>
  </div>
}
