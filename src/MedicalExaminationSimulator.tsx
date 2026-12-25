import { useState } from 'react'
import { RotateCcw, ShieldCheck } from 'lucide-react'

const steps = [
  ['Introduction, identity and consent','Confirm identity, introduce yourself, explain the examination and obtain informed consent.'],
  ['Hand hygiene and privacy','Clean hands, provide privacy and position the person comfortably before beginning.'],
  ['General inspection','Observe general appearance, comfort, posture, speech and visible work of breathing.'],
  ['Vital signs','Measure and document pulse, respiratory rate, temperature, blood pressure and oxygen saturation using suitable equipment.'],
  ['Respiratory system','Practise the sequence of inspection, palpation, percussion and auscultation in a supervised skills setting.'],
  ['Cardiovascular system','Practise pulse assessment, peripheral perfusion and heart-sound examination in a structured sequence.'],
  ['Abdominal system','Practise inspection, auscultation, percussion and palpation while respecting comfort and consent.'],
  ['Summary and documentation','Summarise objective findings, document clearly and discuss concerns with a qualified supervisor.']
]
export default function MedicalExaminationSimulator(){
 const [done,setDone]=useState<number[]>([])
 const [active,setActive]=useState(0)
 return <section className="m3d-panel m3d-exam-simulator">
  <div className="m3d-panel-heading"><div><span>GUIDED CLINICAL SKILLS PRACTICE</span><h3>Human body examination simulator</h3><p>Practise a structured examination sequence using a fictional teaching case.</p></div><button onClick={()=>{setDone([]);setActive(0)}}><RotateCcw size={14}/> Reset case</button></div>
  <div className="m3d-exam-layout">
   <article className="m3d-exam-case"><span>SIMULATED ADULT CASE · NO REAL PATIENT</span><h3>Routine systems assessment</h3><p>A fictional adult attends a supervised teaching session. Use this case to practise sequence, communication and documentation.</p><div className="m3d-vitals">{[['Pulse','72 bpm'],['Respiratory rate','16 /min'],['Temperature','36.8 °C'],['SpO₂','98%*'],['Blood pressure','118/76*'],['Conscious state','Alert']].map(([k,v])=><div key={k}><small>{k}</small><b>{v}</b></div>)}</div><small>*Illustrative scenario values, not patient measurements or clinical reference ranges.</small></article>
   <div className="m3d-exam-steps"><b>EXAMINATION CHECKLIST · {done.length}/{steps.length} COMPLETE</b>{steps.map(([title],i)=><button key={title} className={done.includes(i)?'complete':''} onClick={()=>{setActive(i);setDone(v=>v.includes(i)?v.filter(x=>x!==i):[...v,i])}}><span>{done.includes(i)?'✓':String(i+1).padStart(2,'0')}</span>{title}</button>)}<div className="m3d-exam-feedback"><b>{steps[active][0]}</b><p>{steps[active][1]}</p><small>Educational feedback only. Real examination requires qualified supervision, consent, appropriate equipment and local clinical protocols.</small></div></div>
  </div>
  <div className="m3d-disclaimer"><ShieldCheck size={16}/> This simulator is for learning only. It does not train or authorise independent diagnosis or treatment.</div>
 </section>
}