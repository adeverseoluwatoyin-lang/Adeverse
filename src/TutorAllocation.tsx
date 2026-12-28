import { useEffect, useMemo, useState } from 'react'
import { supabase } from './lib/supabase'
import { AlertTriangle, CalendarClock, Download, Plus, Printer, Trash2, Users } from 'lucide-react'
import './tutor-allocation.css'
import { printElement } from './lib/printDocument'

type Tutor = { id:string; name:string; courses:string; availability:string; contact:string; responsibility:string }
type Slot = { id:string; course:string; tutorId:string; day:string; date:string; start:string; end:string; venue:string; topic:string; kind:'Fixed weekly'|'Urgent'|'One-off' }
const days=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
const load=<T,>(key:string,fallback:T):T=>{try{const v=localStorage.getItem(key);return v?JSON.parse(v) as T:fallback}catch{return fallback}}
const uid=()=>globalThis.crypto?.randomUUID?.()??String(Date.now()+Math.random())
const overlaps=(a:Pick<Slot,'start'|'end'>,b:Pick<Slot,'start'|'end'>)=>a.start<b.end&&b.start<a.end
export default function TutorAllocation({onBack}:{onBack:()=>void}){
 const [tutors,setTutors]=useState<Tutor[]>(()=>load('adeverse-tutors',[]))
 const [slots,setSlots]=useState<Slot[]>(()=>load('adeverse-tutorial-slots',[]))
 const [draft,setDraft]=useState({name:'',courses:'',availability:'',contact:'',responsibility:''})
 const [editingTutorId,setEditingTutorId]=useState<string|null>(null)
 const [editingSlotId,setEditingSlotId]=useState<string|null>(null)
 const [slot,setSlot]=useState({course:'',tutorId:'',day:'Monday',date:new Date().toISOString().slice(0,10),start:'16:00',end:'17:30',venue:'',topic:'',kind:'Fixed weekly' as Slot['kind']})
 const [urgent,setUrgent]=useState(false)
 const [message,setMessage]=useState('')
 const [view,setView]=useState<'allocation'|'schedule'>('allocation')
 const [cloudReady,setCloudReady]=useState(false)
 const [cloudStatus,setCloudStatus]=useState('loading')
 useEffect(()=>{
  let active=true
  const loadCloud=async()=>{
   const client=supabase
   if(!client){if(active){setCloudStatus('offline');setCloudReady(true)}return}
   const {data:userData,error:userError}=await client.auth.getUser()
   if(userError||!userData.user){if(active)setCloudStatus('error');return}
   const {data,error}=await client.from('academic_office_records').select('record_type,record_data').in('record_type',['tutors','tutorial_slots'])
   if(error){if(active){setCloudStatus('error');setMessage('Cloud load issue: '+error.message)}return}
   if(!active)return
   const rows=new Map((data||[]).map((r:{record_type:string;record_data:unknown})=>[r.record_type,r.record_data]))
   const cloudTutors=rows.get('tutors')
   const cloudSlots=rows.get('tutorial_slots')
   if(cloudTutors!==undefined){setTutors(cloudTutors as Tutor[]);localStorage.setItem('adeverse-tutors',JSON.stringify(cloudTutors))}
   if(cloudSlots!==undefined){setSlots(cloudSlots as Slot[]);localStorage.setItem('adeverse-tutorial-slots',JSON.stringify(cloudSlots))}
   setCloudStatus('saved');setCloudReady(true)
  }
  void loadCloud()
  return()=>{active=false}
 },[])
 useEffect(()=>{
  const client=supabase
  if(!cloudReady||!client)return
  const timer=window.setTimeout(async()=>{
   setCloudStatus('loading')
   const {data:userData,error:userError}=await client.auth.getUser()
   if(userError||!userData.user){setCloudStatus('error');return}
   const rows=[
    {owner_id:userData.user.id,record_type:'tutors',record_data:tutors},
    {owner_id:userData.user.id,record_type:'tutorial_slots',record_data:slots}
   ]
   const {error}=await client.from('academic_office_records').upsert(rows,{onConflict:'owner_id,record_type'})
   if(error){setCloudStatus('error');setMessage('Cloud sync issue: '+error.message)}
   else setCloudStatus('saved')
  },650)
  return()=>window.clearTimeout(timer)
 },[cloudReady,tutors,slots])
 const persistTutors=(next:Tutor[])=>{setTutors(next);localStorage.setItem('adeverse-tutors',JSON.stringify(next))}
 const persistSlots=(next:Slot[])=>{setSlots(next);localStorage.setItem('adeverse-tutorial-slots',JSON.stringify(next))}
 const dayForDate=(value:string)=>{const d=new Date(value+'T12:00:00');return days[d.getDay()===0?6:d.getDay()-1]}
 const occursOnSameDay=(a:Omit<Slot,'id'>,b:Slot)=>{
  if(a.kind==='Fixed weekly'&&b.kind==='Fixed weekly')return a.day===b.day
  if(a.kind==='Fixed weekly')return dayForDate(b.date)===a.day
  if(b.kind==='Fixed weekly')return dayForDate(a.date)===b.day
  return a.date===b.date
 }
 const conflicts=useMemo(()=>slots.filter(s=>s.id!==editingSlotId&&occursOnSameDay(slot,s)&&overlaps(slot,s)&&((slot.tutorId&&s.tutorId===slot.tutorId)||(slot.venue.trim()&&s.venue.trim().toLowerCase()===slot.venue.trim().toLowerCase())||(s.course.trim().toLowerCase()===slot.course.trim().toLowerCase()))),[slots,slot,editingSlotId])
 const addTutor=()=>{if(!draft.name.trim()||!draft.courses.trim()){setMessage('Enter the tutor name and at least one allocated course.');return}if(editingTutorId){persistTutors(tutors.map(t=>t.id===editingTutorId?{...draft,id:editingTutorId}:t));setMessage('Tutor details updated.');setEditingTutorId(null)}else{persistTutors([...tutors,{...draft,id:uid()}]);setMessage('Tutor added to the allocation register.')}setDraft({name:'',courses:'',availability:'',contact:'',responsibility:''})}
 const editTutor=(t:Tutor)=>{setDraft({name:t.name,courses:t.courses,availability:t.availability,contact:t.contact,responsibility:t.responsibility});setEditingTutorId(t.id);setView('allocation');setMessage('Update the tutor details, then save changes.')}
 const addSlot=()=>{if(!slot.course.trim()||!slot.tutorId||!slot.venue.trim()){setMessage('Choose a course and tutor, and enter a venue.');return}const assignedTutor=tutors.find(x=>x.id===slot.tutorId);const assignedCourses=(assignedTutor?.courses||'').split(',').map(x=>x.trim().toLowerCase()).filter(Boolean);if(assignedCourses.length&&!assignedCourses.includes(slot.course.trim().toLowerCase())){setMessage('This course is not listed under the selected tutor’s allocation. Update the tutor allocation or choose the correct tutor.');return}if(slot.start>=slot.end){setMessage('The end time must be later than the start time.');return}if(conflicts.length){setMessage('Scheduling conflict detected. Resolve the tutor, venue or course overlap before publishing.');return}const saved:Slot={...slot,id:editingSlotId??uid(),kind:urgent?'Urgent':slot.kind};persistSlots(editingSlotId?slots.map(s=>s.id===editingSlotId?saved:s):[...slots,saved]);setMessage(editingSlotId?'Tutorial session updated.':urgent?'Urgent tutorial scheduled.':'Tutorial session scheduled.');setEditingSlotId(null);setUrgent(false);setSlot({course:'',tutorId:'',day:'Monday',date:new Date().toISOString().slice(0,10),start:'16:00',end:'17:30',venue:'',topic:'',kind:'Fixed weekly'})}
 const editSlot=(s:Slot)=>{setSlot({course:s.course,tutorId:s.tutorId,day:s.day,date:s.date,start:s.start,end:s.end,venue:s.venue,topic:s.topic,kind:s.kind==='Urgent'?'One-off':s.kind});setUrgent(s.kind==='Urgent');setEditingSlotId(s.id);setView('schedule');setMessage('Edit the session details, then save changes.')}
 const cancelSlotEdit=()=>{setEditingSlotId(null);setUrgent(false);setSlot({course:'',tutorId:'',day:'Monday',date:new Date().toISOString().slice(0,10),start:'16:00',end:'17:30',venue:'',topic:'',kind:'Fixed weekly'})}
 const tutorName=(id:string)=>tutors.find(t=>t.id===id)?.name??'Tutor unavailable'
 const printRegister=()=>{void printElement(document.querySelector('.tutor-centre') as HTMLElement|null,view==='allocation'?'Tutor Allocation Register':'Tutorial Schedule').catch(e=>setMessage(e.message))}
 const download=(name:string,rows:unknown[])=>{const blob=new Blob([JSON.stringify(rows,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.click();URL.revokeObjectURL(url)}
 return <div className="tutor-centre"><header className="tutor-centre-head"><button onClick={onBack}>← Back to Academic Office</button><span>ACADEMIC PLANNING</span><h2>Tutor Allocation & Tutorial Scheduling</h2><p>Keep your private tutor records, recurring tutorial slots and urgent session plans organised.</p></header>
 <nav className="tutor-centre-tabs"><button className={view==='allocation'?'active':''} onClick={()=>setView('allocation')}><Users size={16}/> Tutor allocation</button><button className={view==='schedule'?'active':''} onClick={()=>setView('schedule')}><CalendarClock size={16}/> Tutorial schedule</button></nav>
 {view==='allocation'?<><section className="tutor-panel"><h3>Register and allocate a tutor</h3><div className="tutor-form"><label>Tutor name<input value={draft.name} onChange={e=>setDraft({...draft,name:e.target.value})} placeholder="Full name"/></label><label>Course(s) allocated<input value={draft.courses} onChange={e=>setDraft({...draft,courses:e.target.value})} placeholder="e.g. BIO 101, MIC 101"/></label><label>Availability<input value={draft.availability} onChange={e=>setDraft({...draft,availability:e.target.value})} placeholder="e.g. Mon–Thu after 3 PM"/></label><label>Contact details<input value={draft.contact} onChange={e=>setDraft({...draft,contact:e.target.value})} placeholder="Phone or email (optional)"/></label><label className="wide">Responsibilities<input value={draft.responsibility} onChange={e=>setDraft({...draft,responsibility:e.target.value})} placeholder="Topics, coordination or preparation duties"/></label></div><button className="tutor-primary" onClick={addTutor}><Plus size={16}/> {editingTutorId?'Save tutor changes':'Add tutor'}</button>{editingTutorId&&<button className="tutor-secondary" onClick={()=>{setEditingTutorId(null);setDraft({name:'',courses:'',availability:'',contact:'',responsibility:''})}}>Cancel edit</button>}</section><section className="tutor-panel"><div className="tutor-panel-title"><h3>My tutor allocation register</h3><button onClick={()=>download('U25-Tutor-Allocation-List.json',tutors)} disabled={!tutors.length}><Download size={15}/> Export list</button><button onClick={printRegister} disabled={!tutors.length} ><Printer size={15}/> Print / Save PDF</button></div>{tutors.length?<div className="tutor-table-wrap"><table><thead><tr><th>Tutor</th><th>Course(s)</th><th>Availability</th><th>Responsibilities</th><th>Contact</th><th></th></tr></thead><tbody>{tutors.map(t=><tr key={t.id}><td>{t.name}</td><td>{t.courses}</td><td>{t.availability||'Not specified'}</td><td>{t.responsibility||'—'}</td><td>{t.contact||'—'}</td><td className="tutor-row-actions"><button className="tutor-edit" onClick={()=>editTutor(t)}>Edit</button><button className="tutor-delete" onClick={()=>{if(slots.some(s=>s.tutorId===t.id)){setMessage('This tutor has scheduled sessions. Reassign or remove those sessions before deleting the tutor.');return}persistTutors(tutors.filter(x=>x.id!==t.id))}}><Trash2 size={15}/></button></td></tr>)}</tbody></table></div>:<p className="tutor-empty">No tutors allocated yet. Add your first tutor above.</p>}</section></>:<><section className="tutor-panel"><h3>Schedule a tutorial</h3><div className="tutor-form"><label>Course<input value={slot.course} onChange={e=>setSlot({...slot,course:e.target.value.toUpperCase()})} placeholder="e.g. MIC 101"/></label><label>Assigned tutor<select value={slot.tutorId} onChange={e=>setSlot({...slot,tutorId:e.target.value})}><option value="">Select tutor</option>{tutors.map(t=><option key={t.id} value={t.id}>{t.name} · {t.courses}</option>)}</select></label><label>Schedule type<select value={slot.kind} onChange={e=>setSlot({...slot,kind:e.target.value as Slot['kind']})}><option>Fixed weekly</option><option>One-off</option></select></label><label>Day (weekly)<select value={slot.day} onChange={e=>setSlot({...slot,day:e.target.value})}>{days.map(d=><option key={d}>{d}</option>)}</select></label><label>Date<input type="date" value={slot.date} onChange={e=>setSlot({...slot,date:e.target.value})}/></label><label>Start time<input type="time" value={slot.start} onChange={e=>setSlot({...slot,start:e.target.value})}/></label><label>End time<input type="time" value={slot.end} onChange={e=>setSlot({...slot,end:e.target.value})}/></label><label>Venue<input value={slot.venue} onChange={e=>setSlot({...slot,venue:e.target.value})} placeholder="Lecture room / online"/></label><label className="wide">Topic / focus<input value={slot.topic} onChange={e=>setSlot({...slot,topic:e.target.value})}/></label></div><label className="urgent-toggle"><input type="checkbox" checked={urgent} onChange={e=>setUrgent(e.target.checked)}/> Mark this as an urgent tutorial</label>{conflicts.length>0&&<div className="tutor-conflict"><AlertTriangle size={17}/> Possible scheduling conflict with {conflicts.length} existing session(s). Review the tutor, course and venue times.</div>}<button className="tutor-primary" onClick={addSlot}><Plus size={16}/> {editingSlotId?'Save session changes':'Schedule tutorial'}</button>{editingSlotId&&<button className="tutor-secondary" onClick={cancelSlotEdit}>Cancel edit</button>}</section><section className="tutor-panel"><div className="tutor-panel-title"><h3>My tutorial schedule</h3><button onClick={()=>download('U25-Tutorial-Schedule.json',slots)} disabled={!slots.length}><Download size={15}/> Export schedule</button><button onClick={()=>window.print()} disabled={!slots.length}><Printer size={15}/> Print</button></div>{slots.length?slots.map(s=><article className={s.kind==='Urgent'?'tutor-slot urgent':'tutor-slot'} key={s.id}><div><strong>{s.course} · {s.topic||'Tutorial session'}</strong><small>{s.kind} · {s.day} · {s.date} · {s.start}–{s.end} · {s.venue}</small><small>Tutor: {tutorName(s.tutorId)}</small></div><div className="tutor-row-actions"><button className="tutor-edit" onClick={()=>editSlot(s)}>Edit</button><button className="tutor-delete" onClick={()=>persistSlots(slots.filter(x=>x.id!==s.id))}><Trash2 size={15}/></button></div></article>):<p className="tutor-empty">No tutorials scheduled yet.</p>}</section></>}
 {message&&<p className="tutor-message" role="status">{message}</p>}
 <p className="tutor-footnote">Cloud status: {cloudStatus}. Use Print / Save PDF to create a PDF from your device's print dialog. This is your private planning register; it does not notify tutors or students.</p></div>
}
