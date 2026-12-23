import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from './lib/supabase'
import { Users, Plus, Search, Phone, Mail, CalendarClock, MessageSquare, Clock3, Save, X, Download } from 'lucide-react'
import './as-client-crm.css'

type Client = { id:string; name:string; phone:string; email:string; address:string; notes:string; relationship_stage:string; lead_source:string; next_follow_up:string|null; last_contacted_at:string|null; created_at:string }
type Interaction = { id:string; interaction_type:string; subject:string; notes:string; outcome:string; occurred_at:string; follow_up_date:string|null }

const stages=['Lead','Contacted','Qualified','Proposal sent','Active client','Repeat client','Inactive','Lost']
const sources=['Direct enquiry','Referral','Social media','WhatsApp','Website','Returning client','Walk-in','Other']
const blank={name:'',phone:'',email:'',address:'',notes:'',relationship_stage:'Lead',lead_source:'Direct enquiry',next_follow_up:''}

export default function ASClientCRM({userId,onRefresh}:{userId:string|null;onRefresh:()=>void}){
 const [clients,setClients]=useState<Client[]>([])
 const [selectedId,setSelectedId]=useState('')
 const [interactions,setInteractions]=useState<Interaction[]>([])
 const [search,setSearch]=useState('')
 const [stageFilter,setStageFilter]=useState('All')
 const [showForm,setShowForm]=useState(false)
 const [editing,setEditing]=useState(false)
 const [form,setForm]=useState({...blank})
 const [log,setLog]=useState({interaction_type:'Call',subject:'',notes:'',outcome:'',follow_up_date:''})
 const [busy,setBusy]=useState(false)
 const [message,setMessage]=useState('')
 const db:any=supabase
 const selected=clients.find(c=>c.id===selectedId)||null

 async function loadClients(){
  if(!db||!userId)return
  const {data,error}=await db.from('as_clients').select('*').order('updated_at',{ascending:false}).limit(500)
  if(error){setMessage('Could not load client CRM: '+error.message);return}
  const rows=(data??[]) as Client[]
  setClients(rows)
  if(!selectedId&&rows.length)setSelectedId(rows[0].id)
  else if(selectedId&&!rows.some(c=>c.id===selectedId))setSelectedId(rows[0]?.id||'')
 }
 async function loadInteractions(clientId:string){
  if(!db||!userId||!clientId){setInteractions([]);return}
  const {data,error}=await db.from('as_client_interactions').select('*').eq('client_id',clientId).order('occurred_at',{ascending:false}).limit(100)
  if(error){setMessage('Interaction history unavailable: '+error.message+'. Check migration 029.');return}
  setInteractions((data??[]) as Interaction[])
 }
 useEffect(()=>{void loadClients()},[userId])
 useEffect(()=>{void loadInteractions(selectedId)},[selectedId,userId])

 const visible=useMemo(()=>clients.filter(c=>{
  const matches=(c.name+' '+c.phone+' '+c.email+' '+c.lead_source).toLowerCase().includes(search.toLowerCase())
  return matches&&(stageFilter==='All'||c.relationship_stage===stageFilter)
 }),[clients,search,stageFilter])
 const count=(stage:string)=>clients.filter(c=>c.relationship_stage===stage).length
 const overdue=clients.filter(c=>c.next_follow_up&&c.next_follow_up<new Date().toISOString().slice(0,10)&&!['Lost','Inactive'].includes(c.relationship_stage)).length

 function startNew(){setEditing(false);setForm({...blank});setShowForm(true);setMessage('')}
 function startEdit(){if(!selected)return;setEditing(true);setForm({name:selected.name||'',phone:selected.phone||'',email:selected.email||'',address:selected.address||'',notes:selected.notes||'',relationship_stage:selected.relationship_stage||'Lead',lead_source:selected.lead_source||'Direct enquiry',next_follow_up:selected.next_follow_up||''});setShowForm(true);setMessage('')}
 async function saveClient(e:FormEvent){
  e.preventDefault();if(!db||!userId)return
  setBusy(true);setMessage('')
  const payload={...form,owner_id:userId,next_follow_up:form.next_follow_up||null}
  const result=editing&&selected?await db.from('as_clients').update(payload).eq('id',selected.id).eq('owner_id',userId).select('*').single():await db.from('as_clients').insert(payload).select('*').single()
  if(result.error)setMessage('Could not save client: '+result.error.message)
  else{const row=result.data as Client;setClients(old=>editing?old.map(c=>c.id===row.id?row:c):[row,...old]);setSelectedId(row.id);setShowForm(false);setMessage(editing?'Client profile updated.':'Client added to your CRM.');onRefresh()}
  setBusy(false)
 }
 async function changeStage(stage:string){
  if(!selected||!db||!userId)return
  const {error}=await db.from('as_clients').update({relationship_stage:stage}).eq('id',selected.id).eq('owner_id',userId)
  if(error)setMessage('Could not update client stage: '+error.message)
  else{setClients(old=>old.map(c=>c.id===selected.id?{...c,relationship_stage:stage}:c));setMessage('Client pipeline stage updated.');onRefresh()}
 }
 async function addInteraction(e:FormEvent){
  e.preventDefault();if(!selected||!db||!userId)return
  setBusy(true);setMessage('')
  const payload={...log,owner_id:userId,client_id:selected.id,follow_up_date:log.follow_up_date||null,occurred_at:new Date().toISOString()}
  const {data,error}=await db.from('as_client_interactions').insert(payload).select('*').single()
  if(error)setMessage('Could not save interaction: '+error.message)
  else{
   setInteractions(old=>[data as Interaction,...old])
   const updates:any={last_contacted_at:new Date().toISOString()}
   if(log.follow_up_date)updates.next_follow_up=log.follow_up_date
   await db.from('as_clients').update(updates).eq('id',selected.id).eq('owner_id',userId)
   setClients(old=>old.map(c=>c.id===selected.id?{...c,...updates}:c))
   setLog({interaction_type:'Call',subject:'',notes:'',outcome:'',follow_up_date:''})
   setMessage('Interaction saved to the client history.');onRefresh()
  }
  setBusy(false)
 }
 function exportClients(){
  if(!visible.length){setMessage('No clients match the current filters.');return}
  const cols=['name','phone','email','relationship_stage','lead_source','next_follow_up','last_contacted_at','address','notes']
  const csv=[cols.join(','),...visible.map(c=>cols.map(k=>'"'+String((c as any)[k]??'').replaceAll('"','""')+'"').join(','))].join('\n')
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='as-client-crm-'+new Date().toISOString().slice(0,10)+'.csv';a.click();URL.revokeObjectURL(url)
 }
 if(!userId)return <section className="as-crm"><p className="as-crm-empty">Sign in to access the private client relationship office.</p></section>

 return <section className="as-crm">
  <div className="as-crm-heading"><div><small>CLIENT RELATIONSHIP MANAGEMENT</small><h1>Client CRM</h1><p>Keep every enquiry, conversation, opportunity and follow-up connected to its client record.</p></div><button onClick={startNew}><Plus size={16}/> Add client</button></div>
  <div className="as-crm-metrics">
   <article><small>ALL CLIENTS & LEADS</small><b>{clients.length}</b></article>
   <article><small>ACTIVE CLIENTS</small><b>{count('Active client')+count('Repeat client')}</b></article>
   <article><small>OPEN OPPORTUNITIES</small><b>{count('Lead')+count('Contacted')+count('Qualified')+count('Proposal sent')}</b></article>
   <article className={overdue?'is-overdue':''}><small>FOLLOW-UPS OVERDUE</small><b>{overdue}</b></article>
  </div>
  <div className="as-crm-pipeline">{stages.map(stage=><button key={stage} className={stageFilter===stage?'active':''} onClick={()=>setStageFilter(stageFilter===stage?'All':stage)}><span>{stage}</span><b>{count(stage)}</b></button>)}</div>
  <div className="as-crm-layout">
   <section className="as-crm-directory">
    <div className="as-crm-tools"><label><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, phone, email or source"/></label><button onClick={exportClients}><Download size={15}/> CSV</button></div>
    <div className="as-crm-list">{visible.map(client=><button key={client.id} className={selectedId===client.id?'selected':''} onClick={()=>setSelectedId(client.id)}><span className="as-crm-avatar">{client.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()}</span><span className="as-crm-person"><b>{client.name}</b><small>{client.phone||client.email||'No contact details'}</small><em>{client.relationship_stage||'Lead'} · {client.lead_source||'Direct enquiry'}</em></span><span className="as-crm-next">{client.next_follow_up?'Follow up '+client.next_follow_up:'No follow-up'}</span></button>)}{!visible.length&&<p className="as-crm-empty">No clients match this view yet. Add a client or change the filter.</p>}</div>
   </section>
   <section className="as-crm-detail">
    {selected?<><div className="as-crm-profile"><span className="as-crm-avatar large">{selected.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase()}</span><div><small>CLIENT PROFILE</small><h2>{selected.name}</h2><p>{selected.lead_source||'Direct enquiry'} · Added {new Date(selected.created_at).toLocaleDateString('en-GB')}</p></div><button onClick={startEdit}>Edit profile</button></div>
     <div className="as-crm-contact">{selected.phone&&<a href={'tel:'+selected.phone}><Phone size={15}/> {selected.phone}</a>}{selected.email&&<a href={'mailto:'+selected.email}><Mail size={15}/> {selected.email}</a>}{selected.address&&<span>{selected.address}</span>}</div>
     <div className="as-crm-stage"><label>Relationship stage<select value={selected.relationship_stage||'Lead'} onChange={e=>void changeStage(e.target.value)}>{stages.map(s=><option key={s}>{s}</option>)}</select></label><div><CalendarClock size={15}/><span>{selected.next_follow_up?'Next follow-up: '+selected.next_follow_up:'No follow-up scheduled'}</span></div></div>
     {selected.notes&&<p className="as-crm-notes">{selected.notes}</p>}
     <div className="as-crm-section-title"><div><small>CLIENT CONTACT LOG</small><h3>Record an interaction</h3></div></div>
     <form className="as-crm-logform" onSubmit={addInteraction}>
      <select value={log.interaction_type} onChange={e=>setLog({...log,interaction_type:e.target.value})}>{['Call','WhatsApp','Email','Meeting','Visit','Proposal','Support','Other'].map(x=><option key={x}>{x}</option>)}</select>
      <input required value={log.subject} onChange={e=>setLog({...log,subject:e.target.value})} placeholder="Subject / reason for contact"/>
      <textarea value={log.notes} onChange={e=>setLog({...log,notes:e.target.value})} placeholder="Conversation notes, client requirements or feedback"/>
      <input value={log.outcome} onChange={e=>setLog({...log,outcome:e.target.value})} placeholder="Outcome / agreed next step"/>
      <label>Follow-up date<input type="date" value={log.follow_up_date} onChange={e=>setLog({...log,follow_up_date:e.target.value})}/></label>
      <button disabled={busy}><Save size={15}/> Save interaction</button>
     </form>
     <div className="as-crm-section-title"><div><small>RELATIONSHIP HISTORY</small><h3>Recent interactions</h3></div><span>{interactions.length} records</span></div>
     <div className="as-crm-history">{interactions.map(item=><article key={item.id}><span><MessageSquare size={14}/></span><div><b>{item.subject}</b><small>{item.interaction_type} · {new Date(item.occurred_at).toLocaleString('en-GB')}</small>{item.notes&&<p>{item.notes}</p>}{item.outcome&&<em>Outcome: {item.outcome}</em>}{item.follow_up_date&&<small>Follow up by {item.follow_up_date}</small>}</div></article>)}{!interactions.length&&<p className="as-crm-empty">No interactions recorded yet. Add the first call, message, meeting or client update above.</p>}</div>
    </>:<p className="as-crm-empty">Choose a client to see their relationship history.</p>}
   </section>
  </div>
  {showForm&&<div className="as-crm-modal"><form onSubmit={saveClient}><header><div><small>PRIVATE CLIENT REGISTER</small><h2>{editing?'Edit client profile':'Add a client'}</h2></div><button type="button" onClick={()=>setShowForm(false)}><X/></button></header><div className="as-crm-formgrid">
   <label>Client / organisation<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})}/></label><label>Phone<input type="tel" value={form.phone} onChange={e=>setForm({...form,phone:e.target.value})}/></label><label>Email<input type="email" value={form.email} onChange={e=>setForm({...form,email:e.target.value})}/></label><label>Lead source<select value={form.lead_source} onChange={e=>setForm({...form,lead_source:e.target.value})}>{sources.map(s=><option key={s}>{s}</option>)}</select></label><label>Relationship stage<select value={form.relationship_stage} onChange={e=>setForm({...form,relationship_stage:e.target.value})}>{stages.map(s=><option key={s}>{s}</option>)}</select></label><label>Next follow-up<input type="date" value={form.next_follow_up} onChange={e=>setForm({...form,next_follow_up:e.target.value})}/></label><label className="wide">Address<input value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label><label className="wide">Client notes<textarea rows={3} value={form.notes} onChange={e=>setForm({...form,notes:e.target.value})}/></label></div><footer><button type="button" onClick={()=>setShowForm(false)}>Cancel</button><button disabled={busy}><Save size={15}/>{busy?'Saving…':'Save client'}</button></footer></form></div>}
  {message&&<p className="as-crm-message">{message}</p>}
 </section>
}
