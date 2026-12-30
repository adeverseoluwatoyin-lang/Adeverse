import { useEffect, useState } from 'react'
import { Compass, Wind, RefreshCw, CheckCircle2, Sparkles, Play, Pause, History, Trash2 } from 'lucide-react'
import './recreation-centre.css'
const activities=[
{title:'Take a short walk',detail:'Step away from the screen and move for five minutes.',time:'5 min'},
{title:'Drink a glass of water',detail:'Pause, hydrate and give yourself a proper reset.',time:'2 min'},
{title:'Stretch your shoulders',detail:'Gently roll your shoulders and stretch your neck without forcing it.',time:'3 min'},
{title:'Tidy one small space',detail:'Choose one desk, shelf or corner. Stop when that small area is clear.',time:'5 min'},
{title:'Listen to one favourite song',detail:'Give the song your full attention. No scrolling while it plays.',time:'4 min'},
{title:'Write three things on your mind',detail:'Move the thoughts out of your head and onto paper.',time:'3 min'},
{title:'Look outside',detail:'Rest your eyes and notice the sky, trees or movement around you.',time:'2 min'},
{title:'Send someone encouragement',detail:'Share a sincere message of appreciation or support.',time:'2 min'},
{title:'Read a few pages',detail:'Pick up a book and enjoy a short, quiet reading break.',time:'5 min'},
{title:'Organise tomorrow',detail:'Write down the one most important task for your next day.',time:'3 min'},
{title:'Take a screen break',detail:'Put your phone down and sit quietly for a moment.',time:'5 min'},
{title:'Enjoy a mindful moment',detail:'Notice your breathing and the sounds around you without rushing.',time:'2 min'},
]
const phases=[{name:'Breathe in',duration:4,instruction:'Gently draw your breath in.'},{name:'Hold',duration:4,instruction:'Pause comfortably. Do not strain.'},{name:'Breathe out',duration:6,instruction:'Slowly release your breath.'}]\ntype BreakRecord={id:string;title:string;completedAt:string;duration:string}
export default function RecreationCentre(){
 const [active,setActive]=useState(false),[elapsed,setElapsed]=useState(0),[done,setDone]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem('adeverse-recreation-completed')||'[]')}catch{return []}}),[activity,setActivity]=useState(activities[0]),[history,setHistory]=useState<BreakRecord[]>(()=>{try{return JSON.parse(localStorage.getItem('adeverse-recreation-history')||'[]')}catch{return []}})
 useEffect(()=>{if(!active)return;const id=window.setInterval(()=>setElapsed(v=>{if(v>=69){setActive(false);return 70}return v+1}),1000);return()=>window.clearInterval(id)},[active])
 useEffect(()=>{try{localStorage.setItem('adeverse-recreation-completed',JSON.stringify(done));localStorage.setItem('adeverse-recreation-history',JSON.stringify(history))}catch{}},[done,history])
 const cycle= Math.floor(elapsed/14),within=elapsed%14
 const phase=within<4?phases[0]:within<8?phases[1]:phases[2]
 const remaining=within<4?4-within:within<8?8-within:14-within
 const progress=Math.min(100,elapsed/70*100)
 const phaseClass=phase.name==='Breathe in'?'inhale':phase.name==='Hold'?'hold':'exhale'
 const nextActivity=()=>{const options=activities.filter(x=>x.title!==activity.title);setActivity(options[Math.floor(Math.random()*options.length)])}
 function reset(){setActive(false);setElapsed(0)}
 function markDone(){setDone(old=>old.includes(activity.title)?old:[...old,activity.title]);setHistory(old=>[{id:crypto.randomUUID(),title:activity.title,completedAt:new Date().toISOString(),duration:activity.time},...old].slice(0,100));nextActivity()}
 return <section className="recreation-centre"><header className="recreation-hero"><div><span>ADEVERSE · REST · PLAY · RECHARGE</span><h1>Recreation Centre</h1><p>Small intentional breaks, guided breathing and gentle activities to help you step away from the screen.</p></div><Compass size={48}/></header>
  <div className="recreation-grid"><section className="recreation-panel breathing-panel"><div className="recreation-panel-head"><div><span>ONE-MINUTE RESET</span><h2>Guided breathing</h2></div><Wind size={20}/></div><div className={'breathing-orb '+phaseClass+(active?' active':'')}><div><strong>{active?phase.name:'Ready?'}</strong><small>{active?phase.instruction:'Start a gentle breathing cycle.'}</small><b>{active?remaining+'s':'1:10'}</b></div></div><div className="breathing-progress"><i style={{width:progress+'%'}}/></div><div className="breathing-meta"><span>ROUND {Math.min(5,cycle+1)} OF 5</span><span>{Math.floor(elapsed/60)}:{String(elapsed%60).padStart(2,'0')} / 1:10</span></div><div className="breathing-actions">{active?<button onClick={()=>setActive(false)}><Pause size={15}/> Pause</button>:<button onClick={()=>{if(elapsed>=70)setElapsed(0);setActive(true)}}><Play size={15}/> {elapsed>0&&elapsed<70?'Resume':'Start reset'}</button>}<button onClick={reset}><RefreshCw size={15}/> Restart</button></div><p className="recreation-note">Keep the breath comfortable. Stop if you feel dizzy or uncomfortable; return to normal breathing.</p></section>
  <section className="recreation-panel activity-panel"><div className="recreation-panel-head"><div><span>TAKE A MOMENT</span><h2>Small break idea</h2></div><Sparkles size={20}/></div><div className="activity-card"><span>{activity.time.toUpperCase()} · GENTLE RESET</span><h3>{activity.title}</h3><p>{activity.detail}</p><div className="activity-actions"><button onClick={nextActivity}><RefreshCw size={15}/> Another idea</button><button onClick={markDone}><CheckCircle2 size={15}/> Done</button></div></div><div className="recreation-completed"><strong>{done.length}</strong><span>BREAK IDEAS COMPLETED</span></div></section></div>
  <section className="recreation-panel recreation-list"><div className="recreation-panel-head"><div><span>YOUR RESET ROUTINE</span><h2>Choose a gentle activity</h2></div><small>{activities.length} IDEAS</small></div><div className="recreation-activity-grid">{activities.map(item=><button key={item.title} className={done.includes(item.title)?'completed':''} onClick={()=>setActivity(item)}><span>{done.includes(item.title)?'✓':item.time}</span><strong>{item.title}</strong><small>{item.detail}</small></button>)}</div></section>
  <section className="recreation-panel recreation-history"><div className="recreation-panel-head"><div><span>YOUR PERSONAL PROGRESS</span><h2><History size={17}/> Recent break history</h2></div><button type="button" onClick={()=>setHistory([])} disabled={!history.length}><Trash2 size={14}/> Clear history</button></div>{history.length?<div className="recreation-history-list">{history.slice(0,10).map(record=><article key={record.id}><div><strong>{record.title}</strong><small>{new Date(record.completedAt).toLocaleString()}</small></div><span>{record.duration}</span></article>)}</div>:<p className="recreation-history-empty">Completed break ideas will appear here with their date and time.</p>}</section>
  <p className="recreation-disclaimer">Recreation tools are for general breaks and relaxation, not medical treatment or mental-health care. Completion history is stored locally on this device.</p>
 </section>
}
