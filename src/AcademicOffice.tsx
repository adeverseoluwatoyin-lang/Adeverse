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

export default function AcademicOffice({ onClose }: { onClose: () => void }) {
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
