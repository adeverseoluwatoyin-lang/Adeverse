import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { supabase } from './lib/supabase'
import { ArrowDownToLine, ArrowLeft, Camera, Check, ChevronLeft, ChevronRight, FolderPlus, Heart, ImagePlus, LoaderCircle, LockKeyhole, Play, Search, ShieldCheck, Trash2, UploadCloud, X } from 'lucide-react'

type Album = { id: string; name: string; description: string | null; created_at: string }
type GalleryItem = { id: string; album_id: string | null; storage_path: string; file_name: string; mime_type: string; file_size: number; caption: string | null; notes: string | null; tags: string[]; is_favorite: boolean; created_at: string; url?: string }
type Filter = 'all' | 'photos' | 'videos' | 'favourites'
const formatSize = (bytes: number) => bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`

export default function PersonalGallery({ onClose }: { onClose: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [albums, setAlbums] = useState<Album[]>([])
  const [items, setItems] = useState<GalleryItem[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [albumFilter, setAlbumFilter] = useState('all')
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [selected, setSelected] = useState<GalleryItem | null>(null)
  const [albumName, setAlbumName] = useState('')
  const [showAlbumForm, setShowAlbumForm] = useState(false)
  const [caption, setCaption] = useState('')
  const [notes, setNotes] = useState('')
  const [tags, setTags] = useState('')
  const [slideIndex, setSlideIndex] = useState(0)
  const [slideshow, setSlideshow] = useState(false)

  const load = useCallback(async () => {
    const client = supabase
    if (!client) { setMessage('Supabase is not configured. Add the ADEVERSE Supabase environment variables before using cloud storage.'); return }
    setBusy(true); setMessage('')
    const [albumResult, itemResult] = await Promise.all([
      client.from('gallery_albums').select('*').order('created_at', { ascending: false }),
      client.from('gallery_items').select('*').order('created_at', { ascending: false }),
    ])
    if (albumResult.error || itemResult.error) {
      setMessage(`Gallery database is not ready: ${albumResult.error?.message ?? itemResult.error?.message}. Apply migration 017_personal_gallery.sql in Supabase first.`)
      setBusy(false); return
    }
    const rows = (itemResult.data ?? []) as GalleryItem[]
    const withUrls = await Promise.all(rows.map(async row => {
      const { data } = await client.storage.from('personal-gallery').createSignedUrl(row.storage_path, 3600)
      return { ...row, url: data?.signedUrl }
    }))
    setAlbums((albumResult.data ?? []) as Album[])
    setItems(withUrls)
    setBusy(false)
  }, [])

  useEffect(() => { void load() }, [load])
  const visible = useMemo(() => items.filter(item => {
    const matchesType = filter === 'all' || (filter === 'photos' && item.mime_type.startsWith('image/')) || (filter === 'videos' && item.mime_type.startsWith('video/')) || (filter === 'favourites' && item.is_favorite)
    const matchesAlbum = albumFilter === 'all' || item.album_id === albumFilter
    const haystack = [item.file_name, item.caption ?? '', item.notes ?? '', ...(item.tags ?? [])].join(' ').toLowerCase()
    return matchesType && matchesAlbum && haystack.includes(query.toLowerCase())
  }), [items, filter, albumFilter, query])
  const totalBytes = items.reduce((sum, item) => sum + (item.file_size || 0), 0)

  useEffect(() => {
    if (!slideshow || !selected || visible.length < 2) return
    const timer = window.setInterval(() => {
      const next = (slideIndex + 1) % visible.length
      const item = visible[next]
      if (item) { setSlideIndex(next); setSelected(item); setCaption(item.caption ?? ''); setNotes(item.notes ?? ''); setTags((item.tags ?? []).join(', ')) }
    }, 3500)
    return () => window.clearInterval(timer)
  }, [slideshow, selected, slideIndex, visible])


  const openItem = (item: GalleryItem) => {
    setSlideshow(false)
    setSelected(item); setCaption(item.caption ?? ''); setNotes(item.notes ?? ''); setTags((item.tags ?? []).join(', '))
    setSlideIndex(Math.max(0, visible.findIndex(row => row.id === item.id)))
  }

  async function uploadFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    if (!supabase || !files.length) return
    const { data: auth } = await supabase.auth.getUser()
    const ownerId = auth.user?.id
    if (!ownerId) { setMessage('Your owner session has expired. Sign in again before uploading.'); return }
    setBusy(true); setMessage('')
    let uploaded = 0
    for (const file of files) {
      if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) { setMessage(`Skipped ${file.name}: only image and video files are supported.`); continue }
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-100)
      const path = `${ownerId}/${Date.now()}-${crypto.randomUUID()}-${safeName}`
      const { error: storageError } = await supabase.storage.from('personal-gallery').upload(path, file, { contentType: file.type, upsert: false })
      if (storageError) { setMessage(`Upload failed for ${file.name}: ${storageError.message}`); continue }
      const { error: rowError } = await supabase.from('gallery_items').insert({ owner_id: ownerId, album_id: albumFilter === 'all' ? null : albumFilter, storage_path: path, file_name: file.name, mime_type: file.type, file_size: file.size, tags: [] })
      if (rowError) { await supabase.storage.from('personal-gallery').remove([path]); setMessage(`File uploaded but its record could not be saved: ${rowError.message}`) }
      else uploaded++
    }
    const uploadNotice = uploaded ? `${uploaded} file${uploaded === 1 ? '' : 's'} added to your private gallery.` : ''
    await load()
    if (uploadNotice) setMessage(uploadNotice)
  }

  async function createAlbum(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase || !albumName.trim()) return
    setBusy(true)
    const { data: auth } = await supabase.auth.getUser()
    const { error } = await supabase.from('gallery_albums').insert({ owner_id: auth.user?.id, name: albumName.trim() })
    const albumNotice = error ? `Could not create album: ${error.message}` : 'Album created.'
    if (!error) { setAlbumName(''); setShowAlbumForm(false) }
    await load()
    setMessage(albumNotice)
  }

  async function updateItem() {
    if (!supabase || !selected) return
    setBusy(true)
    const cleanTags = tags.split(',').map(tag => tag.trim()).filter(Boolean).slice(0, 20)
    const { error } = await supabase.from('gallery_items').update({ caption: caption.trim() || null, notes: notes.trim() || null, tags: cleanTags }).eq('id', selected.id)
    if (error) setMessage(`Could not save details: ${error.message}`)
    else { await load(); setMessage('Gallery details saved.'); setSelected(current => current ? { ...current, caption: caption.trim() || null, notes: notes.trim() || null, tags: cleanTags } : null) }
    setBusy(false)
  }

  async function toggleFavourite(item: GalleryItem) {
    if (!supabase) return
    const next = !item.is_favorite
    const { error } = await supabase.from('gallery_items').update({ is_favorite: next }).eq('id', item.id)
    if (error) setMessage(`Could not update favourite: ${error.message}`)
    else { setItems(old => old.map(row => row.id === item.id ? { ...row, is_favorite: next } : row)); setSelected(current => current?.id === item.id ? { ...current, is_favorite: next } : current) }
  }

  async function deleteItem(item: GalleryItem) {
    if (!supabase || !window.confirm(`Permanently delete “${item.file_name}” from your gallery?`)) return
    setBusy(true)
    const { error: storageError } = await supabase.storage.from('personal-gallery').remove([item.storage_path])
    if (storageError) { setMessage(`Could not delete stored file: ${storageError.message}`); setBusy(false); return }
    const { error } = await supabase.from('gallery_items').delete().eq('id', item.id)
    const deleteNotice = error ? `File removed from storage, but its record needs cleanup: ${error.message}` : 'File deleted.'
    if (!error) setSelected(null)
    await load()
    setMessage(deleteNotice)
  }

  async function downloadItem(item: GalleryItem) {
    if (!supabase) return
    const { data, error } = await supabase.storage.from('personal-gallery').createSignedUrl(item.storage_path, 60, { download: item.file_name })
    if (error || !data?.signedUrl) { setMessage(`Download link unavailable: ${error?.message ?? 'Unknown error'}`); return }
    const anchor = document.createElement('a'); anchor.href = data.signedUrl; anchor.download = item.file_name; anchor.target = '_blank'; anchor.rel = 'noreferrer'; anchor.click()
  }

  const stepSlide = (direction: number) => {
    const next = (slideIndex + direction + visible.length) % visible.length
    if (visible[next]) openItem(visible[next])
  }

  return <div className="gallery-overlay" role="dialog" aria-modal="true" aria-label="Personal Gallery">
    <section className="gallery-workspace">
      <header className="gallery-header">
        <button className="gallery-back" onClick={onClose}><ArrowLeft size={17}/> <span>Back to ADEVERSE</span></button>
        <div className="gallery-brand"><span><Camera size={18}/></span><div><strong>PERSONAL GALLERY</strong><small>YOUR PRIVATE VISUAL ARCHIVE</small></div></div>
        <div className="gallery-private"><LockKeyhole size={13}/> PRIVATE BY DEFAULT</div>
        <button className="gallery-close" onClick={onClose} aria-label="Close gallery"><X size={19}/></button>
      </header>
      <main className="gallery-main">
        <div className="gallery-intro"><div><span className="gallery-kicker">A PLACE FOR THE MOMENTS THAT MATTER</span><h1>Your memories,<br/><em>beautifully kept.</em></h1><p>One private home for your photographs, videos and visual stories.</p></div><div className="gallery-intro-art"><div className="gallery-art-frame frame-one"/><div className="gallery-art-frame frame-two"/><div className="gallery-art-orbit"/></div></div>
        <div className="gallery-stats"><div><span>ALL MEDIA</span><strong>{items.length.toString().padStart(2,'0')}</strong></div><div><span>ALBUMS</span><strong>{albums.length.toString().padStart(2,'0')}</strong></div><div><span>FAVOURITES</span><strong>{items.filter(item=>item.is_favorite).length.toString().padStart(2,'0')}</strong></div><div><span>STORAGE USED</span><strong>{totalBytes ? formatSize(totalBytes) : '0 KB'}</strong></div></div>
        <div className="gallery-toolbar"><div className="gallery-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search filenames, captions, tags..."/></div><button className="gallery-action secondary" onClick={()=>setShowAlbumForm(value=>!value)}><FolderPlus size={16}/> New album</button><button className="gallery-action primary" onClick={()=>inputRef.current?.click()} disabled={busy}><UploadCloud size={16}/> Upload media</button><input ref={inputRef} type="file" accept="image/*,video/*" multiple hidden onChange={uploadFiles}/></div>
        {showAlbumForm && <form className="gallery-album-form" onSubmit={createAlbum}><input value={albumName} onChange={e=>setAlbumName(e.target.value)} placeholder="Album name (e.g. Family, Campus, Trips)" required maxLength={70}/><button type="submit" disabled={busy}>Create album</button><button type="button" onClick={()=>setShowAlbumForm(false)}>Cancel</button></form>}
        <div className="gallery-filters"><div className="gallery-tabs">{(['all','photos','videos','favourites'] as Filter[]).map(key=><button key={key} className={filter===key?'active':''} onClick={()=>setFilter(key)}>{key==='all'?'Everything':key==='photos'?'Photographs':key==='videos'?'Videos':'Favourites'}</button>)}</div><select value={albumFilter} onChange={e=>setAlbumFilter(e.target.value)}><option value="all">Every album</option>{albums.map(album=><option key={album.id} value={album.id}>{album.name}</option>)}</select></div>
        {message && <div className="gallery-message" role="status">{message}<button onClick={()=>setMessage('')} aria-label="Dismiss message"><X size={14}/></button></div>}
        {busy && <div className="gallery-loading"><LoaderCircle className="gallery-spin" size={17}/> Working with your private archive…</div>}
        {!busy && visible.length===0 ? <div className="gallery-empty"><div><ImagePlus size={27}/></div><h2>Your gallery starts here.</h2><p>Upload photographs or videos, then organise them into albums and add details worth remembering.</p><button className="gallery-action primary" onClick={()=>inputRef.current?.click()}><UploadCloud size={16}/> Add your first memories</button></div> : <div className="gallery-grid">{visible.map(item=><article className="gallery-card" key={item.id}><button className="gallery-thumb" onClick={()=>openItem(item)} aria-label={`Open ${item.file_name}`}>{item.mime_type.startsWith('video/')?<><video src={item.url} muted preload="metadata"/><span className="gallery-video-mark"><Play size={18} fill="currentColor"/></span></>:<img src={item.url} alt={item.caption||item.file_name} loading="lazy"/>}</button><div className="gallery-card-meta"><div><strong>{item.caption||item.file_name}</strong><small>{new Date(item.created_at).toLocaleDateString('en-GB')} · {formatSize(item.file_size)}</small></div><button onClick={()=>void toggleFavourite(item)} className={item.is_favorite?'is-favourite':''} aria-label={item.is_favorite?'Remove favourite':'Add favourite'}><Heart size={16} fill={item.is_favorite?'currentColor':'none'}/></button></div>{item.tags?.length>0&&<div className="gallery-card-tags">{item.tags.slice(0,3).map(tag=><span key={tag}>{tag}</span>)}</div>}</article>)}</div>}
        <div className="gallery-foot"><ShieldCheck size={15}/> Your files are stored in a private bucket. Only your authenticated owner account can access them. <span>{items.length} saved items</span></div>
      </main>
    </section>
    {selected && <div className="gallery-viewer" role="dialog" aria-modal="true" aria-label="Media details"><div className="gallery-viewer-top"><span>{selected.file_name}</span><div><button onClick={()=>setSlideshow(value=>!value)} aria-label={slideshow?'Pause slideshow':'Start slideshow'} title={slideshow?'Pause slideshow':'Start slideshow'}><Play size={16} fill={slideshow?'currentColor':'none'}/></button><button onClick={()=>void downloadItem(selected)} aria-label="Download"><ArrowDownToLine size={17}/></button><button onClick={()=>void toggleFavourite(selected)} aria-label="Favourite" className={selected.is_favorite?'is-favourite':''}><Heart size={17} fill={selected.is_favorite?'currentColor':'none'}/></button><button onClick={()=>void deleteItem(selected)} aria-label="Delete"><Trash2 size={17}/></button><button onClick={()=>{setSlideshow(false);setSelected(null)}} aria-label="Close viewer"><X size={19}/></button></div></div><div className="gallery-viewer-body"><button className="gallery-slide-arrow" onClick={()=>stepSlide(-1)} disabled={visible.length<2}><ChevronLeft/></button><div className="gallery-viewer-media">{selected.mime_type.startsWith('video/')?<video src={selected.url} controls autoPlay/>:<img src={selected.url} alt={selected.caption||selected.file_name}/>}</div><button className="gallery-slide-arrow" onClick={()=>stepSlide(1)} disabled={visible.length<2}><ChevronRight/></button><aside className="gallery-details"><label>Caption<input value={caption} onChange={e=>setCaption(e.target.value)} placeholder="Give this moment a title"/></label><label>Tags<input value={tags} onChange={e=>setTags(e.target.value)} placeholder="family, campus, celebration"/></label><label>Private note<textarea value={notes} onChange={e=>setNotes(e.target.value)} rows={4} placeholder="Add a note about this memory..."/></label><button className="gallery-action primary" onClick={()=>void updateItem()} disabled={busy}><Check size={15}/> Save details</button><small>Added {new Date(selected.created_at).toLocaleString()}</small></aside></div></div>}
  </div>
}
