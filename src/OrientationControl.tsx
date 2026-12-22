import { useEffect, useState } from 'react'
import { Monitor, Smartphone, RotateCcw } from 'lucide-react'

type OrientationMode = 'auto' | 'portrait' | 'landscape'
const STORAGE_KEY = 'adeverse-orientation-mode'
const EVENT_NAME = 'adeverse:orientation-change'

function readMode(): OrientationMode {
  try {
    const saved = localStorage.getItem(STORAGE_KEY)
    return saved === 'portrait' || saved === 'landscape' ? saved : 'auto'
  } catch { return 'auto' }
}

export default function OrientationControl() {
  const [mode, setMode] = useState<OrientationMode>(readMode)

  useEffect(() => {
    const sync = () => setMode(readMode())
    window.addEventListener(EVENT_NAME, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(EVENT_NAME, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  useEffect(() => {
    document.documentElement.dataset.orientation = mode
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (value: string) => Promise<void>
      unlock?: () => void
    }
    if (mode === 'auto') {
      try { orientation.unlock?.() } catch { /* Device/browser may not expose orientation unlock. */ }
      return
    }
    try {
      const result = orientation.lock?.(mode)
      result?.catch(() => {
        // CSS layout preference remains active when browser-level rotation is restricted.
      })
    } catch {
      // CSS layout preference remains active when browser-level rotation is restricted.
    }
  }, [mode])

  const choose = (next: OrientationMode) => {
    setMode(next)
    try { localStorage.setItem(STORAGE_KEY, next) } catch { /* Keep the control usable without storage. */ }
    window.dispatchEvent(new Event(EVENT_NAME))
  }

  return <div className="orientation-control" role="group" aria-label="Screen orientation">
    <span className="orientation-label">VIEW</span>
    <button type="button" className={mode === 'portrait' ? 'active' : ''} aria-pressed={mode === 'portrait'} onClick={() => choose('portrait')} title="Portrait layout"><Smartphone size={14}/><span>Portrait</span></button>
    <button type="button" className={mode === 'landscape' ? 'active' : ''} aria-pressed={mode === 'landscape'} onClick={() => choose('landscape')} title="Landscape layout"><Monitor size={14}/><span>Landscape</span></button>
    <button type="button" className={mode === 'auto' ? 'active' : ''} aria-pressed={mode === 'auto'} onClick={() => choose('auto')} title="Follow device orientation"><RotateCcw size={13}/><span>Auto</span></button>
  </div>
}
