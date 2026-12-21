import { useEffect, useMemo, useState } from 'react'
import type { ChangeEvent } from 'react'
import { ArrowLeft, Download, FileImage, FileText, GraduationCap, Plus, Printer, Save, Trash2, Upload, X } from 'lucide-react'
import './academic-office.css'

type Letter = { reference: string; date: string; recipient: string; address: string; subject: string; salutation: string; body: string; closing: string; signer: string; designation: string }
type TutorialRow = { day: string; time: string; course: string; topic: string; tutor: string; venue: string }
const defaultLetter: Letter = {
  reference: 'U25/MICRO/ACADEMIC/001', date: new Date().toISOString().slice(0,10), recipient: 'All Members, Academic Team', address: 'U25 Microbiology, Ahmadu Bello University, Zaria', subject: 'NOTICE TO MEMBERS OF THE ACADEMIC TEAM',
  salutation: 'Dear Team Members,', body: 'I write to warmly welcome every member of our Academic Team and to reaffirm our shared commitment to academic excellence, discipline, collaboration and mutual support.\n\nAs we prepare for the activities ahead, members are encouraged to remain actively engaged, share useful academic resources and participate in our planned tutorials and study sessions. Further details and updates will be communicated through our group platform.\n\nLet us work together, support one another and make our academic journey productive and successful. Thank you for your cooperation.', closing: 'Yours in academic service,', signer: 'Abdul Rahman Shuaib', designation: 'Director, Academic Team · U25 Microbiology'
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
  const title = tab==='letter' ? letter.subject || 'Academic Team Letter' : week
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
      ctx.font='21px Georgia';ctx.fillText('Ref: '+letter.reference,100,y);ctx.textAlign='right';ctx.fillText(new Date(letter.date+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),1100,y);ctx.textAlign='left';y+=65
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
  const fields: {key:keyof Letter;label:string;multi?:boolean}[]=[{key:'reference',label:'Reference number'},{key:'date',label:'Date'},{key:'recipient',label:'Recipient'},{key:'address',label:'Recipient address'},{key:'subject',label:'Subject'},{key:'salutation',label:'Salutation'},{key:'body',label:'Letter body',multi:true},{key:'closing',label:'Closing'},{key:'signer',label:'Signatory name'},{key:'designation',label:'Designation'}]
  const previewDate=useMemo(()=>new Date(letter.date+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}),[letter.date])
  return <div className="academic-overlay" role="dialog" aria-modal="true" aria-label="Academic Director Office">
    <div className="academic-workspace">
      <header className="academic-top"><button onClick={onClose} className="academic-back"><ArrowLeft size={17}/> Back to ADEVERSE</button><div className="academic-brand"><GraduationCap size={22}/><div><strong>ACADEMIC DIRECTOR'S OFFICE</strong><small>U25 MICROBIOLOGY · AHMADU BELLO UNIVERSITY, ZARIA</small></div></div><button className="academic-close" onClick={onClose}><X size={18}/></button></header>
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
          {tab==='letter'?<div className="paper-letter"><div className="paper-ref"><span>Ref: {letter.reference}</span><span>{previewDate}</span></div><p>To: {letter.recipient}<br/>{letter.address}</p><h2>{letter.subject}</h2><p>{letter.salutation}</p><div className="paper-body">{letter.body.split('\n').map((p,i)=><p key={i}>{p}</p>)}</div><p>{letter.closing}</p><div className="paper-signature"><strong>{letter.signer}</strong><span>{letter.designation}</span></div></div>:<div className="paper-timetable"><h2>{week}</h2><p>{term}</p><table><thead><tr>{['Day','Time','Course','Topic','Tutor','Venue'].map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{[r.day,r.time,r.course,r.topic,r.tutor,r.venue].map((x,j)=><td key={j}>{x}</td>)}</tr>)}</tbody></table></div>}
          <div className="paper-footer"><div className="paper-footer-logos"><div>{u25Logo?<img src={u25Logo}/>:<b>U25</b>}</div><strong>U25 MICROBIOLOGY · ACADEMIC TEAM<br/><span>AHMADU BELLO UNIVERSITY, ZARIA</span></strong><div>{abuLogo?<img src={abuLogo}/>:<b>ABU</b>}</div></div></div>
        </article><p className="academic-preview-note">The U25 and ABU logo spaces stay in both the document header and footer. Upload the official image files above to replace the text marks.</p></section>
      </div>
    </div>
  </div>
}


