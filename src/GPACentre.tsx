import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Activity, ArrowLeft, BookOpen, Calculator, Download, GraduationCap, Plus, Save, Settings2, Target, Trash2, TrendingUp, X } from 'lucide-react'
import { supabase } from './lib/supabase'
import './gpa-centre.css'
import { printElement } from './lib/printDocument'

type GradeBand = { grade: string; min: number; points: number }
type Course = { id: string; code: string; title: string; units: number; score: number }
type Semester = { id: string; title: string; academic_year: string; term: string; courses: Course[]; created_at?: string }
const DEFAULT_SCALE: GradeBand[] = [
  { grade: 'A', min: 70, points: 5 }, { grade: 'B', min: 60, points: 4 },
  { grade: 'C', min: 50, points: 3 }, { grade: 'D', min: 45, points: 2 },
  { grade: 'E', min: 40, points: 1 }, { grade: 'F', min: 0, points: 0 },
]
const uid = () => globalThis.crypto?.randomUUID?.() ?? `course-${Date.now()}-${Math.random().toString(36).slice(2)}`
const gradeFor = (score: number, scale: GradeBand[]) => [...scale].sort((a,b)=>b.min-a.min).find(g=>score>=g.min) ?? scale[scale.length-1]
const safeNumber = (value: number, min: number, max: number) => Math.min(max, Math.max(min, Number.isFinite(value) ? value : min))
const format = (value: number) => Number.isFinite(value) ? value.toFixed(2) : '0.00'

