import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Camera, Film, Heart, ImagePlus, LoaderCircle, Search, Trash2, X } from 'lucide-react'
import { supabase } from './lib/supabase'
import './personal-gallery.css'

type GalleryItem = { id:string; storage_path:string; file_name:string; mime_type:string; caption:string|null; album_name:string|null; is_favourite:boolean; created_at:string; url?:string }
const BUCKET = 'adeverse-personal-gallery'

export default function PersonalGallery({onClose}:{onClose:()=>void}) {
  const input=useRef<HTMLInputElement>(null)
  const [items,setItems]=useState<GalleryItem[]>([])
  const [urls,setUrls]=useState<Record<string,string>>({})
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const [query,setQuery]=useState('')
  const [filter,setFilter]=useState<'all'|'photos'|'videos'|'favourites'>('all')
  const [album,setAlbum]=useState('All memories')
  const [caption,setCaption]=useState('')
  async function load() {
    if(!supabase){setNotice('Connect Supabase to open your private gallery.');return}
    setBusy(true)
    const {data,error}=await supabase.from('adeverse_gallery_items').select('*').order('created_at',{ascending:false}).limit(300)
    if(error){setNotice('Gallery database is not ready. Run the Personal Gallery migration in Supabase.');setBusy(false);return}
    const rows=(data??[]) as GalleryItem[]
    setItems(rows)
    const signed=await Promise.all(rows.map(async row=>{
      const {data:link}=await supabase!.storage.from(BUCKET).createSignedUrl(row.storage_path,3600)
      return [row.id,link?.signedUrl??''] as const
    }))
    setUrls(Object.fromEntries(signed))
    setBusy(false)
  }
  useEffect(()=>{void load()},[])
  async function upload(files:FileList|null) {
    if(!supabase||!files?.length)return
    setBusy(true);setNotice('')
    for(const file of Array.from(files)){
      if(!file.type.startsWith('image/')&&!file.type.startsWith('video/')){setNotice('Only photo and video files are supported.');continue}
      const {data:user}=await supabase.auth.getUser()
      if(!user.user){setNotice('Sign in again to upload to your private gallery.');break}
      const path=user.user.id+'/'+crypto.randomUUID()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_')
      const {error:uploadError}=await supabase.storage.from(BUCKET).upload(path,file,{contentType:file.type,upsert:false})
      if(uploadError){setNotice(uploadError.message);continue}
      const {error:rowError}=await supabase.from('adeverse_gallery_items').insert({owner_id:user.user.id,storage_path:path,file_name:file.name,mime_type:file.type,caption:caption.trim()||null,album_name:album==='All memories'?'Unsorted':album})
      if(rowError){await supabase.storage.from(BUCKET).remove([path]);setNotice(rowError.message)}
    }
    setCaption('');await load()
  }
  async function toggleFavourite(item:GalleryItem){
    if(!supabase)return
    const {error}=await supabase.from('adeverse_gallery_items').update({is_favourite:!item.is_favourite}).eq('id',item.id)
    if(error)setNotice(error.message);else setItems(old=>old.map(x=>x.id===item.id?{...x,is_favourite:!x.is_favourite}:x))
  }
  async function remove(item:GalleryItem){
    if(!supabase||!window.confirm('Permanently delete this photo or video from your gallery?'))return
    const {error}=await supabase.from('adeverse_gallery_items').delete().eq('id',item.id)
    if(error){setNotice(error.message);return}
    await supabase.storage.from(BUCKET).remove([item.storage_path])
    setItems(old=>old.filter(x=>x.id!==item.id))
  }
  const albums=['All memories',...Array.from(new Set(items.map(x=>x.album_name||'Unsorted')))]
  const visible=items.filter(item=>(album==='All memories'||(item.album_name||'Unsorted')===album)&&(filter==='all'||(filter==='photos'&&item.mime_type.startsWith('image/'))||(filter==='videos'&&item.mime_type.startsWith('video/'))||(filter==='favourites'&&item.is_favourite))&&(item.file_name+' '+(item.caption??'')).toLowerCase().includes(query.toLowerCase()))
  return <div className="pg-overlay" role="dialog" aria-modal="true" aria-label="Personal Gallery"><section className="pg-shell">
    <header className="pg-header"><button onClick={onClose} aria-label="Back"><ArrowLeft size={18}/></button><div className="pg-brand"><span><Camera size={20}/></span><div><small>YOUR PRIVATE SPACE</small><h2>Personal Gallery</h2></div></div><button onClick={onClose} aria-label="Close"><X size={19}/></button></header>
    <div className="pg-intro"><div><span>MEMORIES, KEPT YOUR WAY</span><h3>Your moments.<br/><em>Your own collection.</em></h3><p>Private photo and video storage, organised into albums and visual memories.</p></div><div className="pg-count"><strong>{items.length}</strong><small>MEMORIES</small></div></div>
    <div className="pg-upload"><div className="pg-upload-copy"><ImagePlus size={21}/><div><strong>Add photos & videos</strong><small>Files are stored in your private ADEVERSE gallery.</small></div></div><input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Optional caption for this upload"/><div className="pg-upload-actions"><input aria-label="Album name" value={album==='All memories'?'':album} onChange={e=>setAlbum(e.target.value||'All memories')} placeholder="Album name (optional)"/><button disabled={busy} onClick={()=>input.current?.click()}>{busy?<LoaderCircle size={16}/> : <ImagePlus size={16}/>} Upload media</button><input ref={input} hidden type="file" accept="image/*,video/*" multiple onChange={e=>void upload(e.target.files)}/></div></div>
    <div className="pg-toolbar"><div className="pg-filters">{(['all','photos','videos','favourites'] as const).map(x=><button key={x} className={filter===x?'active':''} onClick={()=>setFilter(x)}>{x==='all'?'All':x==='photos'?'Photos':x==='videos'?'Videos':'Favourites'}</button>)}</div><label><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search memories"/></label></div>
    <div className="pg-albums">{albums.map(x=><button key={x} className={album===x?'active':''} onClick={()=>setAlbum(x)}>{x}</button>)}</div>
    {notice&&<div className="pg-notice">{notice}</div>}
    <div className="pg-grid">{visible.map(item=><article key={item.id} className="pg-item"><div className="pg-media">{urls[item.id]?(item.mime_type.startsWith('video/')?<video src={urls[item.id]} controls preload="metadata"/>:<img src={urls[item.id]} alt={item.caption||item.file_name}/>):<div className="pg-placeholder">{item.mime_type.startsWith('video/')?<Film/>:<Camera/>}</div>}<button className={item.is_favourite?'favourite':''} onClick={()=>void toggleFavourite(item)} aria-label="Toggle favourite"><Heart size={16} fill={item.is_favourite?'currentColor':'none'}/></button><button className="delete" onClick={()=>void remove(item)} aria-label="Delete media"><Trash2 size={15}/></button></div><div className="pg-item-copy"><strong>{item.caption||item.file_name}</strong><small>{item.album_name||'Unsorted'} · {new Date(item.created_at).toLocaleDateString()}</small></div></article>)}
      {!busy&&visible.length===0&&<div className="pg-empty"><Camera size={28}/><strong>Your gallery is ready.</strong><p>Upload your first photo or video to begin collecting memories.</p></div>}
    </div>
    <footer className="pg-footer">PRIVATE BY DEFAULT · ONLY YOUR SIGNED-IN ACCOUNT CAN ACCESS THESE FILES</footer>
  </section></div>
}