type AcademicSection = 'overview'|'calendar'|'courses'|'assignments'|'team'|'resources'|'journal'|'documents'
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
 const [resources,setResources]=useState<{title:string;type:string;date:string}[]>(()=>readStore('adeverse-academic-resources',[]))
 const [notice,setNotice]=useState('')
 const [draft,setDraft]=useState({title:'',course:'',due:'',priority:'Normal' as 'Normal'|'High'})
 const [eventDraft,setEventDraft]=useState({date:'',time:'',title:'',type:'Tutorial',venue:''})
 const [journalDraft,setJournalDraft]=useState({title:'',content:''})
 const [courseDraft,setCourseDraft]=useState({code:'',title:'',units:'3',lecturer:'',note:''})
 const [memberDraft,setMemberDraft]=useState({name:'',role:'Academic Team Member',responsibility:'',contact:''})
 const [search,setSearch]=useState('')
 useEffect(()=>{localStorage.setItem('adeverse-academic-courses',JSON.stringify(courses))},[courses])
 useEffect(()=>{localStorage.setItem('adeverse-academic-tasks',JSON.stringify(tasks))},[tasks])
 useEffect(()=>{localStorage.setItem('adeverse-academic-team',JSON.stringify(team))},[team])
 useEffect(()=>{localStorage.setItem('adeverse-academic-journal',JSON.stringify(journal))},[journal])
 useEffect(()=>{localStorage.setItem('adeverse-academic-events',JSON.stringify(events))},[events])
 useEffect(()=>{localStorage.setItem('adeverse-academic-resources',JSON.stringify(resources))},[resources])
 const nav:[AcademicSection,string,string][]=[['overview','Overview','Your academic command centre'],['calendar','Calendar & tutorials','Plan sessions and deadlines'],['courses','Courses','Manage course information'],['assignments','Tasks & assignments','Track academic work'],['team','Academic team','People and responsibilities'],['resources','Resource hub','Organise learning materials'],['journal','Academic journal','Record reflections and progress'],['documents','Letters & templates','Official documents and timetables']]
 const today=new Date().toISOString().slice(0,10)
 const pending=tasks.filter(t=>t.status!=='Completed').length
 const upcoming=[...events].filter(e=>e.date>=today).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,5)
 const addTask=()=>{if(!draft.title.trim()){setNotice('Enter a task title first.');return}setTasks(old=>[{...draft,due:draft.due||today,status:'Not started'},...old]);setDraft({title:'',course:'',due:'',priority:'Normal'});setNotice('Task added to your academic tracker.')}
 const addEvent=()=>{if(!eventDraft.title.trim()||!eventDraft.date){setNotice('Add an event title and date.');return}setEvents(old=>[...old,eventDraft].sort((a,b)=>a.date.localeCompare(b.date)));setEventDraft({date:'',time:'',title:'',type:'Tutorial',venue:''});setNotice('Academic calendar event saved.')}
 const addCourse=()=>{if(!courseDraft.code.trim()||!courseDraft.title.trim()){setNotice('Enter a course code and title.');return}setCourses(old=>[...old,courseDraft]);setCourseDraft({code:'',title:'',units:'3',lecturer:'',note:''});setNotice('Course added.')}
 const addMember=()=>{if(!memberDraft.name.trim()){setNotice('Enter the team member name.');return}setTeam(old=>[...old,memberDraft]);setMemberDraft({name:'',role:'Academic Team Member',responsibility:'',contact:''});setNotice('Team member added.')}
 const addJournal=()=>{if(!journalDraft.title.trim()||!journalDraft.content.trim()){setNotice('Add a journal title and reflection.');return}setJournal(old=>[{...journalDraft,date:today},...old]);setJournalDraft({title:'',content:''});setNotice('Journal entry saved on this device.')}
 const addResource=()=>{if(!resourceTitle.trim()){setNotice('Enter a resource title.');return}setResources(old=>[{title:resourceTitle,type:resourceType,date:today},...old]);setResourceTitle('');setNotice('Resource record saved. Attachments and cloud library connection are a later integration.')}
 const exportList=(filename:string,rows:unknown[])=>{const blob=new Blob([JSON.stringify(rows,null,2)],{type:'application/json'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url)}
 const heading=nav.find(n=>n[0]===section)
 if(section==='documents') return <DocumentStudio onClose={onClose}/>
 return <div className="academic-overlay" role="dialog" aria-modal="true" aria-label="Academic Director Office">
  <div className="academic-workspace academic-command">
   <header className="academic-top"><button onClick={onClose} className="academic-back"><ArrowLeft size={17}/> Back to ADEVERSE</button><div className="academic-brand"><GraduationCap size={22}/><div><strong>ACADEMIC DIRECTOR'S OFFICE</strong><small>U25 MICROBIOLOGY · AHMADU BELLO UNIVERSITY, ZARIA</small></div></div><button className="academic-close" onClick={onClose}><X size={18}/></button></header>
   <div className="academic-intro"><span>U25 MICROBIOLOGY · ACADEMIC LEADERSHIP</span><h1>Learn. Collaborate. <em>Excel.</em></h1><p>Plan the work, support the team, and build a culture of academic excellence.</p></div>
   <div className="academic-command-layout">
    <aside className="academic-side-nav">{nav.map(([id,label,desc])=><button key={id} className={section===id?'active':''} onClick={()=>setSection(id)}><span>{label}</span><small>{desc}</small></button>)}</aside>
    <main className="academic-main">
     <div className="academic-section-heading"><div><span>ACADEMIC DIRECTOR'S WORKSPACE</span><h2>{heading?.[1]}</h2><p>{heading?.[2]}</p></div>{section!=='overview'&&section!=='documents'&&<button className="academic-export-btn" onClick={()=>exportList('U25-'+section+'.json',section==='courses'?courses:section==='assignments'?tasks:section==='team'?team:section==='journal'?journal:section==='calendar'?events:resources)}><Download size={15}/> Export records</button>}</div>
     {section==='overview'&&<div className="academic-overview">
      <div className="academic-welcome-card"><div><span>DIRECTOR'S DESK</span><h3>Good work begins with a clear plan.</h3><p>Coordinate structured tutorials, academic resources, team engagement, assessments and scientific development for U25 Microbiology.</p></div><GraduationCap size={42}/></div>
      <div className="academic-kpi-grid"><article><span>COURSES TRACKED</span><strong>{courses.length}</strong><small>In your course register</small></article><article><span>OPEN TASKS</span><strong>{pending}</strong><small>Assignments and follow-ups</small></article><article><span>TEAM MEMBERS</span><strong>{team.length}</strong><small>People in the directory</small></article><article><span>PLANNED ACTIVITIES</span><strong>{events.length}</strong><small>Calendar records</small></article></div>
      <div className="academic-two-col"><section className="academic-panel"><div className="academic-panel-head"><h3>Director's priorities</h3><span>CORE WORKSTREAMS</span></div>{[['01','Needs assessment & orientation','Understand members’ courses, strengths and learning gaps.'],['02','Structured tutorials','Build a dependable timetable and collaborative sessions.'],['03','Academic resource hub','Organise verified notes, past questions and useful links.'],['04','Weekly engagement','Run revision, quizzes, competitions and check-ins.'],['05','Scientific development','Encourage research skills and practical microbiology learning.'],['06','Performance review','Monitor participation, learning progress and improvements.']].map(x=><div className="academic-priority" key={x[0]}><b>{x[0]}</b><div><strong>{x[1]}</strong><p>{x[2]}</p></div></div>)}</section><section className="academic-panel"><div className="academic-panel-head"><h3>Upcoming activities</h3><button onClick={()=>setSection('calendar')}>Open calendar →</button></div>{upcoming.length?upcoming.map((e,i)=><div className="academic-upcoming" key={i}><b>{new Date(e.date+'T00:00:00').toLocaleDateString('en-GB',{day:'2-digit',month:'short'})}</b><div><strong>{e.title}</strong><small>{e.type} · {e.time||'Time TBC'} · {e.venue||'Venue TBC'}</small></div></div>):<p className="academic-empty">No activities scheduled yet. Add your first tutorial or meeting in Calendar & tutorials.</p>}<button className="academic-primary-action" onClick={()=>setSection('calendar')}><Plus size={15}/> Schedule an activity</button></section></div>
      <section className="academic-panel"><div className="academic-panel-head"><h3>Connected academic ecosystem</h3><span>PLANNED INTEGRATIONS</span></div><div className="academic-integration-grid"><article><strong>BIOVERSE</strong><p>Connect prewritten microbiology learning notes, virtual lab exercises and assessments.</p></article><article><strong>GPA & CGPA Centre</strong><p>Track semester results, cumulative performance and first-class targets.</p></article><article><strong>Presentation Studio</strong><p>Prepare tutorials, lectures, research presentations and academic briefings.</p></article></div></section>
     </div>}
     {section==='calendar'&&<><section className="academic-panel"><h3>Add an academic activity</h3><div className="academic-form-grid"><label>Activity title<input value={eventDraft.title} onChange={e=>setEventDraft({...eventDraft,title:e.target.value})} placeholder="e.g. BIO 101 tutorial"/></label><label>Type<select value={eventDraft.type} onChange={e=>setEventDraft({...eventDraft,type:e.target.value})}><option>Tutorial</option><option>Revision</option><option>Quiz / Competition</option><option>Team meeting</option><option>Assignment deadline</option><option>Research session</option><option>Other</option></select></label><label>Date<input type="date" value={eventDraft.date} onChange={e=>setEventDraft({...eventDraft,date:e.target.value})}/></label><label>Time<input value={eventDraft.time} onChange={e=>setEventDraft({...eventDraft,time:e.target.value})} placeholder="e.g. 4:00 PM"/></label><label>Venue / platform<input value={eventDraft.venue} onChange={e=>setEventDraft({...eventDraft,venue:e.target.value})} placeholder="Venue or online link"/></label></div><button className="academic-primary-action" onClick={addEvent}><Plus size={15}/> Save activity</button></section><section className="academic-panel"><h3>Academic calendar</h3>{events.length?events.sort((a,b)=>a.date.localeCompare(b.date)).map((e,i)=><div className="academic-record-row" key={i}><div><strong>{e.title}</strong><small>{e.type} · {e.date} · {e.time} · {e.venue}</small></div><button onClick={()=>setEvents(old=>old.filter((_,idx)=>idx!==i))}>Delete</button></div>):<p className="academic-empty">Your academic calendar is ready. Add tutorial sessions, deadlines, meetings and revision activities.</p>}</section></>}
     {section==='courses'&&<><section className="academic-panel"><h3>Register a course</h3><div className="academic-form-grid"><label>Course code<input value={courseDraft.code} onChange={e=>setCourseDraft({...courseDraft,code:e.target.value.toUpperCase()})} placeholder="e.g. MIC 101"/></label><label>Course title<input value={courseDraft.title} onChange={e=>setCourseDraft({...courseDraft,title:e.target.value})} placeholder="Course title"/></label><label>Credit units<input type="number" min="0" value={courseDraft.units} onChange={e=>setCourseDraft({...courseDraft,units:e.target.value})}/></label><label>Lecturer<input value={courseDraft.lecturer} onChange={e=>setCourseDraft({...courseDraft,lecturer:e.target.value})}/></label><label className="span-all">Notes<input value={courseDraft.note} onChange={e=>setCourseDraft({...courseDraft,note:e.target.value})}/></label></div><button className="academic-primary-action" onClick={addCourse}><Plus size={15}/> Add course</button></section><section className="academic-panel"><div className="academic-panel-head"><h3>Course register</h3><input className="academic-search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search courses"/></div>{courses.filter(c=>(c.code+c.title).toLowerCase().includes(search.toLowerCase())).map((c,i)=><div className="academic-record-row" key={i}><div><strong>{c.code} · {c.title}</strong><small>{c.units} credit units {c.lecturer?'· '+c.lecturer:''} {c.note?'· '+c.note:''}</small></div><button onClick={()=>setCourses(old=>old.filter((_,idx)=>idx!==i))}>Remove</button></div>)}</section></>}
     {section==='assignments'&&<><section className="academic-panel"><h3>Add an assignment or follow-up</h3><div className="academic-form-grid"><label className="span-all">Task title<input value={draft.title} onChange={e=>setDraft({...draft,title:e.target.value})} placeholder="What needs to be done?"/></label><label>Course / area<input value={draft.course} onChange={e=>setDraft({...draft,course:e.target.value})} placeholder="Course code or general"/></label><label>Due date<input type="date" value={draft.due} onChange={e=>setDraft({...draft,due:e.target.value})}/></label><label>Priority<select value={draft.priority} onChange={e=>setDraft({...draft,priority:e.target.value as 'Normal'|'High'})}><option>Normal</option><option>High</option></select></label></div><button className="academic-primary-action" onClick={addTask}><Plus size={15}/> Add task</button></section><section className="academic-panel"><h3>Task tracker</h3>{tasks.length?tasks.map((t,i)=><div className="academic-record-row" key={i}><div><strong>{t.title}</strong><small>{t.course||'General'} · Due {t.due} · {t.priority} priority</small><select value={t.status} onChange={e=>setTasks(old=>old.map((x,idx)=>idx===i?{...x,status:e.target.value as AcademicTask['status']}:x))}><option>Not started</option><option>In progress</option><option>Completed</option></select></div><button onClick={()=>setTasks(old=>old.filter((_,idx)=>idx!==i))}>Delete</button></div>):<p className="academic-empty">No tasks yet. Use this tracker for assignments, tutorial preparation, meeting actions and academic follow-ups.</p>}</section></>}
     {section==='team'&&<><section className="academic-panel"><h3>Add a team member</h3><div className="academic-form-grid"><label>Name<input value={memberDraft.name} onChange={e=>setMemberDraft({...memberDraft,name:e.target.value})}/></label><label>Role / office<input value={memberDraft.role} onChange={e=>setMemberDraft({...memberDraft,role:e.target.value})}/></label><label>Responsibility<input value={memberDraft.responsibility} onChange={e=>setMemberDraft({...memberDraft,responsibility:e.target.value})}/></label><label>Contact (optional)<input value={memberDraft.contact} onChange={e=>setMemberDraft({...memberDraft,contact:e.target.value})}/></label></div><button className="academic-primary-action" onClick={addMember}><Plus size={15}/> Add member</button></section><section className="academic-panel"><h3>Academic team directory</h3>{team.map((m,i)=><div className="academic-record-row" key={i}><div><strong>{m.name}</strong><small>{m.role} · {m.responsibility}</small></div><button onClick={()=>setTeam(old=>old.filter((_,idx)=>idx!==i))}>Remove</button></div>)}</section></>}
     {section==='resources'&&<><section className="academic-panel"><h3>Add a resource record</h3><p className="academic-muted">Catalogue lecture notes, past questions, textbooks, useful websites, BIOVERSE lessons and practical guides. File upload and shared cloud storage will be connected in a later integration.</p><div className="academic-form-grid"><label className="span-all">Resource title<input value={resourceTitle} onChange={e=>setResourceTitle(e.target.value)} placeholder="Title of the learning material"/></label><label>Resource type<select value={resourceType} onChange={e=>setResourceType(e.target.value)}><option>Lecture note</option><option>Past question</option><option>Textbook / reference</option><option>Research paper</option><option>Video lesson</option><option>BIOVERSE lesson</option><option>Practical guide</option><option>Website</option></select></label></div><button className="academic-primary-action" onClick={addResource}><Plus size={15}/> Add resource</button></section><section className="academic-panel"><h3>Resource catalogue</h3>{resources.length?resources.map((r,i)=><div className="academic-record-row" key={i}><div><strong>{r.title}</strong><small>{r.type} · Added {r.date}</small></div><button onClick={()=>setResources(old=>old.filter((_,idx)=>idx!==i))}>Remove</button></div>):<p className="academic-empty">No resources catalogued yet.</p>}</section></>}
     {section==='journal'&&<><section className="academic-panel"><h3>New journal entry</h3><div className="academic-form-grid"><label className="span-all">Entry title<input value={journalDraft.title} onChange={e=>setJournalDraft({...journalDraft,title:e.target.value})} placeholder="Today's academic reflection"/></label><label className="span-all">Reflection / meeting notes / progress<textarea rows={6} value={journalDraft.content} onChange={e=>setJournalDraft({...journalDraft,content:e.target.value})} placeholder="Record decisions, lessons, challenges, achievements and next steps..."/></label></div><button className="academic-primary-action" onClick={addJournal}><Plus size={15}/> Save journal entry</button></section><section className="academic-panel"><h3>Journal archive</h3>{journal.length?journal.map((j,i)=><article className="academic-journal-entry" key={i}><div><strong>{j.title}</strong><small>{j.date}</small></div><p>{j.content}</p><button onClick={()=>setJournal(old=>old.filter((_,idx)=>idx!==i))}>Delete entry</button></article>):<p className="academic-empty">Use this private journal to record academic leadership reflections and plans.</p>}</section></>}
     {section==='documents'&&<div className="academic-document-launch"><div><h3>Academic Letter & Timetable Studio</h3><p>Prepare U25 group correspondence and tutorial schedules with ABU green-and-white letterhead.</p></div><DocumentStudio onClose={onClose}/></div>}
     {notice&&<div className="academic-inline-notice" role="status">{notice}<button onClick={()=>setNotice('')}>Dismiss</button></div>}
    </main>
   </div>
  </div>
 </div>
}
export default AcademicWorkspace
