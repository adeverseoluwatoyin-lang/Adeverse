import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import { Capacitor } from '@capacitor/core'
import { DeviceGallery } from './device-gallery'
import { ArrowLeft, Camera, ChevronLeft, ChevronRight, Film, FolderPlus, Heart, Image as ImageIcon, LoaderCircle, LockKeyhole, Pencil, RotateCcw, Save, Search, ShieldCheck, SlidersHorizontal, X } from 'lucide-react'

type MediaItem = { id: string; fileName: string; mimeType: string; size: number; dateAdded: string; width?: number; height?: number; duration?: number; albumName?: string; thumbnail?: string; url?: string; native?: boolean }
type Filter = 'all' | 'photos' | 'videos' | 'favourites'
const formatSize = (bytes: number) => bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(0)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`
const META_KEY = 'adeverse-gallery-local-meta-v1'

export default function PersonalGallery({ onClose }: { onClose: () => void }) {
  const pickerRef = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<MediaItem[]>([])
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [album, setAlbum] = useState('all')
  const [albums, setAlbums] = useState<string[]>([])
  const [favourites, setFavourites] = useState<string[]>([])
  const [albumMap, setAlbumMap] = useState<Record<string,string>>({})
  const [selected, setSelected] = useState<MediaItem | null>(null)
  const [openedUrl, setOpenedUrl] = useState('')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [offset, setOffset] = useState(0)
  const [hasMore, setHasMore] = useState(false)
  const [nativeMode, setNativeMode] = useState(false)
  const [editing, setEditing] = useState(false)
  const [rotation, setRotation] = useState(0)
  const [brightness, setBrightness] = useState(100)
  const [contrast, setContrast] = useState(100)
  const [saturation, setSaturation] = useState(100)
  const [localFiles, setLocalFiles] = useState<File[]>([])
  const [browserUrls, setBrowserUrls] = useState<string[]>([])

  const persistMeta = (nextAlbums: string[], nextFavourites: string[], nextMap: Record<string,string>) => {
    try { localStorage.setItem(META_KEY, JSON.stringify({ albums: nextAlbums, favourites: nextFavourites, albumMap: nextMap })) } catch { /* local storage may be full */ }
  }
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(META_KEY) || '{}')
      setAlbums(Array.isArray(saved.albums) ? saved.albums : [])
      setFavourites(Array.isArray(saved.favourites) ? saved.favourites : [])
      setAlbumMap(saved.albumMap && typeof saved.albumMap === 'object' ? saved.albumMap : {})
    } catch { /* ignore malformed local metadata */ }
  }, [])

  const loadDevicePage = useCallback(async (reset = false) => {
    if (!Capacitor.isNativePlatform()) {
      setMessage('To show your complete phone gallery automatically, open ADEVERSE in its Android app and grant photo/video access. In this browser you can still open selected files locally—nothing is uploaded.')
      return
    }
    setBusy(true); setMessage('')
    try {
      const access = await DeviceGallery.getAccess()
      if (!access.images && !access.videos && !access.selected) {
        const requested = await DeviceGallery.requestAccess()
        if (!requested.images && !requested.videos && !requested.selected) {
          setMessage('Media permission was not granted. Allow photo and video access in Android settings to browse your gallery.')
          setBusy(false); return
        }
      }
      const start = reset ? 0 : offset
      const result = await DeviceGallery.listMedia({ offset: start, limit: 60, type: 'all' })
      const rows = result.items.map((item: any) => ({ ...item, native: true, thumbnail: item.thumbnail ? `data:image/jpeg;base64,${item.thumbnail}` : '' })) as MediaItem[]
      setItems(old => reset ? rows : [...old, ...rows])
      setOffset(start + rows.length)
      setHasMore(Boolean(result.hasMore))
      setNativeMode(true)
      if (reset && rows.length === 0) setMessage('No photos or videos were found in the media access granted to ADEVERSE.')
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not read the device gallery.')
    } finally { setBusy(false) }
  }, [offset])

  useEffect(() => { void loadDevicePage(true) }, []) // load once on entry

  const visible = useMemo(() => items.filter(item => {
    const matchesType = filter === 'all' || (filter === 'photos' && item.mimeType.startsWith('image/')) || (filter === 'videos' && item.mimeType.startsWith('video/')) || (filter === 'favourites' && favourites.includes(item.id))
    const assignedAlbum = albumMap[item.id] || ''
    const matchesAlbum = album === 'all' || assignedAlbum === album
    return matchesType && matchesAlbum && `${item.fileName} ${item.albumName || ''}`.toLowerCase().includes(query.toLowerCase())
  }), [items, filter, favourites, album, albumMap, query])

  async function openItem(item: MediaItem) {
    setSelected(item); setEditing(false); setRotation(0); setBrightness(100); setContrast(100); setSaturation(100)
    if (!item.native) { setOpenedUrl(item.url || ''); return }
    setBusy(true)
    try {
      const result = await DeviceGallery.openMedia({ id: item.id, fileName: item.fileName, mimeType: item.mimeType })
      setOpenedUrl(Capacitor.convertFileSrc(result.path))
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not open this media file.')
      setSelected(null)
    } finally { setBusy(false) }
  }

  function addBrowserFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []).filter(file => file.type.startsWith('image/') || file.type.startsWith('video/'))
    event.target.value = ''
    if (!files.length) return
    browserUrls.forEach(URL.revokeObjectURL)
    const urls = files.map(file => URL.createObjectURL(file))
    setLocalFiles(files); setBrowserUrls(urls)
    setItems(files.map((file, index) => ({ id: `browser-${index}-${file.name}`, fileName: file.name, mimeType: file.type, size: file.size, dateAdded: file.lastModified ? new Date(file.lastModified).toISOString() : new Date().toISOString(), url: urls[index], native: false })))
    setMessage('These selected files are being viewed locally in this browser session. ADEVERSE has not uploaded them.')
  }

  function createAlbum() {
    const name = window.prompt('Name this album:')
    if (!name?.trim()) return
    const next = [...new Set([...albums, name.trim().slice(0,60)])]
    setAlbums(next); persistMeta(next, favourites, albumMap)
  }
  function assignAlbum(value: string) {
    if (!selected) return
    const next = { ...albumMap }
    if (value) next[selected.id] = value
    else delete next[selected.id]
    setAlbumMap(next); persistMeta(albums, favourites, next)
  }
  function toggleFavourite(item: MediaItem) {
    const next = favourites.includes(item.id) ? favourites.filter(id => id !== item.id) : [...favourites, item.id]
    setFavourites(next); persistMeta(albums, next, albumMap)
  }

  async function saveEditedCopy() {
    if (!selected || !openedUrl || !selected.mimeType.startsWith('image/')) return
    const image = new Image()
    image.src = openedUrl
    await new Promise<void>((resolve, reject) => { image.onload = () => resolve(); image.onerror = () => reject(new Error('Could not load the original image for editing.')) })
    const canvas = document.createElement('canvas')
    const sideways = Math.abs(rotation % 180) === 90
    canvas.width = sideways ? image.naturalHeight : image.naturalWidth
    canvas.height = sideways ? image.naturalWidth : image.naturalHeight
    const context = canvas.getContext('2d')
    if (!context) { setMessage('This device could not start the image editor.'); return }
    context.translate(canvas.width / 2, canvas.height / 2)
    context.rotate(rotation * Math.PI / 180)
    context.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`
    context.drawImage(image, -image.naturalWidth / 2, -image.naturalHeight / 2)
    const dataUrl = canvas.toDataURL('image/jpeg', .92)
    if (selected.native && Capacitor.isNativePlatform()) {
      setBusy(true)
      try {
        const saved = await DeviceGallery.saveEditedCopy({ dataUrl, fileName: `ADEVERSE-${selected.fileName.replace(/\.[^.]+$/, '')}-edited.jpg`, mimeType: 'image/jpeg' })
        setMessage(`Edited copy saved to your phone: ${saved.fileName || 'ADEVERSE Edited'}. The original was not changed.`)
        await loadDevicePage(true)
      } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save the edited copy.') }
      finally { setBusy(false) }
    } else {
      const link = document.createElement('a'); link.href = dataUrl; link.download = `ADEVERSE-${selected.fileName.replace(/\.[^.]+$/, '')}-edited.jpg`; link.click()
      setMessage('Edited copy downloaded. The original was not changed.')
    }
  }

  function closeViewer() {
    setSelected(null); setOpenedUrl(''); setEditing(false)
    if (Capacitor.isNativePlatform()) void DeviceGallery.clearCache().catch(() => undefined)
  }
  useEffect(() => () => { browserUrls.forEach(URL.revokeObjectURL); if (Capacitor.isNativePlatform()) void DeviceGallery.clearCache().catch(() => undefined) }, [browserUrls])

  useEffect(() => {
    if (!selected) return
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape' || event.key === 'Backspace') closeViewer() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [selected])

  const totalBytes = items.reduce((sum, item) => sum + (item.size || 0), 0)
  const selectedAlbum = selected ? albumMap[selected.id] || '' : ''

  return <div className="gallery-overlay" role="dialog" aria-modal="true" aria-label="Personal Gallery">
    <section className="gallery-workspace">
      <header className="gallery-header">
        <button className="gallery-back" onClick={onClose}><ArrowLeft size={17}/><span>Back to ADEVERSE</span></button>
        <div className="gallery-brand"><span><Camera size={18}/></span><div><strong>PERSONAL GALLERY</strong><small>LOCAL DEVICE LIBRARY</small></div></div>
        <div className="gallery-private"><LockKeyhole size={13}/> ON-DEVICE · PRIVATE</div>
        <button className="gallery-close" onClick={onClose} aria-label="Close gallery"><X size={19}/></button>
      </header>
      <main className="gallery-main">
        <div className="gallery-intro"><div><span className="gallery-kicker">YOUR MOMENTS STAY YOURS</span><h1>Your memories,<br/><em>right where they belong.</em></h1><p>Browse your phone's photos and videos without uploading your library to ADEVERSE.</p></div><div className="gallery-intro-art"><div className="gallery-art-frame frame-one"/><div className="gallery-art-frame frame-two"/></div></div>
        <div className="gallery-stats"><div><span>MEDIA FOUND</span><strong>{items.length.toString().padStart(2,'0')}{hasMore?'+':''}</strong></div><div><span>LOCAL ALBUMS</span><strong>{albums.length.toString().padStart(2,'0')}</strong></div><div><span>FAVOURITES</span><strong>{favourites.length.toString().padStart(2,'0')}</strong></div><div><span>DEVICE MEDIA SIZE</span><strong>{totalBytes?formatSize(totalBytes):'—'}</strong></div></div>
        <div className="gallery-toolbar"><div className="gallery-search"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search photos and videos..."/></div><button className="gallery-action secondary" onClick={createAlbum}><FolderPlus size={16}/> New album</button><button className="gallery-action primary" onClick={()=>pickerRef.current?.click()}><ImageIcon size={16}/> Open selected</button><input ref={pickerRef} type="file" accept="image/*,video/*" multiple hidden onChange={addBrowserFiles}/></div>
        <div className="gallery-filters"><div className="gallery-tabs">{(['all','photos','videos','favourites'] as Filter[]).map(key=><button key={key} className={filter===key?'active':''} onClick={()=>setFilter(key)}>{key==='all'?'Everything':key==='photos'?'Photos':key==='videos'?'Videos':'Favourites'}</button>)}</div><select value={album} onChange={e=>setAlbum(e.target.value)}><option value="all">Every album</option>{albums.map(name=><option key={name} value={name}>{name}</option>)}</select></div>
        {message && <div className="gallery-message" role="status">{message}<button onClick={()=>setMessage('')} aria-label="Dismiss"><X size={14}/></button></div>}
        {busy && <div className="gallery-loading"><LoaderCircle className="gallery-spin" size={17}/> Reading your device library…</div>}
        {!busy && visible.length===0 && <div className="gallery-empty"><div><Camera size={27}/></div><h2>{nativeMode?'No media in this view.':'Your phone gallery is ready to connect.'}</h2><p>{nativeMode?'Try another filter or refresh the device library.':'The full-library view requires the ADEVERSE Android app. You can still open selected photos/videos here, locally, without importing or uploading them.'}</p><button className="gallery-action primary" onClick={()=>nativeMode?void loadDevicePage(true):pickerRef.current?.click()}>{nativeMode?'Refresh gallery':'Choose media on this device'}</button></div>}
        {visible.length>0 && <div className="gallery-grid">{visible.map(item=><article className="gallery-card" key={item.id}><button className="gallery-thumb" onClick={()=>void openItem(item)} aria-label={`Open ${item.fileName}`}>{item.thumbnail?<img src={item.thumbnail} alt={item.fileName} loading="lazy"/>:item.mimeType.startsWith('video/')?<div className="gallery-local-video"><Film size={28}/></div>:<div className="gallery-local-video"><ImageIcon size={28}/></div>}{item.mimeType.startsWith('video/')&&<span className="gallery-video-mark"><Film size={17}/></span>}</button><div className="gallery-card-meta"><div><strong>{item.fileName}</strong><small>{new Date(item.dateAdded).toLocaleDateString('en-GB')} · {formatSize(item.size)}</small></div><button onClick={()=>toggleFavourite(item)} className={favourites.includes(item.id)?'is-favourite':''} aria-label="Toggle favourite"><Heart size={16} fill={favourites.includes(item.id)?'currentColor':'none'}/></button></div><div className="gallery-card-tags">{albumMap[item.id]&&<span>{albumMap[item.id]}</span>}</div></article>)}</div>}
        {hasMore && <button className="gallery-load-more" onClick={()=>void loadDevicePage(false)} disabled={busy}>Load more from phone</button>}
        {localFiles.length>0 && <button className="gallery-load-more" onClick={()=>{browserUrls.forEach(URL.revokeObjectURL);setBrowserUrls([]);setLocalFiles([]);setItems([])}}>Clear browser selection</button>}
        <div className="gallery-foot"><ShieldCheck size={15}/> Original files remain on your phone. ADEVERSE reads them only after Android permission is granted; it does not upload them. <span>{nativeMode?'DEVICE LIBRARY':'BROWSER MODE'}</span></div>
      </main>
    </section>
    {selected && <div className="gallery-viewer" role="dialog" aria-modal="true" aria-label="Media viewer"><div className="gallery-viewer-top"><button className="gallery-viewer-back" onClick={closeViewer}><ArrowLeft size={17}/> Back to gallery</button><span>{selected.fileName}</span><div><button onClick={()=>toggleFavourite(selected)} aria-label="Favourite"><Heart size={17} fill={favourites.includes(selected.id)?'currentColor':'none'}/></button>{selected.mimeType.startsWith('image/')&&<button onClick={()=>setEditing(v=>!v)} aria-label="Edit image"><Pencil size={17}/></button>}<button onClick={closeViewer} aria-label="Close"><X size={19}/></button></div></div><div className="gallery-viewer-body"><button className="gallery-slide-arrow" onClick={()=>{const i=visible.findIndex(x=>x.id===selected.id);const next=visible[(i-1+visible.length)%visible.length];if(next)void openItem(next)}} disabled={visible.length<2}><ChevronLeft/></button><div className="gallery-viewer-media">{selected.mimeType.startsWith('video/')?<video src={openedUrl} controls playsInline/>:<img src={openedUrl} alt={selected.fileName} style={{filter:`brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`,transform:`rotate(${rotation}deg)`}}/>}</div><button className="gallery-slide-arrow" onClick={()=>{const i=visible.findIndex(x=>x.id===selected.id);const next=visible[(i+1)%visible.length];if(next)void openItem(next)}} disabled={visible.length<2}><ChevronRight/></button><aside className="gallery-details"><label>Album<select value={selectedAlbum} onChange={e=>assignAlbum(e.target.value)}><option value="">No album</option>{albums.map(name=><option key={name} value={name}>{name}</option>)}</select></label>{editing&&<><div className="gallery-editor-title"><SlidersHorizontal size={14}/> IMAGE ADJUSTMENTS</div><label>Rotation <input type="range" min="-180" max="180" step="90" value={rotation} onChange={e=>setRotation(Number(e.target.value))}/></label><label>Brightness {brightness}%<input type="range" min="50" max="160" value={brightness} onChange={e=>setBrightness(Number(e.target.value))}/></label><label>Contrast {contrast}%<input type="range" min="50" max="160" value={contrast} onChange={e=>setContrast(Number(e.target.value))}/></label><label>Saturation {saturation}%<input type="range" min="0" max="200" value={saturation} onChange={e=>setSaturation(Number(e.target.value))}/></label><button className="gallery-action primary" onClick={()=>void saveEditedCopy()} disabled={busy}><Save size={15}/> Save edited copy</button><button className="gallery-action secondary" onClick={()=>{setRotation(0);setBrightness(100);setContrast(100);setSaturation(100)}}><RotateCcw size={14}/> Reset edits</button></>}<small>Original remains untouched. Edits are saved as a separate copy.</small></aside></div></div>}
  </div>
}
