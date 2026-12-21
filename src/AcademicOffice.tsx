import { useEffect, useMemo, useState } from 'react'
import type { ChangeEvent } from 'react'
import { ArrowLeft, Download, FileImage, FileText, GraduationCap, Plus, Printer, Save, Trash2, Upload, X } from 'lucide-react'
import './academic-office.css'
import { supabase } from './lib/supabase'
import TutorAllocation from './TutorAllocation'

type Letter = { date: string; recipient: string; address: string; subject: string; salutation: string; body: string; closing: string; signer: string; designation: string }
type TutorialRow = { day: string; time: string; course: string; topic: string; tutor: string; venue: string }
const defaultLetter: Letter = {
  date: new Date().toISOString().slice(0,10), recipient: 'All Members, Academic Team', address: 'U25 Microbiology, Ahmadu Bello University, Zaria', subject: 'NOTICE TO MEMBERS OF THE ACADEMIC TEAM',
  salutation: 'Dear Team Members,', body: 'I write to warmly welcome every member of our Academic Team and to reaffirm our shared commitment to academic excellence, discipline, collaboration and mutual support.\n\nAs we prepare for the activities ahead, members are encouraged to remain actively engaged, share useful academic resources and participate in our planned tutorials and study sessions. Further details and updates will be communicated through our group platform.\n\nLet us work together, support one another and make our academic journey productive and successful. Thank you for your cooperation.', closing: 'Yours in academic service,', signer: 'Adeshina AbdulRahman Shuaib', designation: 'Director, Academic Team · U25 Microbiology'
}
const initialRows: TutorialRow[] = [
  { day:'Monday', time:'4:00 PM – 5:30 PM', course:'MTH 101', topic:'Introduction to Mathematics', tutor:'To be assigned', venue:'To be announced' },
  { day:'Tuesday', time:'4:00 PM – 5:30 PM', course:'CHM 101', topic:'General Chemistry', tutor:'To be assigned', venue:'To be announced' },
  { day:'Wednesday', time:'4:00 PM – 5:30 PM', course:'BIO 101', topic:'General Biology', tutor:'To be assigned', venue:'To be announced' },
  { day:'Thursday', time:'4:00 PM – 5:30 PM', course:'PHY 101', topic:'General Physics', tutor:'To be assigned', venue:'To be announced' },
  { day:'Friday', time:'4:00 PM – 5:00 PM', course:'MICROBIOLOGY', topic:'Group revision and questions', tutor:'Academic Team', venue:'To be announced' },
]
const readFile = (file: File, setter: (value:string)=>void) => { const reader = new FileReader(); reader.onload = () => setter(String(reader.result)); reader.readAsDataURL(file) }

