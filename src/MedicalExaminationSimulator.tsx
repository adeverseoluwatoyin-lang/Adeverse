import { useMemo, useState } from 'react'
import { Activity, ClipboardCheck, RotateCcw, ShieldCheck } from 'lucide-react'
import { printElement } from './lib/printDocument'

type CaseKey = 'routine' | 'respiratory' | 'cardiovascular'
const cases: Record<CaseKey,{title:string;description:string;vitals:[string,string][];focus:string[]}> = {
 routine:{title:'Routine systems assessment',description:'A fictional adult attends a supervised teaching session for a general systems review.',vitals:[['Pulse','72 bpm'],['Respiratory rate','16 /min'],['Temperature','36.8 °C'],['SpO₂','98%'],['Blood pressure','118/76 mmHg'],['Conscious state','Alert']],focus:['General appearance','Respiratory system','Cardiovascular system','Abdominal system','Peripheral observations']},
 respiratory:{title:'Respiratory teaching scenario',description:'A fictional learner case designed to practise respiratory history prompts and a systematic examination sequence.',vitals:[['Pulse','96 bpm'],['Respiratory rate','22 /min'],['Temperature','37.7 °C'],['SpO₂','95%'],['Blood pressure','124/80 mmHg'],['Conscious state','Alert']],focus:['Work of breathing','Chest inspection','Chest expansion','Percussion sequence','Auscultation sequence']},
 cardiovascular:{title:'Cardiovascular teaching scenario',description:'A fictional case for practising a structured cardiovascular examination and objective documentation.',vitals:[['Pulse','88 bpm'],['Respiratory rate','17 /min'],['Temperature','36.9 °C'],['SpO₂','97%'],['Blood pressure','132/84 mmHg'],['Conscious state','Alert']],focus:['Pulse and rhythm','Peripheral perfusion','Neck and venous observation','Precordial inspection','Heart-sound sequence']}
}
const steps = [
 ['Introduction, identity and consent','Confirm identity using the approved local process, introduce yourself, explain the purpose and obtain informed consent. Ask about comfort, communication needs and a chaperone where appropriate.'],
 ['Hand hygiene, privacy and preparation','Perform hand hygiene, provide privacy, explain each step before proceeding and ensure appropriate positioning and exposure with dignity.'],
 ['General inspection','Observe general appearance, posture, mobility, speech, comfort and visible work of breathing. Describe only objective observations.'],
 ['Vital signs and observations','Use appropriate, maintained equipment and local protocols to measure and document pulse, respiratory rate, temperature, blood pressure and oxygen saturation.'],
 ['Respiratory examination sequence','Practise inspection, palpation, percussion and auscultation in order, comparing corresponding areas and explaining each action.'],
 ['Cardiovascular examination sequence','Practise pulse assessment, peripheral perfusion and a structured precordial examination in a supervised skills setting.'],
 ['Abdominal examination sequence','Practise inspection, auscultation, percussion and palpation while checking comfort and stopping if the simulated person requests.'],
 ['Summary, escalation and documentation','Summarise objective findings, identify missing information, document clearly and discuss concerns with a qualified supervisor.']
]
const prompts=['What is the person’s main concern and what matters most to them?','When did the concern begin, and how has it changed?','What associated symptoms and relevant history should be explored?','What medicines, allergies and relevant background should be documented?']
export default function MedicalExaminationSimulator(){
 const [caseKey,setCaseKey]=useState<CaseKey>('routine')
 const [done,setDone]=useState<number[]>([])
 const [active,setActive]=useState(0)
 const [observations,setObservations]=useState<string[]>([])
 const [history,setHistory]=useState<Record<number,string>>({})
 const [summary,setSummary]=useState('')
 const current=cases[caseKey]
 const progress=Math.round(done.length/steps.length*100)
 const completion=useMemo(()=>done.length===steps.length,[done])
 const toggle=(i:number)=>setDone(v=>v.includes(i)?v.filter(x=>x!==i):[...v,i])
 const reset=()=>{setDone([]);setActive(0);setObservations([]);setHistory({});setSummary('')}
 const printSummary=()=>{const target=document.querySelector('.m3d-exam-simulator') as HTMLElement | null;void printElement(target,'Medical Examination Study Summary').catch((error:Error)=>window.alert(error.message))}
 return <section className="m3d-panel m3d-exam-simulator">
  <div className="m3d-panel-heading"><div><span>GUIDED CLINICAL SKILLS PRACTICE</span><h3>Human body examination simulator</h3><p>Practise communication, sequence, observation and documentation with fictional teaching cases.</p></div><button onClick={reset}><RotateCcw size={14}/> Reset case</button></div>
  <div className="m3d-exam-case-picker">{(Object.keys(cases) as CaseKey[]).map(key=><button key={key} className={caseKey===key?'active':''} onClick={()=>{setCaseKey(key);reset()}}>{cases[key].title}</button>)}</div>
  <div className="m3d-exam-layout">
   <article className="m3d-exam-case"><span>SIMULATED ADULT CASE · NO REAL PATIENT</span><h3>{current.title}</h3><p>{current.description}</p><div className="m3d-vitals">{current.vitals.map(([k,v])=><div key={k}><small>{k}</small><b>{v}</b></div>)}</div><small>All values are fictional scenario data, not patient measurements, diagnostic criteria or treatment targets.</small><div className="m3d-exam-focus"><b>CASE FOCUS</b>{current.focus.map(x=><span key={x}>{x}</span>)}</div></article>
   <div className="m3d-exam-steps"><div className="m3d-exam-progress"><b>EXAMINATION CHECKLIST</b><strong>{done.length}/{steps.length} · {progress}%</strong><i><span style={{width:progress+'%'}}/></i></div>{steps.map(([title],i)=><div className={'m3d-exam-step-row '+(done.includes(i)?'complete':'')+(active===i?' selected':'')} key={title}><button onClick={()=>setActive(i)}><span>{done.includes(i)?'✓':String(i+1).padStart(2,'0')}</span>{title}</button><input aria-label={'Mark '+title+' complete'} type="checkbox" checked={done.includes(i)} onChange={()=>toggle(i)}/></div>)}<div className="m3d-exam-feedback"><b>{steps[active][0]}</b><p>{steps[active][1]}</p><button onClick={()=>toggle(active)}>{done.includes(active)?'Mark as not complete':'Mark step complete'}</button><div className="m3d-exam-nav"><button disabled={active===0} onClick={()=>setActive(v=>v-1)}>Previous</button><button disabled={active===steps.length-1} onClick={()=>setActive(v=>v+1)}>Next step →</button></div></div></div>
  </div>
  <div className="m3d-exam-documentation">
   <div><span>COMMUNICATION PRACTICE</span><h4>History-taking prompts</h4><p>Use open questions first, listen without interruption and clarify the person’s own account.</p></div>
   {prompts.map((p,i)=><label key={p}>{p}<textarea rows={2} value={history[i]||''} onChange={e=>setHistory(v=>({...v,[i]:e.target.value}))} placeholder="Practice note — do not enter real patient information"/></label>)}
   <label>Objective learning observations<textarea rows={3} value={summary} onChange={e=>setSummary(e.target.value)} placeholder="Record fictional observations, what you would document, and what needs supervisor review."/></label>
   <div className="m3d-exam-observation-options"><b>Learning checkpoints</b>{['Consent and dignity maintained','Hand hygiene completed','Findings described objectively','Limitations acknowledged','Supervisor review identified'].map(x=><label key={x}><input type="checkbox" checked={observations.includes(x)} onChange={()=>setObservations(v=>v.includes(x)?v.filter(a=>a!==x):[...v,x])}/>{x}</label>)}</div>
   <div className="m3d-exam-completion"><div><ClipboardCheck size={20}/><span>{completion?'Checklist complete — review your notes before finishing.':`${steps.length-done.length} checklist steps remaining`}</span></div><button onClick={printSummary}><Activity size={14}/> Print study summary</button></div>
  </div>
  <div className="m3d-disclaimer"><ShieldCheck size={16}/> Education only. This simulator does not diagnose, prescribe or authorise independent clinical practice. Real examination requires qualified supervision, consent, appropriate equipment and local clinical protocols. Never enter identifiable patient information.</div>
 </section>
}
