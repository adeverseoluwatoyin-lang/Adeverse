import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Bolt, Clock3, RotateCcw, Sparkles, Target, Trophy, Zap } from 'lucide-react'

type Phase='ready'|'waiting'|'go'|'result'|'false-start'|'finished'
const ROUNDS=5
export default function SpeedTapArena({onBack}:{onBack:()=>void}){
 const [phase,setPhase]=useState<Phase>('ready')
 const [round,setRound]=useState(1)
 const [times,setTimes]=useState<number[]>([])
 const [reaction,setReaction]=useState<number|null>(null)
 const [best,setBest]=useState<number|null>(()=>{try{const n=Number(localStorage.getItem('adeverse-speedtap-best'));return n>0?n:null}catch{return null}})
 const [countdown,setCountdown]=useState(0)
 const startAt=useRef(0)
 const timer=useRef<number|undefined>(undefined)
 const phaseRef=useRef<Phase>('ready')
 const set=(next:Phase)=>{phaseRef.current=next;setPhase(next)}
 const average=times.length?Math.round(times.reduce((a,b)=>a+b,0)/times.length):0
 const scoreLabel=(n:number)=>n<180?'Lightning fast':n<240?'Excellent reflexes':n<300?'Sharp reaction':n<380?'Getting warmed up':'Keep practising'
 function clearTimer(){if(timer.current!==undefined){window.clearTimeout(timer.current);timer.current=undefined}}
 function begin(){
  clearTimer();setTimes([]);setReaction(null);setRound(1);setCountdown(0);set('waiting')
  const delay=1400+Math.floor(Math.random()*2600)
  timer.current=window.setTimeout(()=>{startAt.current=performance.now();set('go')},delay)
 }
 function tap(){
  if(phaseRef.current==='waiting'){clearTimer();set('false-start');return}
  if(phaseRef.current==='go'){
   const ms=Math.round(performance.now()-startAt.current);setReaction(ms);setTimes(old=>[...old,ms]);set('result')
  }
 }
 function nextRound(){
  if(round>=ROUNDS){
   const all=[...times];const avg=Math.round(all.reduce((a,b)=>a+b,0)/Math.max(1,all.length))
   setBest(old=>{const value=old===null?avg:Math.min(old,avg);try{localStorage.setItem('adeverse-speedtap-best',String(value))}catch{};return value})
   set('finished');return
  }
  setRound(n=>n+1);setReaction(null);set('waiting')
  const delay=1400+Math.floor(Math.random()*2600)
  timer.current=window.setTimeout(()=>{startAt.current=performance.now();set('go')},delay)
 }
 function restart(){clearTimer();setTimes([]);setReaction(null);setRound(1);set('ready')}
 useEffect(()=>{const handler=(event:KeyboardEvent)=>{if(event.code==='Space'&&!event.repeat){event.preventDefault();if(phaseRef.current==='ready')begin();else if(phaseRef.current==='result')nextRound();else tap()}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler)},[times,round])
 useEffect(()=>()=>clearTimer(),[])
 const prompt=phase==='ready'?'Ready to test your reflexes?':phase==='waiting'?'Wait for the green signal…':phase==='go'?'TAP NOW!':phase==='false-start'?'Too early!':phase==='result'?'Reaction recorded':phase==='finished'?'Session complete':''
 return <section className="speedtap-arena">
  <header className="speedtap-head"><button onClick={onBack} aria-label="Back to games"><ArrowLeft size={18}/></button><div><span>ADEVERSE · REFLEX LAB</span><h1>Speed Tap</h1></div><div className="speedtap-best"><Trophy size={16}/><b>{best===null?'—':best+' ms'}</b><small>BEST AVG</small></div></header>
  <div className="speedtap-intro"><div><span>FOCUS · TIMING · REACTION</span><h2>How quick are your instincts?</h2><p>Five rounds. Wait for the green signal, then tap as fast as you can. Tapping early resets the round.</p></div><div className="speedtap-round"><b>{Math.min(round,ROUNDS)}<small> / {ROUNDS}</small></b><span>ROUND</span></div></div>
  <div className="speedtap-progress">{Array.from({length:ROUNDS},(_,i)=><i key={i} className={i<times.length?'done':i===round-1&&phase!=='ready'?'current':''}/>)}</div>
  <button className={'speedtap-target '+phase} onClick={()=>{if(phase==='ready')begin();else if(phase==='result')nextRound();else if(phase==='false-start')begin();else if(phase==='finished')restart();else tap()}} disabled={phase==='finished'}>
   <span className="speedtap-target-icon">{phase==='go'?<Zap size={48} fill="currentColor"/>:phase==='waiting'?<Clock3 size={46}/>:phase==='false-start'?<Bolt size={46}/>:phase==='result'?<Target size={46}/>:phase==='finished'?<Trophy size={48}/>:<Zap size={48}/>}</span>
   <strong>{prompt}</strong>
   <small>{phase==='ready'?'TAP TO START':phase==='waiting'?'DON’T TAP YET':phase==='go'?'TAP THE SCREEN':phase==='result'?'TAP FOR NEXT ROUND':phase==='false-start'?'TAP TO TRY AGAIN':phase==='finished'?'SESSION COMPLETE':' '}</small>
  </button>
  <div className="speedtap-feedback" aria-live="polite">{phase==='result'&&reaction!==null?<><strong>{reaction} <small>ms</small></strong><span>{scoreLabel(reaction)}</span></>:phase==='false-start'?<span>Patience! Wait until the screen turns green before tapping.</span>:phase==='finished'?<><strong>{average} <small>ms average</small></strong><span>{scoreLabel(average)} · {times.length} successful rounds</span></>:<span>{phase==='waiting'?'The signal appears after a random delay.':phase==='go'?'React now — every millisecond counts.':'Your average across five rounds becomes your session score.'}</span>}</div>
  <div className="speedtap-stats"><article><span>LAST RESULT</span><b>{reaction===null?'—':reaction+' ms'}</b></article><article><span>SESSION AVERAGE</span><b>{times.length?average+' ms':'—'}</b></article><article><span>ROUNDS CLEARED</span><b>{times.length} / {ROUNDS}</b></article></div>
  <div className="speedtap-actions"><button onClick={restart}><RotateCcw size={15}/>Restart</button><span><Sparkles size={14}/>Tip: use the spacebar on a keyboard.</span></div>
 </section>
}
