import { useEffect, useState } from 'react'

type Caption = { id: string; start: number; end: number; text: string }

export default function SubtitleStudio({ projectId }: { projectId: string }) {
  const [rows, setRows] = useState<Caption[]>([])
  const [start, setStart] = useState(0)
  const [end, setEnd] = useState(3)
  const [text, setText] = useState('')
  const [notice, setNotice] = useState('Captions are stored locally on this device.')
  useEffect(() => {
    if (!projectId) return
    try { setRows(JSON.parse(localStorage.getItem('adeverse-video-captions:' + projectId) || '[]')) }
    catch { setRows([]) }
  }, [projectId])
  useEffect(() => {
    if (projectId) localStorage.setItem('adeverse-video-captions:' + projectId, JSON.stringify(rows))
  }, [projectId, rows])
  function add() {
    if (!text.trim() || end <= start) { setNotice('Enter text and a valid time range.'); return }
    setRows(old => [...old, { id: crypto.randomUUID(), start, end, text: text.trim() }].sort((a,b) => a.start-b.start))
    setText(''); setNotice('Caption added.')
  }
  async function importFile(file: File) {
    try {
      const blocks = (await file.text()).replace(/\r/g, '').trim().split(/\n\s*\n/)
      const parsed: Caption[] = []
      for (const block of blocks) {
        const lines = block.split('\n')
        const index = lines.findIndex(line => line.includes('-->'))
        if (index < 0) continue
        const match = lines[index].match(/(\d{2}):(\d{2}):(\d{2})[,\.](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[,\.](\d{3})/)
        if (!match) continue
        const seconds = (h:string,m:string,s:string,ms:string) => +h*3600 + +m*60 + +s + +ms/1000
        const caption = lines.slice(index+1).join('\n').trim()
        if (caption) parsed.push({ id: crypto.randomUUID(), start: seconds(match[1],match[2],match[3],match[4]), end: seconds(match[5],match[6],match[7],match[8]), text: caption })
      }
      if (!parsed.length) throw new Error('No valid SRT entries found.')
      setRows(parsed.sort((a,b)=>a.start-b.start)); setNotice('Imported ' + parsed.length + ' subtitle entries.')
    } catch (error) { setNotice(error instanceof Error ? error.message : 'SRT import failed.') }
  }
  function exportFile() {
    const stamp = (n:number) => {
      const ms=Math.max(0,Math.round(n*1000)), h=Math.floor(ms/3600000), m=Math.floor(ms%3600000/60000), s=Math.floor(ms%60000/1000), milli=ms%1000
      return String(h).padStart(2,'0')+':'+String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')+','+String(milli).padStart(3,'0')
    }
    const body=rows.map((c,i)=>(i+1)+'\n'+stamp(c.start)+' --> '+stamp(c.end)+'\n'+c.text).join('\n\n')
    const url=URL.createObjectURL(new Blob([body],{type:'text/plain;charset=utf-8'}))
    const link=document.createElement('a'); link.href=url; link.download='ADEVERSE-subtitles.srt'; link.click(); URL.revokeObjectURL(url)
    setNotice('SRT subtitle file exported.')
  }
  return <section className="ve-caption-card">
    <b>Subtitle & Caption Studio</b>
    <p>Create timed subtitles, import SRT files, edit entries and export subtitle tracks.</p>
    <div className="ve-caption-row">
      <label>Start (sec)<input type="number" min="0" step=".1" value={start} onChange={e=>setStart(Number(e.target.value))}/></label>
      <label>End (sec)<input type="number" min=".1" step=".1" value={end} onChange={e=>setEnd(Number(e.target.value))}/></label>
    </div>
    <textarea rows={3} maxLength={500} value={text} onChange={e=>setText(e.target.value)} placeholder="Type the subtitle for this moment…"/>
    <button onClick={add}>Add caption</button>
    <div className="ve-caption-actions">
      <label>Import SRT<input type="file" accept=".srt,text/plain" onChange={e=>{const file=e.target.files?.[0];if(file)void importFile(file)}}/></label>
      <button disabled={!rows.length} onClick={exportFile}>Export SRT</button>
    </div>
    <div className="ve-caption-list">{rows.map(row=><div key={row.id}>
      <small>{row.start.toFixed(1)}s – {row.end.toFixed(1)}s</small>
      <textarea rows={2} value={row.text} onChange={e=>setRows(old=>old.map(c=>c.id===row.id?{...c,text:e.target.value}:c))}/>
      <button onClick={()=>setRows(old=>old.filter(c=>c.id!==row.id))}>Delete</button>
    </div>)}</div>
    <small>{rows.length} subtitle entries · {notice} · Auto-transcription from uploaded video is not yet connected.</small>
  </section>
}