function DocumentStudio({ onClose }: { onClose: () => void }) {
  const [tab,setTab] = useState<'letter'|'timetable'>('letter')
  const [letter,setLetter] = useState<Letter>(()=>{ try { return {...defaultLetter,...JSON.parse(localStorage.getItem('adeverse-academic-letter')||'{}')} } catch { return defaultLetter } })
  const [rows,setRows] = useState<TutorialRow[]>(()=>{ try { return JSON.parse(localStorage.getItem('adeverse-tutorial-rows')||'null') || initialRows } catch { return initialRows } })
  const [week,setWeek] = useState('WEEKLY TUTORIAL TIMETABLE')
  const [term,setTerm] = useState('2026/2027 Academic Session')
  const [u25Logo,setU25Logo] = useState(()=>localStorage.getItem('adeverse-u25-logo')||'')
  const [abuLogo,setAbuLogo] = useState(()=>localStorage.getItem('adeverse-abu-logo')||'')
  const [message,setMessage] = useState('')
  useEffect(()=>{localStorage.setItem('adeverse-academic-letter',JSON.stringify(letter))},[letter])
  useEffect(()=>{localStorage.setItem('adeverse-tutorial-rows',JSON.stringify(rows))},[rows])
  const updateLetter = (key:keyof Letter,value:string)=>setLetter(old=>({...old,[key]:value}))
  const uploadLogo = (which:'u25'|'abu') => (e:ChangeEvent<HTMLInputElement>) => { const f=e.target.files?.[0]; if(!f)return; if(!f.type.startsWith('image/')){setMessage('Please choose an image file.');return} readFile(f,which==='u25'?setU25Logo:setAbuLogo) }
  useEffect(()=>{ if(u25Logo)localStorage.setItem('adeverse-u25-logo',u25Logo);else localStorage.removeItem('adeverse-u25-logo') },[u25Logo])
  useEffect(()=>{ if(abuLogo)localStorage.setItem('adeverse-abu-logo',abuLogo);else localStorage.removeItem('adeverse-abu-logo') },[abuLogo])
  const print = () => { document.body.classList.add('academic-printing'); window.print(); window.setTimeout(()=>document.body.classList.remove('academic-printing'),800) }
  const exportImage = async () => {
    const node=document.getElementById('academic-export-sheet'); if(!node)return
    const width=1200, height=tab==='letter'?1600:Math.max(1400,650+rows.length*105), canvas=document.createElement('canvas'); canvas.width=width;canvas.height=height
    const ctx=canvas.getContext('2d'); if(!ctx)return
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,width,height)
    const loadLogo=(src:string)=>new Promise<HTMLImageElement|undefined>(resolve=>{if(!src){resolve(undefined);return}const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>resolve(undefined);img.src=src})
    const [u25Image,abuImage]=await Promise.all([loadLogo(u25Logo),loadLogo(abuLogo)])
    if(u25Image){ctx.drawImage(u25Image,70,55,100,100);ctx.drawImage(u25Image,70,height-125,65,65)}
    if(abuImage){ctx.drawImage(abuImage,1030,55,100,100);ctx.drawImage(abuImage,1065,height-125,65,65)}
    ctx.fillStyle='#123b32';ctx.textAlign='center';ctx.font='bold 34px Georgia';ctx.fillText('U25 MICROBIOLOGY',600,83)
    ctx.font='bold 23px Georgia';ctx.fillText('ACADEMIC TEAM',600,120)
    ctx.fillStyle='#263746';ctx.font='20px Georgia';ctx.fillText('AHMADU BELLO UNIVERSITY, ZARIA',600,155)
    ctx.strokeStyle='#123b32';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(65,185);ctx.lineTo(1135,185);ctx.stroke()
    ctx.textAlign='left';ctx.fillStyle='#17212b'
    if(tab==='letter'){
      let y=245;const lines=(text:string,max=88)=>{const words=text.split(/\s+/);let line='';for(const w of words){if((line+' '+w).trim().length>max){ctx.fillText(line,100,y);y+=36;line=w}else line+=(line?' ':'')+w}if(line){ctx.fillText(line,100,y);y+=36}}
      ctx.font='21px Georgia';ctx.textAlign='right';ctx.fillText(new Date(letter.date+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),1100,y);ctx.textAlign='left';y+=65
      lines('To: '+letter.recipient);lines(letter.address);y+=35;ctx.font='bold 24px Georgia';lines(letter.subject,75);y+=30;ctx.font='21px Georgia';lines(letter.salutation);y+=24;lines(letter.body,88);y+=45;lines(letter.closing);y+=70;ctx.font='bold 22px Georgia';lines(letter.signer);ctx.font='20px Georgia';lines(letter.designation)
    }else{
      ctx.textAlign='center';ctx.font='bold 28px Georgia';ctx.fillText(week,600,250);ctx.font='20px Georgia';ctx.fillText(term,600,292)
      const cols=[70,245,440,700,930,1090], headers=['DAY','TIME','COURSE','TOPIC','TUTOR','VENUE'];let y=350
      ctx.fillStyle='#eaf2ef';ctx.fillRect(65,y-35,1070,48);ctx.fillStyle='#123b32';ctx.font='bold 17px Arial';headers.forEach((h,i)=>ctx.fillText(h,cols[i],y))
      ctx.fillStyle='#17212b';ctx.font='16px Arial';rows.forEach((r,idx)=>{y+=100;if(idx%2===0){ctx.fillStyle='#f7faf9';ctx.fillRect(65,y-35,1070,90)}ctx.fillStyle='#17212b';[r.day,r.time,r.course,r.topic,r.tutor,r.venue].forEach((v,i)=>{const words=v.split(' ');let line='';words.forEach(w=>{if((line+' '+w).trim().length>18){ctx.fillText(line,cols[i],y);y+=22;line=w}else line+=(line?' ':'')+w});if(line)ctx.fillText(line,cols[i],y)});y+=35})
    }
    ctx.strokeStyle='#123b32';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(65,height-135);ctx.lineTo(1135,height-135);ctx.stroke()
    ctx.fillStyle='#123b32';ctx.textAlign='center';ctx.font='bold 20px Georgia';ctx.fillText('U25 MICROBIOLOGY  •  ACADEMIC TEAM',600,height-92);ctx.font='17px Georgia';ctx.fillText('AHMADU BELLO UNIVERSITY, ZARIA',600,height-58)
    const a=document.createElement('a');a.download=tab==='letter'?'U25-Academic-Team-Letter.png':'U25-Tutorial-Timetable.png';a.href=canvas.toDataURL('image/png');a.click()
  }
  const addRow=()=>setRows(old=>[...old,{day:'New day',time:'Time',course:'Course',topic:'Topic',tutor:'Tutor',venue:'Venue'}])
  const setRow=(index:number,key:keyof TutorialRow,value:string)=>setRows(old=>old.map((r,i)=>i===index?{...r,[key]:value}:r))
  const fields: {key:keyof Letter;label:string;multi?:boolean}[]=[{key:'date',label:'Date'},{key:'recipient',label:'Recipient'},{key:'address',label:'Recipient address'},{key:'subject',label:'Subject'},{key:'salutation',label:'Salutation'},{key:'body',label:'Letter body',multi:true},{key:'closing',label:'Closing'},{key:'signer',label:'Signatory name'},{key:'designation',label:'Designation'}]
  const previewDate=useMemo(()=>new Date(letter.date+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),[letter.date])
  return <div className="academic-overlay" role="dialog" aria-modal="true" aria-label="Academic Director Office">
    <div className="academic-workspace">
      <header className="academic-top"><button onClick={onClose} className="academic-back"><ArrowLeft size={17}/> Back to Academic Office</button><div className="academic-brand"><GraduationCap size={22}/><div><strong>ACADEMIC DIRECTOR'S OFFICE</strong><small>U25 MICROBIOLOGY · AHMADU BELLO UNIVERSITY, ZARIA</small></div></div><button className="academic-close" onClick={onClose}><X size={18}/></button></header>
      <div className="academic-intro"><span>ACADEMIC DOCUMENT STUDIO</span><h1>Write. Organise. <em>Lead.</em></h1><p>Create a formal group letter or a clear tutorial timetable, then export it as a PDF or PNG image.</p></div>
      <div className="academic-tabs"><button className={tab==='letter'?'selected':''} onClick={()=>setTab('letter')}><FileText size={16}/> Group letter</button><button className={tab==='timetable'?'selected':''} onClick={()=>setTab('timetable')}><GraduationCap size={16}/> Tutorial timetable</button></div>
      <div className="academic-layout">
        <section className="academic-editor">
          <div className="academic-card-heading"><div><span>EDIT YOUR TEMPLATE</span><h2>{tab==='letter'?'Letter generator':'Tutorial timetable generator'}</h2></div><Save size={18}/></div>
          <div className="logo-upload-grid">
            <label className="logo-upload">{u25Logo?<img src={u25Logo}/>:<span className="logo-placeholder">U25</span>}<span><b>Microbiology sign</b><small>Upload official logo / sign</small></span><Upload size={15}/><input type="file" accept="image/*" onChange={uploadLogo('u25')}/></label>
            <label className="logo-upload">{abuLogo?<img src={abuLogo}/>:<span className="logo-placeholder abu">ABU</span>}<span><b>ABU sign</b><small>Upload official university mark</small></span><Upload size={15}/><input type="file" accept="image/*" onChange={uploadLogo('abu')}/></label>
          </div>
          {tab==='letter'?<div className="academic-fields">{fields.map(f=><label key={f.key}>{f.label}{f.multi?<textarea rows={9} value={letter[f.key]} onChange={e=>updateLetter(f.key,e.target.value)}/>:<input type={f.key==='date'?'date':'text'} value={letter[f.key]} onChange={e=>updateLetter(f.key,e.target.value)}/>}</label>)}</div>:<>
            <label className="academic-field-wide">Timetable heading<input value={week} onChange={e=>setWeek(e.target.value)}/></label><label className="academic-field-wide">Academic session<input value={term} onChange={e=>setTerm(e.target.value)}/></label>
            <div className="timetable-edit-list">{rows.map((r,i)=><article className="timetable-edit-row" key={i}><div className="timetable-row-title"><strong>Session {i+1}</strong><button onClick={()=>setRows(old=>old.filter((_,idx)=>idx!==i))} aria-label="Remove session"><Trash2 size={15}/></button></div><div className="timetable-fields">{(Object.keys(r) as (keyof TutorialRow)[]).map(k=><label key={k}>{k}<input value={r[k]} onChange={e=>setRow(i,k,e.target.value)}/></label>)}</div></article>)}</div><button className="academic-add-row" onClick={addRow}><Plus size={15}/> Add tutorial session</button>
          </>}
          <div className="academic-actions"><button onClick={print}><Printer size={16}/> Download PDF</button><button onClick={exportImage}><FileImage size={16}/> Download PNG</button></div>
          {message&&<p className="academic-message">{message}</p>}
        </section>
        <section className="academic-preview-wrap"><div className="preview-label">LIVE DOCUMENT PREVIEW</div><article id="academic-export-sheet" className="academic-paper">
          <div className="paper-header"><div className="paper-logo">{u25Logo?<img src={u25Logo}/>:<b>U25<br/>MICROBIOLOGY</b>}</div><div className="paper-heading"><strong>U25 MICROBIOLOGY</strong><b>ACADEMIC TEAM</b><span>AHMADU BELLO UNIVERSITY, ZARIA</span></div><div className="paper-logo">{abuLogo?<img src={abuLogo}/>:<b>ABU<br/>ZARIA</b>}</div></div>
          <div className="paper-rule"/>
          {tab==='letter'?<div className="paper-letter"><div className="paper-date"><span>{previewDate}</span></div><p>To: {letter.recipient}<br/>{letter.address}</p><h2>{letter.subject}</h2><p>{letter.salutation}</p><div className="paper-body">{letter.body.split('\n').map((p,i)=><p key={i}>{p}</p>)}</div><p>{letter.closing}</p><div className="paper-signature"><strong>{letter.signer}</strong><span>{letter.designation}</span></div></div>:<div className="paper-timetable"><h2>{week}</h2><p>{term}</p><table><thead><tr>{['Day','Time','Course','Topic','Tutor','Venue'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{[r.day,r.time,r.course,r.topic,r.tutor,r.venue].map((x,j)=><td key={j}>{x}</td>)}</tr>)}</tbody></table></div>}
          <div className="paper-footer"><div className="paper-footer-logos"><div>{u25Logo?<img src={u25Logo}/>:<b>U25</b>}</div><strong>U25 MICROBIOLOGY · ACADEMIC TEAM<br/><span>AHMADU BELLO UNIVERSITY, ZARIA</span></strong><div>{abuLogo?<img src={abuLogo}/>:<b>ABU</b>}</div></div></div>
        </article><p className="academic-preview-note">The U25 and ABU logo spaces stay in both the document header and footer. Upload the official image files above to replace the text marks.</p></section>
      </div>
    </div>
  </div>
}


