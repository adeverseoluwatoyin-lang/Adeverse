import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { ArrowLeft, BookHeart, CalendarDays, CircleUserRound, Clock3, Heart, ImagePlus, LoaderCircle, MapPin, Plus, Search, ShieldCheck, Trash2, X } from 'lucide-react'
import { supabase } from './lib/supabase'
import './personal-memories.css'

type Memory = {
  id: string; person_name: string; connection_type: string; category: string
  first_met_on: string | null; location: string | null; notes: string | null
  lesson: string | null; important_date: string | null; created_at: string
}
type GalleryImage = { id:string; storage_path:string; file_name:string; mime_type:string; caption:string|null; album_name:string|null }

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
  const [gallery,setGallery] = useState<GalleryImage[]>([])
  const [galleryUrls,setGalleryUrls] = useState<Record<string,string>>({})
  const [selectedImages,setSelectedImages] = useState<string[]>([])
  const [originalSelectedImages,setOriginalSelectedImages] = useState<string[]>([])
  const [galleryLoading,setGalleryLoading] = useState(false)
  const [pinnedLoading,setPinnedLoading] = useState(false)
  const [imageLoadError,setImageLoadError] = useState('')

  async function load() {
    if (!supabase) { setNotice('Connect Supabase to securely store your private life memories.'); return }
    setBusy(true)
    const { data,error } = await supabase.from('adeverse_life_memories').select('*').order('created_at',{ascending:false}).limit(500)
    if(error) setNotice('Memory database is not ready. Run migration 202612260004 in Supabase: '+error.message)
    else setItems((data ?? []) as Memory[])
    setBusy(false)
  }
  useEffect(()=>{ void load() },[])
  async function loadGallery(){
    if(!supabase)return
    setGalleryLoading(true)
    const {data,error}=await supabase.from('adeverse_gallery_items').select('id,storage_path,file_name,mime_type,caption,album_name').like('mime_type','image/%').order('created_at',{ascending:false}).limit(200)
    if(error){setImageLoadError('Could not load Personal Gallery images: '+error.message);setNotice('Gallery loading failed. Retry before saving so existing image links are not accidentally changed.');setGalleryLoading(false);return}
    const rows=(data??[]) as GalleryImage[]
    setGallery(rows)
    const links=await Promise.all(rows.map(async row=>{const {data:link}=await supabase!.storage.from('adeverse-personal-gallery').createSignedUrl(row.storage_path,3600);return [row.id,link?.signedUrl??''] as const}))
    setGalleryUrls(Object.fromEntries(links))
    setGalleryLoading(false)
  }
  async function loadPinned(id:string){
    if(!supabase)return
    setPinnedLoading(true)
    const {data,error}=await supabase.from('adeverse_life_memory_media').select('gallery_item_id').eq('memory_id',id)
    if(error){setImageLoadError('Could not load saved image links: '+error.message);setNotice('Saved image links could not be loaded. Retry before saving to protect existing attachments.');setPinnedLoading(false);return}
    const ids=(data??[]).map((x:{gallery_item_id:string})=>x.gallery_item_id)
    setSelectedImages(ids)
    setOriginalSelectedImages(ids)
    setPinnedLoading(false)
  }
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
  function openNew(){setForm(emptyForm);setEditing(null);setSelectedImages([]);setOriginalSelectedImages([]);setImageLoadError('');setShowForm(true);void loadGallery()}
  function openEdit(item:Memory){setForm({person_name:item.person_name,connection_type:item.connection_type,category:item.category,first_met_on:item.first_met_on||'',location:item.location||'',notes:item.notes||'',lesson:item.lesson||'',important_date:item.important_date||''});setEditing(item.id);setSelectedImages([]);setOriginalSelectedImages([]);setImageLoadError('');setShowForm(true);void loadGallery();void loadPinned(item.id)}
  async function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault(); if(!supabase)return
    if(galleryLoading||pinnedLoading){setNotice('Please wait for your gallery and saved image links to finish loading.');return}
    if(imageLoadError){setNotice(imageLoadError+' Close and reopen the form to retry.');return}
    const {data:auth}=await supabase.auth.getUser(); if(!auth.user){setNotice('Please sign in again.');return}
    setBusy(true);setNotice('')
    const payload={...form,first_met_on:form.first_met_on||null,important_date:form.important_date||null,location:form.location||null,notes:form.notes||null,lesson:form.lesson||null,owner_id:auth.user.id}
    const result=editing?await supabase.from('adeverse_life_memories').update(payload).eq('id',editing).select('id').single():await supabase.from('adeverse_life_memories').insert(payload).select('id').single()
    if(result.error)setNotice(result.error.message)
    else{
      const memoryId=result.data.id
      // Apply only actual attachment changes; never clear all saved links on edit.
      const additions=selectedImages.filter(id=>!originalSelectedImages.includes(id))
      const removals=originalSelectedImages.filter(id=>!selectedImages.includes(id))
      if(additions.length){
        const {error:linkError}=await supabase.from('adeverse_life_memory_media').insert(additions.map(gallery_item_id=>({owner_id:auth.user!.id,memory_id:memoryId,gallery_item_id})))
        if(linkError){setNotice('Memory saved, but new images could not be attached: '+linkError.message);setBusy(false);await load();return}
      }
      if(removals.length){
        const {error:unlinkError}=await supabase.from('adeverse_life_memory_media').delete().eq('memory_id',memoryId).in('gallery_item_id',removals)
        if(unlinkError){setNotice('Memory saved, but some removed image links could not be detached: '+unlinkError.message);setBusy(false);await load();return}
      }
      setShowForm(false);setForm(emptyForm);setSelectedImages([]);setOriginalSelectedImages([]);await load()
    }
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
        {imageLoadError&&<div className="pm-notice" role="alert">{imageLoadError} Close and reopen this form to retry. Your existing attachments are protected.</div>}<section className="pm-gallery-picker"><div className="pm-gallery-picker-head"><div><strong><ImagePlus size={16}/> Pin images from Personal Gallery</strong><small>Choose existing photos to attach. Originals remain in Personal Gallery.</small></div><span>{selectedImages.length} pinned</span></div>{galleryLoading?<p>Loading your gallery…</p>:gallery.length===0?<p>No gallery photos found yet. Add photos in Personal Gallery first.</p>:<div className="pm-gallery-grid">{gallery.map(image=><button type="button" key={image.id} className={selectedImages.includes(image.id)?'selected':''} onClick={()=>setSelectedImages(old=>old.includes(image.id)?old.filter(id=>id!==image.id):[...old,image.id])}>{galleryUrls[image.id]?<img src={galleryUrls[image.id]} alt={image.caption||image.file_name}/>:<span>Loading image</span>}<small>{image.caption||image.file_name}</small>{selectedImages.includes(image.id)&&<b>PINNED</b>}</button>)}</div>}</section>
        <div className="pm-form-footer"><span>Keep sensitive details to a minimum. You control what you record.</span><button disabled={busy||galleryLoading||pinnedLoading}>{busy||galleryLoading||pinnedLoading?<LoaderCircle size={16}/>:null}{pinnedLoading?'Loading pinned images…':galleryLoading?'Loading gallery…':editing?'Save changes':'Save privately'}</button></div>
      </form>}
      <div className={'pm-list '+(view==='timeline'?'pm-timeline':'')}>{chronological.map(item=><article className="pm-card" key={item.id}><div className="pm-card-icon"><CircleUserRound size={20}/></div><div className="pm-card-body"><div className="pm-card-top"><div><span>{item.category}</span><h3>{item.person_name}</h3><small>{item.connection_type}</small></div><div className="pm-card-tools"><button onClick={()=>openEdit(item)}>Edit</button><button onClick={()=>void remove(item)} disabled={busy} aria-label="Delete record"><Trash2 size={15}/></button></div></div>{item.notes&&<p>{item.notes}</p>}{item.lesson&&<blockquote><Heart size={14}/>{item.lesson}</blockquote>}<PinnedMemoryImages memoryId={item.id}/><div className="pm-meta">{item.first_met_on&&<span><CalendarDays size={13}/>{new Date(item.first_met_on+'T00:00:00').toLocaleDateString()}</span>}{item.location&&<span><MapPin size={13}/>{item.location}</span>}<span><Clock3 size={13}/>Saved {new Date(item.created_at).toLocaleDateString()}</span></div></div></article>)}{!busy&&visible.length===0&&<div className="pm-empty"><BookHeart size={30}/><strong>No records in this view yet.</strong><p>Add a person, occasion or reflection to begin your private archive.</p><button onClick={openNew}><Plus size={15}/> Create first memory</button></div>}</div>
      <footer className="pm-footer">YOUR STORY, YOUR RECORDS, YOUR CONTROL · PRIVATE BY DEFAULT</footer>
    </section>
  </div>
}

function PinnedMemoryImages({memoryId}:{memoryId:string}){
 const [images,setImages]=useState<{id:string;url:string;name:string}[]>([])
 useEffect(()=>{let active=true;(async()=>{if(!supabase)return;const {data}=await supabase.from('adeverse_life_memory_media').select('gallery_item_id,adeverse_gallery_items(id,storage_path,file_name,caption)').eq('memory_id',memoryId);const rows=(data??[]) as unknown as {gallery_item_id:string;adeverse_gallery_items:{id:string;storage_path:string;file_name:string;caption:string|null}|null}[];const out=await Promise.all(rows.filter(x=>x.adeverse_gallery_items).map(async x=>{const item=x.adeverse_gallery_items!;const {data:link}=await supabase!.storage.from('adeverse-personal-gallery').createSignedUrl(item.storage_path,3600);return {id:item.id,url:link?.signedUrl??'',name:item.caption||item.file_name}}));if(active)setImages(out.filter(x=>x.url))})();return()=>{active=false}},[memoryId])
 if(!images.length)return null
 return <div className="pm-pinned-images">{images.map(x=><a key={x.id} href={x.url} target="_blank" rel="noreferrer"><img src={x.url} alt={x.name}/></a>)}</div>
}