export default function GPACentre({ onClose }: { onClose: () => void }) {
  const [semesters, setSemesters] = useState<Semester[]>([])
  const [scale, setScale] = useState<GradeBand[]>(DEFAULT_SCALE)
  const [target, setTarget] = useState(4.5)
  const [selected, setSelected] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [showScale, setShowScale] = useState(false)
  const [showSemesterForm, setShowSemesterForm] = useState(false)
  const [semesterForm, setSemesterForm] = useState({ title: 'First Semester', academic_year: '2026/2027', term: 'First Semester' })
  const [courseForm, setCourseForm] = useState({ code: '', title: '', units: 3, score: 0 })
  const [whatIf, setWhatIf] = useState<Record<string, number>>({})
  const [requiredUnits, setRequiredUnits] = useState(18)
  const [quickCourses,setQuickCourses]=useState<{id:string;code:string;units:number;score:number}[]>([])
  const [quickForm,setQuickForm]=useState({code:'',units:3,score:0})

  useEffect(() => {
    let alive = true
    async function load() {
      setLoading(true)
      let cached: Semester[] = []
      let cachedSettings: any = {}
      try {
        cached = JSON.parse(localStorage.getItem('adeverse-gpa-semesters') || '[]') as Semester[]
        cachedSettings = JSON.parse(localStorage.getItem('adeverse-gpa-settings') || '{}')
      } catch { /* ignore a damaged local cache and allow a clean workspace */ }
      if (alive) {
        setSemesters(cached)
        setScale(Array.isArray(cachedSettings.scale) && cachedSettings.scale.length ? cachedSettings.scale : DEFAULT_SCALE)
        setTarget(Number(cachedSettings.target ?? 4.5))
        setSelected(cached[0]?.id || '')
      }
      if (!supabase) {
        if (alive) { setMessage('Offline mode: your academic records are saved on this device.'); setLoading(false) }
        return
      }
      try {
        const { data: auth, error: authError } = await supabase.auth.getUser()
        if (authError || !auth.user) {
          if (alive) { setMessage('Sign in to sync your academic records. Your local backup remains available on this device.'); setLoading(false) }
          return
        }
        const [{ data, error }, { data: settings, error: settingsError }] = await Promise.all([
          supabase.from('gpa_semesters').select('id,title,academic_year,term,courses,created_at').order('created_at', { ascending: true }),
          supabase.from('gpa_settings').select('grading_scale,target_cgpa').maybeSingle(),
        ])
        if (!alive) return
        if (error) {
          setMessage('Cloud records could not be loaded; your device backup is shown. Details: ' + error.message)
        } else if ((data ?? []).length) {
          const rows = (data ?? []).map((row: any) => ({ ...row, courses: Array.isArray(row.courses) ? row.courses : [] })) as Semester[]
          setSemesters(rows); setSelected(rows[0]?.id || '')
        } else if (cached.length) {
          setMessage('No cloud semesters were found, so your local backup is shown. Add or edit a record to sync it.')
        }
        if (settingsError) setMessage(old => old || 'Grading preferences could not be loaded: ' + settingsError.message)
        else if (settings) { setScale(settings.grading_scale || DEFAULT_SCALE); setTarget(Number(settings.target_cgpa ?? 4.5)) }
        setLoading(false)
      } catch (error) {
        if (alive) { setMessage('Cloud sync is temporarily unavailable. Your device backup remains available.'); setLoading(false) }
      }
    }
    void load()
    return () => { alive = false }
  }, [])

  useEffect(() => {
    if (loading) return
    try {
      localStorage.setItem('adeverse-gpa-semesters', JSON.stringify(semesters))
      localStorage.setItem('adeverse-gpa-settings', JSON.stringify({ scale, target }))
    } catch { setMessage('Device storage is full or unavailable. Export a CSV backup of your academic records.') }
  }, [semesters, scale, target, loading])

  const metrics = useMemo(() => {
    let quality = 0, units = 0
    semesters.forEach(s => s.courses.forEach(c => {
      const u = safeNumber(Number(c.units), 0, 100)
      quality += gradeFor(Number(c.score), scale).points * u
      units += u
    }))
    return { quality, units, cgpa: units ? quality / units : 0 }
  }, [semesters, scale])
  const activeSemester = semesters.find(s => s.id === selected) || null
  const activeStats = useMemo(() => {
    if (!activeSemester) return { quality: 0, units: 0, gpa: 0 }
    const totals = activeSemester.courses.reduce((a,c) => {
      const units = safeNumber(Number(c.units),0,100)
      return { quality: a.quality + gradeFor(Number(c.score),scale).points*units, units: a.units+units }
    }, { quality: 0, units: 0 })
    return { ...totals, gpa: totals.units ? totals.quality/totals.units : 0 }
  }, [activeSemester,scale])
  const quickTotals=quickCourses.reduce((a,c)=>({units:a.units+c.units,quality:a.quality+gradeFor(c.score,scale).points*c.units}),{units:0,quality:0})
  const quickGpa=quickTotals.units?quickTotals.quality/quickTotals.units:0
  const targetRequired = requiredUnits > 0 ? (target * (metrics.units + requiredUnits) - metrics.quality) / requiredUnits : 0
  const projected = useMemo(() => {
    if (!activeSemester) return metrics.cgpa
    let quality = 0, units = 0
    semesters.forEach(s => s.courses.forEach(c => {
      const score = s.id === activeSemester.id ? (whatIf[c.id] ?? c.score) : c.score
      quality += gradeFor(Number(score),scale).points * Number(c.units)
      units += Number(c.units)
    }))
    return units ? quality/units : 0
  }, [semesters,activeSemester,whatIf,scale,metrics.cgpa])

  async function persistSemester(next: Semester, all = semesters) {
    setSaving(true); setMessage('')
    const updated = all.map(s => s.id === next.id ? next : s)
    setSemesters(updated)
    if (supabase) {
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) setMessage('Saved to this device. Sign in to sync this record to your private cloud account.')
      else {
        const { error } = await supabase.from('gpa_semesters').upsert({
          id: next.id, owner_id: auth.user.id, title: next.title,
          academic_year: next.academic_year, term: next.term, courses: next.courses,
        }, { onConflict: 'id' })
        if (error) setMessage('Saved locally, but cloud sync needs attention: ' + error.message)
        else setMessage('Academic record saved and synced.')
      }
    } else setMessage('Academic record saved on this device.');

    setSaving(false)
  }
  async function createSemester(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const row: Semester = { id: uid(), ...semesterForm, courses: [] }
    const next = [...semesters,row]
    setSemesters(next); setSelected(row.id); setShowSemesterForm(false)
    if (supabase) {
      setSaving(true)
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) setMessage('Semester saved on this device. Sign in to sync it to your private cloud account.')
      else {
        const { error } = await supabase.from('gpa_semesters').insert({ ...row, owner_id: auth.user.id })
        if (error) setMessage('Semester saved locally, but cloud sync needs attention: ' + error.message)
        else setMessage('Semester created and synced.')
      }
      setSaving(false)
    } else setMessage('Semester created and saved on this device.');

  }
  async function deleteSemester(id: string) {
    if (!window.confirm('Delete this semester and its course records? This cannot be undone.')) return
    setSemesters(old => old.filter(s=>s.id!==id))
    if (selected===id) setSelected(semesters.find(s=>s.id!==id)?.id || '')
    if (supabase) {
      const { error } = await supabase.from('gpa_semesters').delete().eq('id',id)
      if (error) setMessage('Could not delete the cloud record: '+error.message)
    }
  }
  async function addCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeSemester) return
    const code = courseForm.code.trim().toUpperCase()
    if (activeSemester.courses.some(c => c.code.toUpperCase() === code)) { setMessage('That course code already exists in this semester. Edit the existing course instead.'); return }
    const course: Course = { id: uid(), code, title: courseForm.title.trim(), units: safeNumber(Number(courseForm.units),1,30), score: safeNumber(Number(courseForm.score),0,100) }
    await persistSemester({ ...activeSemester, courses: [...activeSemester.courses,course] })
    setCourseForm({ code:'',title:'',units:3,score:0 })
  }
  async function updateCourse(id: string, key: keyof Course, value: string | number) {
    if (!activeSemester) return
    const courses = activeSemester.courses.map(c => c.id===id ? { ...c, [key]: key==='score' ? safeNumber(Number(value),0,100) : key==='units' ? safeNumber(Number(value),1,30) : value } : c)
    await persistSemester({ ...activeSemester,courses })
  }
  async function removeCourse(id: string) {
    if (!activeSemester || !window.confirm('Remove this course from your personal result record?')) return
    await persistSemester({ ...activeSemester,courses:activeSemester.courses.filter(c=>c.id!==id) })
  }
  async function saveSettings() {
    const thresholds = scale.map(b => Number(b.min))
    const pointsValid = scale.every(b => Number.isFinite(Number(b.points)) && Number(b.points) >= 0 && Number(b.points) <= 5)
    if (scale.length < 2 || new Set(thresholds).size !== thresholds.length || !thresholds.includes(0) || thresholds.some(n => !Number.isFinite(n) || n < 0 || n > 100) || !pointsValid) {
      setMessage('Please use unique score thresholds from 0–100, include a 0-point starting band, and keep grade points between 0 and 5.')
      return
    }
    setSaving(true); setMessage('')
    if (supabase) {
      const { data: auth } = await supabase.auth.getUser()
      if (!auth.user) setMessage('Settings saved on this device. Sign in to sync your preferences.')
      else {
        const { error } = await supabase.from('gpa_settings').upsert({ owner_id:auth.user.id, grading_scale:scale, target_cgpa:target },{onConflict:'owner_id'})
        if (error) setMessage('Settings saved locally, but cloud sync needs attention: '+error.message)
        else setMessage('Your grading scale and CGPA target have been saved and synced.')
      }
    } else setMessage('Settings saved on this device.')
    setSaving(false); setShowScale(false)
  }
  function printReport() { void printElement(document.querySelector('.gpa-main') as HTMLElement|null,'ADEVERSE Academic Transcript').catch(e=>window.alert(e.message)) }
  function exportReport() {
    const rows = [['Academic year','Semester','Course code','Course title','Credit units','Score','Grade','Grade point']]
    semesters.forEach(s => s.courses.forEach(c => rows.push([s.academic_year,s.title,c.code,c.title,String(c.units),String(c.score),gradeFor(c.score,scale).grade,String(gradeFor(c.score,scale).points)])))
    rows.push([],['OVERALL CGPA','','','','','','',format(metrics.cgpa)],['TOTAL CREDIT UNITS','','','','','','',String(metrics.units)],['TARGET CGPA','','','','','','',format(target)])
    const csv = rows.map(row=>row.map(cell=>`"${String(cell).replaceAll('"','""')}"`).join(',')).join('\r\n')
    const url = URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    const a=document.createElement('a');a.href=url;a.download='ADEVERSE-Personal-Academic-Report.csv';a.click();URL.revokeObjectURL(url)
  }
  return <div className="gpa-overlay" role="dialog" aria-modal="true" aria-labelledby="gpa-title">
    <header className="gpa-header"><button className="gpa-back" onClick={onClose}><ArrowLeft size={17}/> Back to ADEVERSE</button><div className="gpa-brand"><span><GraduationCap size={21}/></span><div><small>PERSONAL ACADEMIC RECORDS</small><h1 id="gpa-title">GPA &amp; CGPA Centre</h1></div></div><button className="gpa-close" onClick={onClose} aria-label="Close"><X size={18}/></button></header>
    <main className="gpa-main">
      <section className="gpa-intro"><div><span className="gpa-eyebrow">YOUR ACADEMIC PERFORMANCE · PRIVATE WORKSPACE</span><h2>Measure progress.<br/><em>Plan the next result.</em></h2><p>Record your own courses and results, understand your GPA and CGPA, and model the grades needed to reach your target.</p></div><div className="gpa-intro-actions"><button onClick={()=>setShowScale(v=>!v)}><Settings2 size={16}/> Grading &amp; targets</button><button className="gpa-export" onClick={exportReport}><Download size={16}/> Export report</button><button onClick={printReport}>Print transcript</button></div></section>
      {message && <div className="gpa-message">{message}</div>}
      <section className="gpa-metrics">
        <article><span><Calculator size={17}/> CUMULATIVE GPA</span><strong>{format(metrics.cgpa)}<small> / 5.00</small></strong><p>Weighted across all recorded semesters</p></article>
        <article><span><BookOpen size={17}/> CREDIT UNITS</span><strong>{metrics.units}</strong><p>Total completed course units recorded</p></article>
        <article><span><Activity size={17}/> SEMESTER GPA</span><strong>{format(activeStats.gpa)}</strong><p>{activeSemester?.title || 'Select a semester'}</p></article>
        <article><span><Target size={17}/> CGPA TARGET</span><strong>{format(target)}</strong><p>{metrics.cgpa>=target && metrics.units>0 ? 'Target reached' : 'Your personal goal'}</p></article>
      </section>
      <section className="gpa-trend"><div className="gpa-section-title"><div><span className="gpa-eyebrow">ACADEMIC PROGRESS</span><h3>Semester GPA trend</h3><p>Each bar shows the GPA calculated from the courses recorded in that semester.</p></div></div>{semesters.length ? <div className="gpa-trend-list">{semesters.map(semester=>{const units=semester.courses.reduce((n,c)=>n+Number(c.units),0);const quality=semester.courses.reduce((n,c)=>n+gradeFor(Number(c.score),scale).points*Number(c.units),0);const gpa=units?quality/units:0;return <div className="gpa-trend-row" key={semester.id}><span>{semester.title}<small>{semester.academic_year}</small></span><div><i style={{width:(gpa/5*100)+'%'}}/></div><b>{format(gpa)}</b></div>})}</div> : <div className="gpa-empty compact">Your semester trend will appear here after you record results.</div>}</section>
      {showScale && <section className="gpa-settings"><div className="gpa-section-title"><div><span className="gpa-eyebrow">CALCULATION RULES</span><h3>Grading scale &amp; CGPA target</h3><p>ABU-style 5-point defaults are provided. Confirm your faculty/session rules and adjust them if necessary.</p></div><button onClick={()=>setScale(DEFAULT_SCALE)}>Restore ABU defaults</button></div><div className="gpa-scale-grid">{scale.map((band,index)=><label key={band.grade}>Grade {band.grade}<div><input type="number" min="0" max="100" value={band.min} onChange={e=>setScale(old=>old.map((b,i)=>i===index?{...b,min:safeNumber(Number(e.target.value),0,100)}:b))}/><span>Minimum score</span><input type="number" min="0" max="5" step=".5" value={band.points} onChange={e=>setScale(old=>old.map((b,i)=>i===index?{...b,points:safeNumber(Number(e.target.value),0,5)}:b))}/><span>Grade point</span></div></label>)}</div><div className="gpa-target-row"><label>Desired CGPA<input type="number" min="0" max="5" step=".01" value={target} onChange={e=>setTarget(safeNumber(Number(e.target.value),0,5))}/></label><button className="gpa-save" onClick={()=>void saveSettings()} disabled={saving}><Save size={15}/>{saving?'Saving…':'Save settings'}</button></div></section>}
      <section className="gpa-quick-calculator"><div className="gpa-section-title"><div><span className="gpa-eyebrow"><Calculator size={13}/> INSTANT CALCULATOR</span><h3>Calculate GPA without saving a semester</h3><p>Enter course units and scores to calculate a semester GPA immediately. This quick calculator does not alter your academic archive.</p></div></div><form className="gpa-quick-form" onSubmit={e=>{e.preventDefault();setQuickCourses(old=>[...old,{id:uid(),code:quickForm.code.trim().toUpperCase()||'COURSE',units:safeNumber(Number(quickForm.units),1,30),score:safeNumber(Number(quickForm.score),0,100)}]);setQuickForm({code:'',units:3,score:0})}}><label>Course code<input value={quickForm.code} onChange={e=>setQuickForm(v=>({...v,code:e.target.value}))} placeholder="MIC 101"/></label><label>Credit units<input type="number" min="1" max="30" value={quickForm.units} onChange={e=>setQuickForm(v=>({...v,units:Number(e.target.value)}))}/></label><label>Score (%)<input type="number" min="0" max="100" value={quickForm.score} onChange={e=>setQuickForm(v=>({...v,score:Number(e.target.value)}))}/></label><button className="gpa-save"><Plus size={14}/> Add to calculation</button></form><div className="gpa-quick-result"><div><small>INSTANT GPA</small><strong>{format(quickGpa)} <em>/ 5.00</em></strong><span>{quickTotals.units} total credit units · {quickCourses.length} courses</span></div><button onClick={()=>setQuickCourses([])} disabled={!quickCourses.length}>Clear calculator</button></div>{quickCourses.length>0&&<div className="gpa-quick-list">{quickCourses.map(c=><article><b>{c.code}</b><span>{c.units} units</span><span>{c.score}%</span><strong>{gradeFor(c.score,scale).grade} · {gradeFor(c.score,scale).points.toFixed(1)} points</strong><button onClick={()=>setQuickCourses(old=>old.filter(x=>x.id!==c.id))}><Trash2 size={13}/></button></article>)}</div>}<p className="gpa-message">Calculation formula: GPA = Σ (grade point × credit units) ÷ Σ credit units. Current grading scale: {scale.map(b=>b.grade+': '+b.min+'+').join(' · ')}. Confirm your institution’s official grading rules.</p></section>
      <section className="gpa-workspace"><aside className="gpa-semesters"><div className="gpa-section-title"><div><span className="gpa-eyebrow">YOUR RESULT ARCHIVE</span><h3>Semesters</h3></div><button className="gpa-add" onClick={()=>setShowSemesterForm(v=>!v)}><Plus size={15}/></button></div>
        {showSemesterForm && <form className="gpa-semester-form" onSubmit={createSemester}><label>Semester name<input required value={semesterForm.title} onChange={e=>setSemesterForm(v=>({...v,title:e.target.value}))}/></label><label>Academic year<input required value={semesterForm.academic_year} onChange={e=>setSemesterForm(v=>({...v,academic_year:e.target.value}))}/></label><label>Term<select value={semesterForm.term} onChange={e=>setSemesterForm(v=>({...v,term:e.target.value}))}><option>First Semester</option><option>Second Semester</option><option>Summer / Special</option></select></label><button className="gpa-save"><Plus size={14}/> Create semester</button></form>}
        {loading ? <div className="gpa-empty">Loading your private records…</div> : semesters.length===0 ? <div className="gpa-empty"><GraduationCap size={24}/><strong>No semester records yet</strong><span>Create your first semester to begin recording your own courses.</span></div> : semesters.map(s=>{const units=s.courses.reduce((n,c)=>n+Number(c.units),0);const quality=s.courses.reduce((n,c)=>n+gradeFor(c.score,scale).points*Number(c.units),0);return <button key={s.id} className={selected===s.id?'gpa-semester selected':'gpa-semester'} onClick={()=>setSelected(s.id)}><span>{s.academic_year}</span><strong>{s.title}</strong><small>{s.courses.length} courses · {units} units</small><b>{format(units?quality/units:0)} GPA</b></button>})}
      </aside>
      <section className="gpa-courses"><div className="gpa-section-title"><div><span className="gpa-eyebrow">PERSONAL COURSE RECORDS</span><h3>{activeSemester?.title || 'Choose a semester'}</h3><p>{activeSemester?.academic_year || 'Create a semester to start'} {activeSemester ? '· '+activeSemester.term : ''}</p></div>{activeSemester && <button className="gpa-delete-semester" onClick={()=>void deleteSemester(activeSemester.id)}><Trash2 size={14}/> Delete semester</button>}</div>
        {activeSemester && <><div className="gpa-semester-summary"><div><small>SEMESTER GPA</small><strong>{format(activeStats.gpa)}</strong></div><div><small>QUALITY POINTS</small><strong>{format(activeStats.quality)}</strong></div><div><small>CREDIT UNITS</small><strong>{activeStats.units}</strong></div></div>
        <div className="gpa-course-list">{activeSemester.courses.map(c=>{const grade=gradeFor(c.score,scale);return <article className="gpa-course" key={c.id}><div className="gpa-course-code"><strong>{c.code}</strong><small>{c.title}</small></div><label>Units<input type="number" min="1" max="30" value={c.units} onChange={e=>void updateCourse(c.id,'units',e.target.value)}/></label><label>Score<input type="number" min="0" max="100" value={c.score} onChange={e=>void updateCourse(c.id,'score',e.target.value)}/></label><div className="gpa-grade"><b>{grade.grade}</b><small>{grade.points.toFixed(1)} points</small></div><button className="gpa-remove" onClick={()=>void removeCourse(c.id)} aria-label={'Remove '+c.code}><Trash2 size={15}/></button></article>})}{activeSemester.courses.length===0 && <div className="gpa-empty">Add the courses you personally registered for in this semester.</div>}</div>
        <form className="gpa-add-course" onSubmit={addCourse}><div><span className="gpa-eyebrow">ADD A COURSE</span><h4>Record a course</h4></div><label>Course code<input required value={courseForm.code} onChange={e=>setCourseForm(v=>({...v,code:e.target.value}))} placeholder="MIC 101"/></label><label>Course title<input required value={courseForm.title} onChange={e=>setCourseForm(v=>({...v,title:e.target.value}))} placeholder="Introduction to Microbiology"/></label><label>Units<input type="number" min="1" max="30" required value={courseForm.units} onChange={e=>setCourseForm(v=>({...v,units:Number(e.target.value)}))}/></label><label>Score<input type="number" min="0" max="100" required value={courseForm.score} onChange={e=>setCourseForm(v=>({...v,score:Number(e.target.value)}))}/></label><button className="gpa-save" disabled={saving}><Plus size={15}/> Add course</button></form></>}
      </section></section>
      <section className="gpa-planning"><article className="gpa-plan-card"><span className="gpa-eyebrow"><Target size={13}/> TARGET PLANNER</span><h3>What GPA do you need next?</h3><p>Estimate the average GPA required across your next credit units to reach your chosen CGPA target.</p><div className="gpa-plan-inputs"><label>Next credit units<input type="number" min="1" max="60" value={requiredUnits} onChange={e=>setRequiredUnits(safeNumber(Number(e.target.value),1,60))}/></label><div><small>REQUIRED GPA</small><strong className={targetRequired>5?'over-limit':''}>{format(targetRequired)}</strong><span>{targetRequired>5?'Above the 5.00 scale — target not reachable in that unit count':targetRequired<0?'Target already secured mathematically':'Out of 5.00'}</span></div></div></article>
      <article className="gpa-plan-card"><span className="gpa-eyebrow"><TrendingUp size={13}/> WHAT-IF SIMULATOR</span><h3>Try a different result</h3><p>Change a course score temporarily and see how the overall CGPA could move. Your saved marks are not changed.</p>{activeSemester?.courses.length ? <div className="gpa-whatif-list">{activeSemester.courses.map(c=><label key={c.id}><span>{c.code}</span><input type="range" min="0" max="100" value={whatIf[c.id]??c.score} onChange={e=>setWhatIf(v=>({...v,[c.id]:Number(e.target.value)}))}/><b>{whatIf[c.id]??c.score}</b></label>)}<div className="gpa-projection"><span>Projected CGPA</span><strong>{format(projected)}</strong><button onClick={()=>setWhatIf({})}>Reset</button></div></div> : <div className="gpa-empty compact">Select a semester with courses to run a what-if simulation.</div>}</article></section>
      <div className="gpa-footer-note"><ShieldCheckIcon/> Personal records only · No student roster or other-person result tracking · {saving?'Saving…':supabase?'Device backup active · cloud status shown above':'Saved on this device'} </div>
    </main>
  </div>
}
function ShieldCheckIcon(){return <span className="gpa-shield">◆</span>}