type AcademicSection = 'overview'|'calendar'|'courses'|'assignments'|'team'|'resources'|'journal'|'attendance'|'assessments'|'reports'|'presentations'|'documents'|'tutors'
type AcademicCourse = { code:string; title:string; units:string; lecturer:string; note:string }
type AcademicTask = { title:string; course:string; due:string; status:'Not started'|'In progress'|'Completed'; priority:'Normal'|'High' }
type TeamMember = { name:string; role:string; responsibility:string; contact:string }
type JournalEntry = { date:string; title:string; content:string }
type AcademicEvent = { date:string; time:string; title:string; type:string; venue:string }
const readStore = <T,>(key:string,fallback:T):T => { try { const raw=localStorage.getItem(key); return raw?JSON.parse(raw) as T:fallback } catch { return fallback } }
const defaultCourses:AcademicCourse[]=[
 {code:'BIO 101',title:'General Biology',units:'3',lecturer:'',note:''},
 {code:'CHM 101',title:'General Chemistry',units:'3',lecturer:'',note:''},
 {code:'PHY 101',title:'General Physics',units:'3',lecturer:'',note:''},
 {code:'MTH 101',title:'Elementary Mathematics',units:'3',lecturer:'',note:''},
 {code:'GST 111',title:'Use of English',units:'2',lecturer:'',note:''},
 {code:'MIC 101',title:'Introduction to Microbiology',units:'2',lecturer:'',note:''},
]
const defaultTeam:TeamMember[]=[
 {name:'Abdul Rahman Shuaib',role:'Director, Academic Team',responsibility:'Academic coordination, planning, tutorials and reporting',contact:''},
 {name:'Praise',role:'Assistant to the Director',responsibility:'Support coordination, follow-ups and academic communication',contact:''}
]
function AcademicWorkspace({onClose}:{onClose:()=>void}){
 const [section,setSection]=useState<AcademicSection>('overview')
 const [courses,setCourses]=useState<AcademicCourse[]>(()=>readStore('adeverse-academic-courses',defaultCourses))
 const [tasks,setTasks]=useState<AcademicTask[]>(()=>readStore('adeverse-academic-tasks',[]))
 const [team,setTeam]=useState<TeamMember[]>(()=>readStore('adeverse-academic-team',defaultTeam))
 const [journal,setJournal]=useState<JournalEntry[]>(()=>readStore('adeverse-academic-journal',[]))
 const [events,setEvents]=useState<AcademicEvent[]>(()=>readStore('adeverse-academic-events',[]))
 const [resourceTitle,setResourceTitle]=useState('')
 const [resourceType,setResourceType]=useState('Lecture note')
 const [resourceFile,setResourceFile]=useState<File|null>(null)
 const [resources,setResources]=useState<{title:string;type:string;date:string;storagePath?:string;fileName?:string;mimeType?:string;size?:number}[]>(()=>readStore('adeverse-academic-resources',[]))
 const [notice,setNotice]=useState('')
 const [editingRecord,setEditingRecord]=useState<{type:string;index:number}|null>(null)
 const [draft,setDraft]=useState({title:'',course:'',due:'',priority:'Normal' as 'Normal'|'High'})
 const [eventDraft,setEventDraft]=useState({date:'',time:'',title:'',type:'Tutorial',venue:''})
 const [journalDraft,setJournalDraft]=useState({title:'',content:''})
 const [courseDraft,setCourseDraft]=useState({code:'',title:'',units:'3',lecturer:'',note:''})
 const [memberDraft,setMemberDraft]=useState({name:'',role:'Academic Team Member',responsibility:'',contact:''})
 const [search,setSearch]=useState('')
 const [reports,setReports]=useState<{title:string;period:string;summary:string;actions:string;date:string}[]>(()=>readStore('adeverse-academic-reports',[]))
 const [reportDraft,setReportDraft]=useState({title:'Weekly Academic Team Report',period:'',summary:'',actions:''})
 const [slides,setSlides]=useState<{title:string;audience:string;topic:string;outline:string;date:string}[]>(()=>readStore('adeverse-academic-presentations',[]))
 const [slideDraft,setSlideDraft]=useState({title:'',audience:'U25 Microbiology students',topic:'',outline:''})
 const [attendance,setAttendance]=useState<{date:string;session:string;member:string;status:'Present'|'Absent'|'Excused'}[]>(()=>readStore('adeverse-academic-attendance',[]))
 const [attendanceDraft,setAttendanceDraft]=useState({date:new Date().toISOString().slice(0,10),session:'Tutorial',member:'',status:'Present' as 'Present'|'Absent'|'Excused'})
 const [assessments,setAssessments]=useState<{title:string;course:string;date:string;kind:string;details:string}[]>(()=>readStore('adeverse-academic-assessments',[]))
 const [assessmentDraft,setAssessmentDraft]=useState({title:'',course:'',date:'',kind:'Quiz',details:''})
 const [cloudReady,setCloudReady]=useState(false)
 const [cloudStatus,setCloudStatus]=useState<'loading'|'saved'|'error'|'offline'>('loading')
 const [cloudError,setCloudError]=useState('')
 const academicData = {
  courses,
  tasks,
  team,
  journal,
  events,
  resources,
  reports,
  presentations:slides,
  attendance,
  assessments
 }
 useEffect(()=>{
  let active=true
  const loadCloud=async()=>{
   const client=supabase
   if(!client){if(active){setCloudStatus('offline');setCloudReady(true)}return}
   const {data:userData,error:userError}=await client.auth.getUser()
   if(userError||!userData.user){if(active){setCloudError(userError?.message||'Sign in is required to load your academic records.');setCloudStatus('error')}return}
   const {data,error}=await client.from('academic_office_records').select('record_type,record_data')
   if(error){if(active){setCloudError(error.message);setCloudStatus('error')}return}
   if(!active)return
   const cloudRows=new Map((data||[]).map((row:{record_type:string;record_data:unknown})=>[row.record_type,row.record_data]))
   const hydrate=<T,>(type:string,key:string,fallback:T,setter:(value:T)=>void)=>{
    const cloudValue=cloudRows.get(type)
    if(cloudValue!==undefined&&cloudValue!==null){setter(cloudValue as T);return}
    const localValue=readStore<T|null>(key,null)
    setter(localValue??fallback)
   }
   hydrate('courses','adeverse-academic-courses',defaultCourses,setCourses)
   hydrate('tasks','adeverse-academic-tasks',[] as AcademicTask[],setTasks)
   hydrate('team','adeverse-academic-team',defaultTeam,setTeam)
   hydrate('journal','adeverse-academic-journal',[] as JournalEntry[],setJournal)
   hydrate('events','adeverse-academic-events',[] as AcademicEvent[],setEvents)
   hydrate('resources','adeverse-academic-resources',[] as {title:string;type:string;date:string;storagePath?:string;fileName?:string;mimeType?:string;size?:number}[],setResources)
   hydrate('reports','adeverse-academic-reports',[] as {title:string;period:string;summary:string;actions:string;date:string}[],setReports)
   hydrate('presentations','adeverse-academic-presentations',[] as {title:string;audience:string;topic:string;outline:string;date:string}[],setSlides)
   hydrate('attendance','adeverse-academic-attendance',[] as {date:string;session:string;member:string;status:'Present'|'Absent'|'Excused'}[],setAttendance)
   hydrate('assessments','adeverse-academic-assessments',[] as {title:string;course:string;date:string;kind:string;details:string}[],setAssessments)
   setCloudStatus('saved')
   setCloudReady(true)
  }
  void loadCloud()
  return()=>{active=false}
 },[])
 useEffect(()=>{
  if(!cloudReady)return
   const backup=[
   ['adeverse-academic-courses',courses],['adeverse-academic-tasks',tasks],['adeverse-academic-team',team],
   ['adeverse-academic-journal',journal],['adeverse-academic-events',events],['adeverse-academic-resources',resources],
   ['adeverse-academic-reports',reports],['adeverse-academic-presentations',slides],['adeverse-academic-attendance',attendance],
   ['adeverse-academic-assessments',assessments]
  ] as const
  backup.forEach(([key,value])=>localStorage.setItem(key,JSON.stringify(value)))
 },[cloudReady,courses,tasks,team,journal,events,resources,reports,slides,attendance,assessments])
 useEffect(()=>{
  const client=supabase
   if(!cloudReady||!client)return
  const timer=window.setTimeout(async()=>{
   setCloudStatus('loading')
   const {data:userData,error:userError}=await client.auth.getUser()
   if(userError||!userData.user){setCloudError(userError?.message||'Sign in is required to save.');setCloudStatus('error');return}
   const rows=Object.entries(academicData).map(([record_type,record_data])=>({owner_id:userData.user.id,record_type,record_data,updated_at:new Date().toISOString()}))
   const {error}=await client.from('academic_office_records').upsert(rows,{onConflict:'owner_id,record_type'})
   if(error){setCloudError(error.message);setCloudStatus('error')}else{setCloudError('');setCloudStatus('saved')}
  },700)
  return()=>window.clearTimeout(timer)
 },[cloudReady,courses,tasks,team,journal,events,resources,reports,slides,attendance,assessments])
 const nav:[AcademicSection,string,string][]=[['overview','Overview','Your academic command centre'],['calendar','Calendar & tutorials','Plan sessions and deadlines'],['courses','Courses','Manage course information'],['assignments','Tasks & assignments','Track academic work'],['team','Academic team','People and responsibilities'],['resources','Resource hub','Organise learning materials'],['journal','Academic journal','Record reflections and progress'],['attendance','Attendance register','Record tutorial participation'],['assessments','Quizzes & assessments','Plan academic challenges'],['reports','Performance & reports','Review engagement and outcomes'],['presentations','Presentation studio','Prepare tutorials and briefings'],['documents','Letters & templates','Official documents and timetables'],['tutors','Tutor allocation & scheduling','Allocate tutors and organise fixed or urgent tutorials']]
 const today=new Date().toISOString().slice(0,10)
 const pending=tasks.filter(t=>t.status!=='Completed').length
 const upcoming=[...events].filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5)
 const addTask=()=>{if(!draft.title.trim()){setNotice('Enter a task title first.');return}if(editingRecord?.type==='task'){setTasks(old=>old.map((x,i)=>i===editingRecord.index?{...x,...draft}:x));setEditingRecord(null);setNotice('Task updated.')}else{setTasks(old=>[{...draft,due:draft.due||today,status:'Not started'},...old]);setNotice('Task added to your academic tracker.')}setDraft({title:'',course:'',due:'',priority:'Normal'})}
 const addEvent=()=>{if(!eventDraft.title.trim()||!eventDraft.date){setNotice('Add an event title and date.');return}if(editingRecord?.type==='event'){setEvents(old=>old.map((x,i)=>i===editingRecord.index?eventDraft:x).sort((a,b)=>a.date.localeCompare(b.date)));setEditingRecord(null);setNotice('Calendar activity updated.')}else{setEvents(old=>[...old,eventDraft].sort((a,b)=>a.date.localeCompare(b.date)));setNotice('Academic calendar event saved.')}setEventDraft({date:'',time:'',title:'',type:'Tutorial',venue:''})}
 const addCourse=()=>{if(!courseDraft.code.trim()||!courseDraft.title.trim()){setNotice('Enter a course code and title.');return}if(editingRecord?.type==='course'){setCourses(old=>old.map((x,i)=>i===editingRecord.index?courseDraft:x));setEditingRecord(null);setNotice('Course updated.')}else{setCourses(old=>[...old,courseDraft]);setNotice('Course added.')}setCourseDraft({code:'',title:'',units:'3',lecturer:'',note:''})}
 const addMember=()=>{if(!memberDraft.name.trim()){setNotice('Enter the team member name.');return}if(editingRecord?.type==='member'){setTeam(old=>old.map((x,i)=>i===editingRecord.index?memberDraft:x));setEditingRecord(null);setNotice('Team member updated.')}else{setTeam(old=>[...old,memberDraft]);setNotice('Team member added.')}setMemberDraft({name:'',role:'Academic Team Member',responsibility:'',contact:''})}
 const addJournal=()=>{if(!journalDraft.title.trim()||!journalDraft.content.trim()){setNotice('Add a journal title and reflection.');return}if(editingRecord?.type==='journal'){setJournal(old=>old.map((x,i)=>i===editingRecord.index?{...x,...journalDraft}:x));setEditingRecord(null);setNotice('Journal entry updated.')}else{setJournal(old=>[{...journalDraft,date:today},...old]);setNotice('Academic journal entry saved.')}setJournalDraft({title:'',content:''})}
 const addResource=async()=>{if(!resourceTitle.trim()){setNotice('Enter a resource title.');return}let attachment:any;if(resourceFile){const client=supabase;if(!client){setNotice('Supabase is not configured.');return}if(resourceFile.size>100*1024*1024){setNotice('Files must be 100 MB or smaller.');return}const {data:userData,error:userError}=await client.auth.getUser();if(userError||!userData.user){setNotice('Sign in before uploading.');return}const safeName=resourceFile.name.replace(/[^a-zA-Z0-9._-]/g,'_');const storagePath=userData.user.id+'/resources/'+crypto.randomUUID()+'-'+safeName;const {error}=await client.storage.from('academic-office-files').upload(storagePath,resourceFile,{contentType:resourceFile.type||'application/octet-stream',upsert:false});if(error){setNotice('Upload failed: '+error.message+' — run migration 011.');return}attachment={storagePath,fileName:resourceFile.name,mimeType:resourceFile.type,size:resourceFile.size}}setResources(old=>[{title:resourceTitle,type:resourceType,date:today,...attachment},...old]);setResourceTitle('');setResourceFile(null);const input=document.getElementById('academic-resource-file') as HTMLInputElement|null;if(input)input.value='';setNotice(attachment?'Resource and private file uploaded.':'Resource record saved.')}
 const addReport=()=>{if(!reportDraft.title.trim()||!reportDraft.summary.trim()){setNotice('Add a report title and summary.');return}if(editingRecord?.type==='report'){setReports(old=>old.map((x,i)=>i===editingRecord.index?{...x,...reportDraft}:x));setEditingRecord(null);setNotice('Academic report updated.')}else{setReports(old=>[{...reportDraft,date:today},...old]);setNotice('Academic report saved.')}setReportDraft({title:'Weekly Academic Team Report',period:'',summary:'',actions:''})}
 const addPresentation=()=>{if(!slideDraft.title.trim()||!slideDraft.topic.trim()){setNotice('Add a presentation title and topic.');return}if(editingRecord?.type==='presentation'){setSlides(old=>old.map((x,i)=>i===editingRecord.index?{...x,...slideDraft}:x));setEditingRecord(null);setNotice('Presentation outline updated.')}else{setSlides(old=>[{...slideDraft,date:today},...old]);setNotice('Presentation outline saved.')}setSlideDraft({title:'',audience:'U25 Microbiology students',topic:'',outline:''})}
 const addAttendance=()=>{if(!attendanceDraft.member.trim()){setNotice('Enter the member name.');return}if(editingRecord?.type==='attendance'){setAttendance(old=>old.map((x,i)=>i===editingRecord.index?attendanceDraft:x));setEditingRecord(null);setNotice('Attendance record updated.')}else{setAttendance(old=>[{...attendanceDraft},...old]);setNotice('Attendance record saved.')}setAttendanceDraft({...attendanceDraft,member:''})}
 const addAssessment=()=>{if(!assessmentDraft.title.trim()||!assessmentDraft.date){setNotice('Enter an assessment title and date.');return}if(editingRecord?.type==='assessment'){setAssessments(old=>old.map((x,i)=>i===editingRecord.index?assessmentDraft:x));setEditingRecord(null);setNotice('Assessment plan updated.')}else{setAssessments(old=>[{...assessmentDraft},...old]);setNotice('Assessment added to the academic plan.')}setAssessmentDraft({title:'',course:'',date:'',kind:'Quiz',details:''})}
 const exportList=(filename:string,rows:unknown[])=>{const blob=new Blob([JSON.stringify(rows,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url)}
 const heading=nav.find(n=>n[0]===section)
 if(section==='documents') return <DocumentStudio onClose={()=>setSection('overview')}/>
  if(section==='tutors') return <TutorAllocation onBack={()=>setSection('overview')}/>
 return <div className="academic-overlay" role="dialog" aria-modal="true" aria-label="Academic Director Office">
  <div className="academic-workspace academic-command">
   <header className="academic-top"><button onClick={onClose} className="academic-back"><ArrowLeft size={17}/> Back to ADEVERSE</button><div className="academic-brand"><GraduationCap size={22}/><div><strong>ACADEMIC DIRECTOR'S OFFICE</strong><small>U25 MICROBIOLOGY · AHMADU BELLO UNIVERSITY, ZARIA</small></div></div><button className="academic-close" onClick={onClose}><X size={18}/></button></header>
   <div className="academic-intro"><span>U25 MICROBIOLOGY · ACADEMIC LEADERSHIP</span><h1>Learn. Collaborate. <em>Innovate. Excel.</em></h1><p>Plan the work, support the team, and build a culture of academic excellence.</p></div>
   <div className="academic-command-layout">
    <aside className="academic-side-nav">{nav.map(([id,label,desc])=><button key={id} className={String(section)===id?'active':''} onClick={()=>setSection(id)}><span>{label}</span><small>{desc}</small></button>)}</aside>
    <main className="academic-main">
     <div className="academic-cloud-status" role="status">{cloudStatus==='loading'?'Syncing academic records…':cloudStatus==='saved'?'Cloud records synchronised':cloudStatus==='offline'?'Cloud sync unavailable — local backup only':'Cloud sync needs attention'}{cloudError&&<small>{cloudError}</small>}</div>
     <div className="academic-section-heading"><div><span>ACADEMIC DIRECTOR'S WORKSPACE</span><h2>{heading?.[1]}</h2><p>{heading?.[2]}</p></div>{section!=='overview'&&String(section)!=='documents'&&<button className="academic-export-btn" onClick={()=>exportList('U25-'+section+'.json',section==='courses'?courses:section==='assignments'?tasks:section==='team'?team:section==='journal'?journal:section==='calendar'?events:section==='reports'?reports:section==='presentations'?slides:section==='attendance'?attendance:section==='assessments'?assessments:resources)}><Download size={15}/> Export records</button>}</div>
     {section==='overview'&&<div className="academic-overview">
      <div className="academic-welcome-card"><div><span>DIRECTOR'S DESK</span><h3>Good work begins with a clear plan.</h3><p>Coordinate structured tutorials, academic resources, team engagement, assessments and scientific development for U25 Microbiology.</p></div><GraduationCap size={42}/></div>
      <div className="academic-kpi-grid"><article><span>COURSES TRACKED</span><strong>{courses.length}</strong><small>In your course register</small></article><article><span>OPEN TASKS</span><strong>{pending}</strong><small>Assignments and follow-ups</small></article><article><span>TEAM MEMBERS</span><strong>{team.length}</strong><small>People in the directory</small></article><article><span>PLANNED ACTIVITIES</span><strong>{events.length}</strong><small>Calendar records</small></article></div>
      <div className="academic-two-col"><section className="academic-panel"><div className="academic-panel-head"><h3>Director's priorities</h3><span>CORE WORKSTREAMS</span></div>{[['01','Needs assessment & orientation','Understand members’ courses, strengths and learning gaps.'],['02','Structured tutorials','Build a dependable timetable and collaborative sessions.'],['03','Academic resource hub','Organise verified notes, past questions and useful links.'],['04','Weekly engagement','Run revision, quizzes, competitions and check-ins.'],['05','Scientific development','Encourage research skills and practical microbiology learning.'],['06','Performance review','Monitor participation, learning progress and improvements.']].map(x=><div className="academic-priority" key={x[0]}><b>{x[0]}</b><div><strong>{x[1]}</strong><p>{x[2]}</p></div></div>)}</section><section className="academic-panel"><div className="academic-panel-head"><h3>Upcoming activities</h3><button onClick={()=>setSection('calendar')}>Open calendar →</button></div>{upcoming.length?upcoming.map((e,i)=><div className="academic-upcoming" key={i}><b>{new Date(e.date+'T00:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short'})}</b><div><strong>{e.title}</strong><small>{e.type} · {e.time||'Time TBC'} · {e.venue||'Venue TBC'}</small></div></div>):<p className="academic-empty">No activities scheduled yet. Add your first tutorial or meeting in Calendar & tutorials.</p>}<button className="academic-primary-action" onClick={()=>setSection('calendar')}><Plus size={15}/> Schedule an activity</button></section></div>
      <section className="academic-panel"><div className="academic-panel-head"><h3>Connected academic ecosystem</h3><span>PLANNED INTEGRATIONS</span></div><div className="academic-integration-grid"><article><strong>BIOVERSE</strong><p>Connect prewritten microbiology learning notes, virtual lab exercises and assessments.</p></article><article><strong>Tutor Allocation & Scheduling</strong><p>Assign tutors, manage recurring tutorial slots and coordinate urgent sessions.</p></article><article><strong>Presentation Studio</strong><p>Prepare tutorials, lectures, research presentations and academic briefings.</p></article></div></section>
     </div>}
     {section==='calendar'&&<><section className="academic-panel"><h3>{editingRecord?.type==='event'?'Edit academic activity':'Add an academic activity'}</h3><div className="academic-form-grid"><label>Activity title<input value={eventDraft.title} onChange={e=>setEventDraft({...eventDraft,title:e.target.value})} placeholder="e.g. BIO 101 tutorial"/></label><label>Type<select value={eventDraft.type} onChange={e=>setEventDraft({...eventDraft,type:e.target.value})}><option>Tutorial</option><option>Revision</option><option>Quiz / Competition</option><option>Team meeting</option><option>Assignment deadline</option><option>Research session</option><option>Other</option></select></label><label>Date<input type="date" value={eventDraft.date} onChange={e=>setEventDraft({...eventDraft,date:e.target.value})}/></label><label>Time<input value={eventDraft.time} onChange={e=>setEventDraft({...eventDraft,time:e.target.value})} placeholder="e.g. 4:00 PM"/></label><label>Venue / platform<input value={eventDraft.venue} onChange={e=>setEventDraft({...eventDraft,venue:e.target.value})} placeholder="Venue or online link"/></label></div><button className="academic-primary-action" onClick={addEvent}><Plus size={15}/> {editingRecord?.type==='event'?'Update activity':'Save activity'}</button></section><section className="academic-panel"><h3>Academic calendar</h3>{events.length?events.sort((a,b)=>a.date.localeCompare(b.date)).map((e,i)=><div className="academic-record-row" key={i}><div><strong>{e.title}</strong><small>{e.type} · {e.date} · {e.time} · {e.venue}</small></div><button onClick={()=>{setEventDraft(e);setEditingRecord({type:'event',index:i})}}>Edit</button><button onClick={()=>setEvents(old=>old.filter(x=>x!==e))}>Delete</button></div>):<p className="academic-empty">Your academic calendar is ready. Add tutorial sessions, deadlines, meetings and revision activities.</p>}</section></>}
     {section==='courses'&&<><section className="academic-panel"><h3>Register a course</h3><div className="academic-form-grid"><label>Course code<input value={courseDraft.code} onChange={e=>setCourseDraft({...courseDraft,code:e.target.value.toUpperCase()})} placeholder="e.g. MIC 101"/></label><label>Course title<input value={courseDraft.title} onChange={e=>setCourseDraft({...courseDraft,title:e.target.value})} placeholder="Course title"/></label><label>Credit units<input type="number" min="0" value={courseDraft.units} onChange={e=>setCourseDraft({...courseDraft,units:e.target.value})}/></label><label>Lecturer<input value={courseDraft.lecturer} onChange={e=>setCourseDraft({...courseDraft,lecturer:e.target.value})}/></label><label className="span-all">Notes<input value={courseDraft.note} onChange={e=>setCourseDraft({...courseDraft,note:e.target.value})}/></label></div><button className="academic-primary-action" onClick={addCourse}><Plus size={15}/> {editingRecord?.type==='course'?'Save course changes':'Add course'}</button></section><section className="academic-panel"><div className="academic-panel-head"><h3>Course register</h3><input className="academic-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search courses"/></div>{courses.filter(c=>(c.code+c.title).toLowerCase().includes(search.toLowerCase())).map((c,i)=><div className="academic-record-row" key={i}><div><strong>{c.code} · {c.title}</strong><small>{c.units} credit units {c.lecturer?'· '+c.lecturer:''} {c.note?'· '+c.note:''}</small></div><div className="academic-row-actions"><button onClick={()=>{setCourseDraft(c);setEditingRecord({type:'course',index:courses.indexOf(c)})}}>Edit</button><button onClick={()=>setCourses(old=>old.filter(x=>x!==c))}>Remove</button></div></div>)}</section></>}
     {section==='assignments'&&<><section className="academic-panel"><h3>Add an assignment or follow-up</h3><div className="academic-form-grid"><label className="span-all">Task title<input value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} placeholder="What needs to be done?"/></label><label>Course / area<input value={draft.course} onChange={e=>setDraft({...draft,course:e.target.value})} placeholder="Course code or general"/></label><label>Due date<input type="date" value={draft.due} onChange={e=>setDraft({...draft,due:e.target.value})}/></label><label>Priority<select value={draft.priority} onChange={e=>setDraft({...draft,priority:e.target.value as 'Normal'|'High'})}><option>Normal</option><option>High</option></select></label></div><button className="academic-primary-action" onClick={addTask}><Plus size={15}/> {editingRecord?.type==='task'?'Save task changes':'Add task'}</button></section><section className="academic-panel"><h3>Task tracker</h3>{tasks.length?tasks.map((t,i)=><div className="academic-record-row" key={i}><div><strong>{t.title}</strong><small>{t.course||'General'} · Due {t.due} · {t.priority} priority</small><select value={t.status} onChange={e=>setTasks(old=>old.map((x,idx)=>idx===i?{...x,status:e.target.value as AcademicTask['status']}:x))}><option>Not started</option><option>In progress</option><option>Completed</option></select></div><button onClick={()=>{setDraft({title:t.title,course:t.course,due:t.due,priority:t.priority});setEditingRecord({type:'task',index:i})}}>Edit</button><button onClick={()=>setTasks(old=>old.filter((_,idx)=>idx!==i))}>Delete</button></div>):<p className="academic-empty">No tasks yet. Use this tracker for assignments, tutorial preparation, meeting actions and academic follow-ups.</p>}</section></>}
     {section==='team'&&<><section className="academic-panel"><h3>Add a team member</h3><div className="academic-form-grid"><label>Name<input value={memberDraft.name} onChange={e=>setMemberDraft({...memberDraft,name:e.target.value})}/></label><label>Role / office<input value={memberDraft.role} onChange={e=>setMemberDraft({...memberDraft,role:e.target.value})}/></label><label>Responsibility<input value={memberDraft.responsibility} onChange={e=>setMemberDraft({...memberDraft,responsibility:e.target.value})}/></label><label>Contact (optional)<input value={memberDraft.contact} onChange={e=>setMemberDraft({...memberDraft,contact:e.target.value})}/></label></div><button className="academic-primary-action" onClick={addMember}><Plus size={15}/> {editingRecord?.type==='member'?'Save member changes':'Add member'}</button></section><section className="academic-panel"><h3>Academic team directory</h3>{team.map((m,i)=><div className="academic-record-row" key={i}><div><strong>{m.name}</strong><small>{m.role} · {m.responsibility}</small></div><button onClick={()=>{setMemberDraft(m);setEditingRecord({type:'member',index:i})}}>Edit</button><button onClick={()=>setTeam(old=>old.filter((_,idx)=>idx!==i))}>Remove</button></div>)}</section></>}
     {section==='resources'&&<><section className="academic-panel"><h3>Add a resource record</h3><p className="academic-muted">Catalogue learning materials and attach private files for secure cloud storage.</p><div className="academic-form-grid"><label className="span-all">Resource title<input value={resourceTitle} onChange={e=>setResourceTitle(e.target.value)} placeholder="Title of the learning material"/></label><label>Resource type<select value={resourceType} onChange={e=>setResourceType(e.target.value)}><option>Lecture note</option><option>Past question</option><option>Textbook / reference</option><option>Research paper</option><option>Video lesson</option><option>BIOVERSE lesson</option><option>Practical guide</option><option>Website</option></select></label><label className="span-all">Attach file (optional)<input id="academic-resource-file" type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.csv,.jpg,.jpeg,.png,.webp,.mp4,.webm" onChange={e=>setResourceFile(e.target.files?.[0]||null)}/><small>Private storage · maximum 100 MB</small></label></div><button className="academic-primary-action" onClick={addResource}><Plus size={15}/> Add resource</button></section><section className="academic-panel"><h3>Resource catalogue</h3>{resources.length?resources.map((r,i)=><div className="academic-record-row" key={i}><div><strong>{r.title}</strong><small>{r.type} · Added {r.date}{r.fileName?" · "+r.fileName:""}</small></div><div><button onClick={async()=>{if(!r.storagePath||!supabase)return;const {data,error}=await supabase.storage.from("academic-office-files").createSignedUrl(r.storagePath,60);if(error||!data?.signedUrl){setNotice("Download failed: "+(error?.message||"No link"));return}window.open(data.signedUrl,"_blank","noopener,noreferrer")}} disabled={!r.storagePath}>Download</button><button onClick={async()=>{if(r.storagePath&&supabase){const {error}=await supabase.storage.from("academic-office-files").remove([r.storagePath]);if(error){setNotice("File delete failed: "+error.message);return}}setResources(old=>old.filter((_,idx)=>idx!==i))}}>Remove</button></div></div>):<p className="academic-empty">No resources catalogued yet.</p>}</section></>}
     {section==='journal'&&<><section className="academic-panel"><h3>New journal entry</h3><div className="academic-form-grid"><label className="span-all">Entry title<input value={journalDraft.title} onChange={e=>setJournalDraft({...journalDraft,title:e.target.value})} placeholder="Today's academic reflection"/></label><label className="span-all">Reflection / meeting notes / progress<textarea rows={6} value={journalDraft.content} onChange={e=>setJournalDraft({...journalDraft,content:e.target.value})} placeholder="Record decisions, lessons, challenges, achievements and next steps..."/></label></div><button className="academic-primary-action" onClick={addJournal}><Plus size={15}/> {editingRecord?.type==='journal'?'Save journal changes':'Save journal entry'}</button></section><section className="academic-panel"><h3>Journal archive</h3>{journal.length?journal.map((j,i)=><article className="academic-journal-entry" key={i}><div><strong>{j.title}</strong><small>{j.date}</small></div><p>{j.content}</p><button onClick={()=>{setJournalDraft({title:j.title,content:j.content});setEditingRecord({type:'journal',index:i})}}>Edit</button><button onClick={()=>setJournal(old=>old.filter((_,idx)=>idx!==i))}>Delete entry</button></article>):<p className="academic-empty">Use this private journal to record academic leadership reflections and plans.</p>}</section></>}
     {section==='attendance'&&<><section className="academic-panel"><h3>Record tutorial attendance</h3><div className="academic-form-grid"><label>Session date<input type="date" value={attendanceDraft.date} onChange={e=>setAttendanceDraft({...attendanceDraft,date:e.target.value})}/></label><label>Session / activity<input value={attendanceDraft.session} onChange={e=>setAttendanceDraft({...attendanceDraft,session:e.target.value})}/></label><label>Member name<input value={attendanceDraft.member} onChange={e=>setAttendanceDraft({...attendanceDraft,member:e.target.value})} placeholder="Student name"/></label><label>Attendance status<select value={attendanceDraft.status} onChange={e=>setAttendanceDraft({...attendanceDraft,status:e.target.value as 'Present'|'Absent'|'Excused'})}><option>Present</option><option>Absent</option><option>Excused</option></select></label></div><button className="academic-primary-action" onClick={addAttendance}><Plus size={15}/> {editingRecord?.type==='attendance'?'Update attendance':'Save attendance'}</button></section><section className="academic-panel"><h3>Attendance register</h3>{attendance.length?attendance.map((a,i)=><div className="academic-record-row" key={i}><div><strong>{a.member}</strong><small>{a.session} · {a.date} · {a.status}</small></div><button onClick={()=>{setAttendanceDraft(a);setEditingRecord({type:'attendance',index:i})}}>Edit</button><button onClick={()=>setAttendance(old=>old.filter((_,idx)=>idx!==i))}>Delete</button></div>):<p className="academic-empty">No attendance recorded. Record attendance for tutorials, revision sessions and academic meetings.</p>}</section></>}
     {section==='assessments'&&<><section className="academic-panel"><h3>Plan a quiz, test or academic challenge</h3><div className="academic-form-grid"><label>Assessment title<input value={assessmentDraft.title} onChange={e=>setAssessmentDraft({...assessmentDraft,title:e.target.value})} placeholder="e.g. BIO 101 weekly quiz"/></label><label>Course / subject<input value={assessmentDraft.course} onChange={e=>setAssessmentDraft({...assessmentDraft,course:e.target.value})}/></label><label>Assessment type<select value={assessmentDraft.kind} onChange={e=>setAssessmentDraft({...assessmentDraft,kind:e.target.value})}><option>Quiz</option><option>Test</option><option>Competition</option><option>Revision exercise</option><option>Mock examination</option><option>Practical assessment</option></select></label><label>Date<input type="date" value={assessmentDraft.date} onChange={e=>setAssessmentDraft({...assessmentDraft,date:e.target.value})}/></label><label className="span-all">Instructions / learning objectives<textarea rows={4} value={assessmentDraft.details} onChange={e=>setAssessmentDraft({...assessmentDraft,details:e.target.value})}/></label></div><button className="academic-primary-action" onClick={addAssessment}><Plus size={15}/> {editingRecord?.type==='assessment'?'Update assessment':'Save assessment plan'}</button></section><section className="academic-panel"><h3>Assessment calendar</h3>{assessments.length?assessments.map((a,i)=><div className="academic-record-row" key={i}><div><strong>{a.title}</strong><small>{a.kind} · {a.course||'General'} · {a.date} {a.details?'· '+a.details:''}</small></div><button onClick={()=>{setAssessmentDraft(a);setEditingRecord({type:'assessment',index:i})}}>Edit</button><button onClick={()=>setAssessments(old=>old.filter((_,idx)=>idx!==i))}>Delete</button></div>):<p className="academic-empty">No assessments planned. Use this section for quizzes, competitions, mock examinations and practical learning checks.</p>}</section></>}
     {section==='reports'&&<><section className="academic-panel"><h3>Prepare a performance report</h3><div className="academic-form-grid"><label>Report title<input value={reportDraft.title} onChange={e=>setReportDraft({...reportDraft,title:e.target.value})}/></label><label>Reporting period<input value={reportDraft.period} onChange={e=>setReportDraft({...reportDraft,period:e.target.value})} placeholder="e.g. Week 1 · January 2027"/></label><label className="span-all">Summary of activities and outcomes<textarea rows={5} value={reportDraft.summary} onChange={e=>setReportDraft({...reportDraft,summary:e.target.value})} placeholder="Tutorials held, attendance, participation, learning outcomes, challenges..."/></label><label className="span-all">Recommendations and next actions<textarea rows={4} value={reportDraft.actions} onChange={e=>setReportDraft({...reportDraft,actions:e.target.value})} placeholder="What should happen next?"/></label></div><button className="academic-primary-action" onClick={addReport}><Plus size={15}/> {editingRecord?.type==='report'?'Update report':'Save report'}</button></section><section className="academic-panel"><h3>Report archive</h3>{reports.length?reports.map((r,i)=><article className="academic-journal-entry" key={i}><div><strong>{r.title}</strong><small>{r.period} · Saved {r.date}</small></div><p>{r.summary}</p>{r.actions&&<p><b>Next actions:</b> {r.actions}</p>}<button onClick={()=>{setReportDraft({title:r.title,period:r.period,summary:r.summary,actions:r.actions});setEditingRecord({type:'report',index:i})}}>Edit</button><button onClick={()=>setReports(old=>old.filter((_,idx)=>idx!==i))}>Delete report</button></article>):<p className="academic-empty">Your reporting archive is empty. Record weekly engagement, tutorial outcomes and recommendations here.</p>}</section></>}
     {section==='presentations'&&<><section className="academic-panel"><h3>Build a presentation outline</h3><div className="academic-form-grid"><label>Presentation title<input value={slideDraft.title} onChange={e=>setSlideDraft({...slideDraft,title:e.target.value})} placeholder="e.g. Introduction to Microbiology"/></label><label>Audience<input value={slideDraft.audience} onChange={e=>setSlideDraft({...slideDraft,audience:e.target.value})}/></label><label className="span-all">Topic / learning objective<input value={slideDraft.topic} onChange={e=>setSlideDraft({...slideDraft,topic:e.target.value})} placeholder="What should the audience understand?"/></label><label className="span-all">Slide outline<textarea rows={8} value={slideDraft.outline} onChange={e=>setSlideDraft({...slideDraft,outline:e.target.value})} placeholder={'1. Introduction\n2. Learning objectives\n3. Main concepts\n4. Examples / diagrams\n5. Summary and questions'}/></label></div><button className="academic-primary-action" onClick={addPresentation}><Plus size={15}/> {editingRecord?.type==='presentation'?'Update presentation':'Save presentation outline'}</button></section><section className="academic-panel"><h3>Presentation drafts</h3>{slides.length?slides.map((s,i)=><article className="academic-journal-entry" key={i}><div><strong>{s.title}</strong><small>{s.audience} · {s.date}</small></div><p><b>Topic:</b> {s.topic}</p><p>{s.outline}</p><button onClick={()=>{setSlideDraft({title:s.title,audience:s.audience,topic:s.topic,outline:s.outline});setEditingRecord({type:'presentation',index:i})}}>Edit</button><button onClick={()=>setSlides(old=>old.filter((_,idx)=>idx!==i))}>Delete draft</button></article>):<p className="academic-empty">Prepare tutorial slides, lecture briefings, research presentations and academic meeting decks. This currently saves outlines; slide-file generation is a later build step.</p>}</section></>}

     {editingRecord&&<div className="academic-inline-notice" role="status"><span>Editing {editingRecord.type} record.</span><button onClick={()=>{setEditingRecord(null);setNotice('Edit cancelled.')}}>Cancel editing</button></div>}{notice&&<div className="academic-inline-notice" role="status">{notice}<button onClick={()=>setNotice('')}>Dismiss</button></div>}
    </main>
   </div>
  </div>
 </div>
}
export default AcademicWorkspace
