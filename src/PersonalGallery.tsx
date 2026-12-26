import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Camera, Film, Heart, ImagePlus, LoaderCircle, Search, Trash2, X } from 'lucide-react'
import { supabase } from './lib/supabase'
import './personal-gallery.css'

type GalleryItem = {
  id: string
  storage_path: string
  file_name: string
  mime_type: string
  caption: string | null
  album_name: string | null
  is_favourite: boolean
  created_at: string
}

const BUCKET = 'adeverse-personal-gallery'
const MAX_FILE_SIZE = 50 * 1024 * 1024

export default function PersonalGallery({ onClose }: { onClose: () => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<GalleryItem[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<'all' | 'photos' | 'videos' | 'favourites'>('all')
  const [selectedAlbum, setSelectedAlbum] = useState('All memories')
  const [newAlbum, setNewAlbum] = useState('')
  const [caption, setCaption] = useState('')

  async function load() {
    if (!supabase) {
      setNotice('Connect Supabase to open your private gallery.')
      return
    }
    setBusy(true)
    const { data, error } = await supabase.from('adeverse_gallery_items').select('*').order('created_at', { ascending: false }).limit(300)
    if (error) {
      setNotice('Gallery database is not ready. Run the Personal Gallery migration in Supabase.')
      setBusy(false)
      return
    }
    const rows = (data ?? []) as GalleryItem[]
    setItems(rows)
    const signed = await Promise.all(rows.map(async row => {
      const { data: link } = await supabase!.storage.from(BUCKET).createSignedUrl(row.storage_path, 3600)
      return [row.id, link?.signedUrl ?? ''] as const
    }))
    setUrls(Object.fromEntries(signed))
    setBusy(false)
  }

  useEffect(() => { void load() }, [])

  async function upload(files: FileList | null) {
    if (!supabase || !files?.length) return
    setBusy(true)
    setNotice('')
    const { data: authData } = await supabase.auth.getUser()
    const user = authData.user
    if (!user) {
      setNotice('Sign in again to upload to your private gallery.')
      setBusy(false)
      return
    }

    let uploaded = 0
    const albumName = newAlbum.trim() || 'Unsorted'
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
        setNotice(file.name + ': only photo and video files are supported.')
        continue
      }
      if (file.size > MAX_FILE_SIZE) {
        setNotice(file.name + ': file is larger than the 50 MB limit and was skipped.')
        continue
      }

      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
      const path = user.id + '/' + crypto.randomUUID() + '-' + safeName
      const { error: uploadError } = await supabase.storage.from(BUCKET).upload(path, file, {
        contentType: file.type,
        upsert: false,
      })
      if (uploadError) {
        setNotice(file.name + ': ' + uploadError.message)
        continue
      }

      const { error: rowError } = await supabase.from('adeverse_gallery_items').insert({
        owner_id: user.id,
        storage_path: path,
        file_name: file.name,
        mime_type: file.type,
        caption: caption.trim() || null,
        album_name: albumName,
      })
      if (rowError) {
        await supabase.storage.from(BUCKET).remove([path])
        setNotice(file.name + ': ' + rowError.message)
        continue
      }
      uploaded++
    }

    setCaption('')
    if (uploaded > 0) setNotice(uploaded + ' file(s) imported successfully from your phone.')
    setBusy(false)
    await load()
    if (input.current) input.current.value = ''
  }

  async function toggleFavourite(item: GalleryItem) {
    if (!supabase) return
    const { error } = await supabase.from('adeverse_gallery_items').update({ is_favourite: !item.is_favourite }).eq('id', item.id)
    if (error) setNotice(error.message)
    else setItems(old => old.map(x => x.id === item.id ? { ...x, is_favourite: !x.is_favourite } : x))
  }

  async function remove(item: GalleryItem) {
    if (!supabase || !window.confirm('Permanently delete "' + item.file_name + '" from your gallery? This cannot be undone.')) return
    setBusy(true)
    const { error: storageError } = await supabase.storage.from(BUCKET).remove([item.storage_path])
    if (storageError) {
      setNotice('Could not delete the stored file: ' + storageError.message)
      setBusy(false)
      return
    }
    const { error: rowError } = await supabase.from('adeverse_gallery_items').delete().eq('id', item.id)
    if (rowError) {
      setNotice('The media file was removed, but its gallery record could not be deleted: ' + rowError.message)
      setBusy(false)
      await load()
      return
    }
    setItems(old => old.filter(x => x.id !== item.id))
    setUrls(old => {
      const next = { ...old }
      delete next[item.id]
      return next
    })
    setNotice('File deleted permanently.')
    setBusy(false)
  }

  const albums = ['All memories', ...Array.from(new Set(items.map(x => x.album_name || 'Unsorted')))]
  const visible = items.filter(item =>
    (selectedAlbum === 'All memories' || (item.album_name || 'Unsorted') === selectedAlbum) &&
    (filter === 'all' || (filter === 'photos' && item.mime_type.startsWith('image/')) ||
      (filter === 'videos' && item.mime_type.startsWith('video/')) || (filter === 'favourites' && item.is_favourite)) &&
    (item.file_name + ' ' + (item.caption ?? '')).toLowerCase().includes(query.toLowerCase())
  )

  return <div className="pg-overlay" role="dialog" aria-modal="true" aria-label="Personal Gallery">
    <section className="pg-shell">
      <header className="pg-header">
        <button onClick={onClose} aria-label="Back"><ArrowLeft size={18} /></button>
        <div className="pg-brand"><span><Camera size={20} /></span><div><small>YOUR PRIVATE SPACE</small><h2>Personal Gallery</h2></div></div>
        <button onClick={onClose} aria-label="Close"><X size={19} /></button>
      </header>
      <div className="pg-intro">
        <div><span>MEMORIES, KEPT YOUR WAY</span><h3>Your moments.<br /><em>Your own collection.</em></h3><p>Choose photos and videos directly from your phone. Selected files upload automatically.</p></div>
        <div className="pg-count"><strong>{items.length}</strong><small>MEMORIES</small></div>
      </div>
      <div className="pg-upload">
        <div className="pg-upload-copy"><ImagePlus size={21} /><div><strong>Import from your phone</strong><small>Photos and videos up to 50 MB each · automatic upload after selection.</small></div></div>
        <input value={caption} onChange={e => setCaption(e.target.value)} placeholder="Optional caption for selected files" />
        <div className="pg-upload-actions">
          <input aria-label="Album name" value={newAlbum} onChange={e => setNewAlbum(e.target.value)} placeholder="Album name (optional)" />
          <button disabled={busy} onClick={() => input.current?.click()}>{busy ? <LoaderCircle size={16} /> : <ImagePlus size={16} />} Choose from phone</button>
          <input ref={input} hidden type="file" accept="image/*,video/*" multiple onChange={e => void upload(e.target.files)} />
        </div>
      </div>
      <div className="pg-toolbar">
        <div className="pg-filters">{(['all', 'photos', 'videos', 'favourites'] as const).map(x =>
          <button key={x} className={filter === x ? 'active' : ''} onClick={() => setFilter(x)}>{x === 'all' ? 'All' : x === 'photos' ? 'Photos' : x === 'videos' ? 'Videos' : 'Favourites'}</button>
        )}</div>
        <label><Search size={15} /><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search memories" /></label>
      </div>
      <div className="pg-albums">{albums.map(x =>
        <button key={x} className={selectedAlbum === x ? 'active' : ''} onClick={() => setSelectedAlbum(x)}>{x}</button>
      )}</div>
      {notice && <div className="pg-notice">{notice}</div>}
      <div className="pg-grid">
        {visible.map(item => <article key={item.id} className="pg-item">
          <div className="pg-media">
            {urls[item.id] ? (item.mime_type.startsWith('video/') ? <video src={urls[item.id]} controls preload="metadata" /> : <img src={urls[item.id]} alt={item.caption || item.file_name} />) :
              <div className="pg-placeholder">{item.mime_type.startsWith('video/') ? <Film /> : <Camera />}</div>}
            <button className={item.is_favourite ? 'favourite' : ''} onClick={() => void toggleFavourite(item)} aria-label="Toggle favourite"><Heart size={16} fill={item.is_favourite ? 'currentColor' : 'none'} /></button>
            <button className="delete" disabled={busy} onClick={() => void remove(item)} aria-label="Delete media"><Trash2 size={15} /></button>
          </div>
          <div className="pg-item-copy"><strong>{item.caption || item.file_name}</strong><small>{item.album_name || 'Unsorted'} · {new Date(item.created_at).toLocaleDateString()}</small></div>
        </article>)}
        {!busy && visible.length === 0 && <div className="pg-empty"><Camera size={28} /><strong>Your gallery is ready.</strong><p>Choose photos or videos from your phone. They will upload automatically after selection.</p></div>}
      </div>
      <footer className="pg-footer">PRIVATE BY DEFAULT · ONLY YOUR SIGNED-IN ACCOUNT CAN ACCESS THESE FILES</footer>
    </section>
  </div>
}
