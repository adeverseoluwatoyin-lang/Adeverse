import { useEffect, useRef, useState } from 'react'
import { AudioLines, CheckCircle2, Headphones, Music2, Pause, Play, Repeat, Upload, Volume2 } from 'lucide-react'
import './code-and-chill.css'

const DB_NAME = 'adeverse-entertainment-media'
const STORE_NAME = 'library'
const TRACK_ID = 'adeverse-code-and-chill-original'
const MAX_BYTES = 50 * 1024 * 1024

type TrackRecord = { id: string; name: string; type: 'audio'; size: number; blob: Blob }

function openLibrary(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME, { keyPath: 'id' })
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('The music library could not be opened.'))
  })
}

async function readTrack(): Promise<TrackRecord | null> {
  const db = await openLibrary()
  return new Promise((resolve, reject) => {
    const request = db.transaction(STORE_NAME, 'readonly').objectStore(STORE_NAME).getAll()
    request.onsuccess = () => {
      const records = request.result as TrackRecord[]
      resolve(records.find(item => item.id === TRACK_ID) || records.find(item => item.type === 'audio' && /code\s*&\s*chill/i.test(item.name)) || null)
      db.close()
    }
    request.onerror = () => { db.close(); reject(request.error || new Error('The track could not be read.')) }
  })
}

async function saveTrack(file: File): Promise<void> {
  const db = await openLibrary()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(STORE_NAME, 'readwrite')
    transaction.objectStore(STORE_NAME).put({ id: TRACK_ID, name: 'CODE & CHILL — Adeshina', type: 'audio', size: file.size, blob: file } satisfies TrackRecord)
    transaction.oncomplete = () => { db.close(); resolve() }
    transaction.onerror = () => { db.close(); reject(transaction.error || new Error('The track could not be saved.')) }
  })
  window.dispatchEvent(new Event('adeverse-media-library-updated'))
}

export default function CodeAndChillPlayer() {
  const audioRef = useRef<HTMLAudioElement>(null)
  const [trackUrl, setTrackUrl] = useState('')
  const [trackSize, setTrackSize] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [repeat, setRepeat] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(0.85)

  useEffect(() => {
    let alive = true
    let currentUrl = ''
    const restore = async () => {
      try {
        const record = await readTrack()
        if (!alive) return
        if (record?.blob) {
          currentUrl = URL.createObjectURL(record.blob)
          setTrackUrl(currentUrl)
          setTrackSize(record.size || record.blob.size)
        } else setTrackUrl('')
      } catch (e) {
        if (alive) setError(e instanceof Error ? e.message : 'Could not load CODE & CHILL.')
      } finally {
        if (alive) setLoading(false)
      }
    }
    void restore()
    return () => { alive = false; if (currentUrl) URL.revokeObjectURL(currentUrl) }
  }, [])

  useEffect(() => {
    if (audioRef.current) audioRef.current.volume = volume
  }, [volume, trackUrl])

  const chooseFile = async (file?: File) => {
    if (!file) return
    if (!file.type.startsWith('audio/')) { setError('Choose an MP3 or another supported audio file.'); return }
    if (file.size > MAX_BYTES) { setError('Choose an audio file smaller than 50 MB.'); return }
    setBusy(true); setError('')
    try {
      await saveTrack(file)
      const record = await readTrack()
      if (record?.blob) {
        setTrackUrl(old => { if (old) URL.revokeObjectURL(old); return URL.createObjectURL(record.blob) })
        setTrackSize(record.size || file.size)
      }
      setPlaying(false)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The track could not be saved.')
    } finally { setBusy(false) }
  }

  const togglePlayback = async () => {
    const audio = audioRef.current
    if (!audio || !trackUrl) return
    if (audio.paused) {
      try { await audio.play(); setPlaying(true) }
      catch { setError('Playback was blocked. Tap Play again to start the track.') }
    } else { audio.pause(); setPlaying(false) }
  }

  return <section className="code-chill-card" aria-label="CODE & CHILL music player">
    <div className="code-chill-topline"><span><Headphones size={13}/> ADEVERSE ORIGINAL</span><span className="code-chill-badge">FEATURED TRACK</span></div>
    <div className="code-chill-main">
      <div className="code-chill-cover"><div className="code-chill-disc"><AudioLines size={34}/></div><span>ADESHINA · 2026</span></div>
      <div className="code-chill-info">
        <div className="code-chill-kicker">AFROBEAT · AMAPIANO FUSION</div>
        <h3>CODE <i>&</i> CHILL</h3>
        <p>Adeshina <span>•</span> Software Development Office soundtrack</p>
        <div className="code-chill-actions">
          {trackUrl ? <button type="button" className="code-chill-play" onClick={() => void togglePlayback()}>{playing ? <Pause size={16} fill="currentColor"/> : <Play size={16} fill="currentColor"/>}{playing ? 'Pause track' : 'Play track'}</button> : <label className="code-chill-play"><Upload size={16}/>{busy ? 'Saving track…' : 'Add your MP3'}<input hidden type="file" accept="audio/*" disabled={busy} onChange={e => { void chooseFile(e.target.files?.[0]); e.currentTarget.value = '' }}/></label>}
          <button type="button" className={repeat ? 'code-chill-icon active' : 'code-chill-icon'} title="Repeat track" aria-label="Repeat track" onClick={() => setRepeat(value => !value)}><Repeat size={16}/></button>
          <label className="code-chill-volume" title="Volume"><Volume2 size={15}/><input aria-label="Volume" type="range" min="0" max="1" step="0.01" value={volume} onChange={e => setVolume(Number(e.target.value))}/></label>
        </div>
        {trackUrl ? <div className="code-chill-audio"><audio ref={audioRef} src={trackUrl} controls preload="metadata" loop={repeat} onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)} onEnded={() => setPlaying(false)}/><small>{(trackSize / 1024 / 1024).toFixed(1)} MB · Saved in this browser's ADEVERSE music library</small></div> : <div className="code-chill-empty">{loading ? 'Checking your ADEVERSE music library…' : 'Add the MP3 once here. It will also appear in Entertainment Complex → Music Centre.'}</div>}
      </div>
    </div>
    {error && <p className="code-chill-error" role="status">{error}</p>}
    {trackUrl && <div className="code-chill-saved"><CheckCircle2 size={13}/> Track ready in your local music library</div>}
    <div className="code-chill-foot"><Music2 size={13}/> Built for coding sessions, late-night ideas and deployment wins.</div>
  </section>
}
