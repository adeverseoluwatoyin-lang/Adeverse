import {useEffect,useState} from 'react'
import {supabase} from './lib/supabase'
import './video-editing-studio.css'
type Props={clip:any;currentTime:number;onSaved:(settings:any)=>void}
const db:any=supabase
export function getVisualStyle(clip:any,currentTime:number){
 const v=clip?.visual_settings||{},g=v.grade||{},duration=Math.max(.01,(clip?.source_out_seconds??clip?.source_in_seconds+5)-clip?.source_in_seconds),t=Math.max(0,currentTime-(clip?.position_seconds||0))
 const frames=Array.isArray(v.keyframes)?v.keyframes:[]
 let scale=Number(v.scale??100),opacity=Number(v.opacity??100),rotation=Number(v.rotation||0)
 if(frames.length){
  const before=[...frames].filter((x:any)=>x.time<=t).sort((a:any,b:any)=>b.time-a.time)[0],after=[...frames].filter((x:any)=>x.time>t).sort((a:any,b:any)=>a.time-b.time)[0]
  if(before&&after){const p=Math.max(0,Math.min(1,(t-before.time)/Math.max(.001,after.time-before.time)));scale=before.scale+(after.scale-before.scale)*p;opacity=before.opacity+(after.opacity-before.opacity)*p;rotation=before.rotation+(after.rotation-before.rotation)*p}
  else if(before){scale=before.scale;opacity=before.opacity;rotation=before.rotation}
  else if(after){scale=after.scale;opacity=after.opacity;rotation=after.rotation}
 }
 const temp=Number(g.temperature||0),filters=['brightness('+(1+Number(g.exposure||0)/100)+')','contrast('+(g.contrast??100)+'%)','saturate('+(g.saturation??100)+'%)','blur('+(g.blur||0)+'px)','sepia('+(Math.abs(temp)/500)+')','hue-rotate('+(temp<0?temp*.12:temp*.04)+'deg)']
 const look=g.look||'none'
 if(look==='mono')filters.push('grayscale(1)')
 if(look==='vintage')filters.push('sepia(.35)')
 if(look==='warm')filters.push('sepia(.22)')
 if(look==='cool')filters.push('hue-rotate(12deg)')
 if(look==='dramatic'||look==='cinema')filters.push('contrast(1.2)')
 let transition=1,kind=v.transitionIn||'none',out=v.transitionOut||'none'
 const d=.8
 if(t<d&&kind!=='none'){const p=Math.max(0,t/d);transition=p;if(kind==='zoom')scale*=.85+p*.15}
 if(t>duration-d&&out!=='none'){const p=Math.max(0,(duration-t)/d);transition=Math.min(transition,p);if(out==='zoom')scale*=.85+Math.max(0,1-p)*.15}
 const activeTransition=t<d?kind:out
 const wipe=activeTransition==='wipe-left'||activeTransition==='wipe-right'?'inset(0 '+(activeTransition==='wipe-left'?100*(1-transition):0)+'% 0 '+(activeTransition==='wipe-right'?100*(1-transition):0)+'%)':undefined
 return {filter:filters.join(' '),opacity:Math.max(0,Math.min(1,opacity/100*transition)),scale:scale/100,rotation,transitionProgress:transition,wipeProgress:transition,wipeDirection:activeTransition==='wipe-left'?'left':activeTransition==='wipe-right'?'right':undefined,transform:'scale('+(scale/100)+') rotate('+rotation+'deg)',clipPath:wipe,cssTransition:'filter .2s ease,opacity .08s linear,transform .08s linear'}
}
export function VisualPreview({clip}:{clip:any}){
 const v=clip?.visual_settings||{}
 if(!v.title)return null
 const animation=v.titleAnimation==='rise'?'veTitleRise 1s ease both':v.titleAnimation==='pop'?'veTitlePop .55s ease both':v.titleAnimation==='type'?'veTitleType .8s steps(18,end) both':'none'
 return <div className="ve-title-overlay" style={{fontSize:(v.titleSize||32)+'px',color:v.titleColor||'#fff',textAlign:v.titleAlign||'center',animation}}>{v.title}</div>
}
export default function VideoVisualTools({clip,currentTime,onSaved}:Props){
 const [settings,setSettings]=useState<any>(clip?.visual_settings||{})
 const [busy,setBusy]=useState(false)
 useEffect(()=>setSettings(clip?.visual_settings||{}),[clip?.id,clip?.visual_settings])
 function patch(key:string,value:any){setSettings((old:any)=>({...old,[key]:value}))}
 function grade(key:string,value:any){setSettings((old:any)=>({...old,grade:{...(old.grade||{}),[key]:value}}))}
 async function save(){
  if(!clip)return
  setBusy(true)
  const {error}=await db.from('video_timeline_items').update({visual_settings:settings}).eq('id',clip.id)
  if(error)alert(error.message);else onSaved(settings)
  setBusy(false)
 }
 function keyframe(){
  const frames=Array.isArray(settings.keyframes)?settings.keyframes:[]
  const time=Math.max(0,Number((currentTime-clip.position_seconds).toFixed(3)))
  const frame={time,scale:Number(settings.scale??100),opacity:Number(settings.opacity??100),rotation:Number(settings.rotation??0)}
  patch('keyframes',[...frames.filter((x:any)=>Math.abs(Number(x.time)-time)>.02),frame].sort((a:any,b:any)=>a.time-b.time))
 }
 if(!clip)return <article className="ve-visual-tools"><b>Visual Studio</b><p>Select a video or overlay clip to edit titles, transitions, keyframes and colour.</p></article>
 const g=settings.grade||{}
 return <article className="ve-visual-tools">
  <b>Motion Titles & Graphics</b>
  {clip.track_type==='overlay'?<><input value={settings.title||''} maxLength={120} placeholder="Write your title or lower third…" onChange={e=>patch('title',e.target.value)}/><div className="ve-visual-row"><label>Size<input type="range" min="14" max="80" value={settings.titleSize||32} onChange={e=>patch('titleSize',Number(e.target.value))}/></label><label>Colour<input type="color" value={settings.titleColor||'#ffffff'} onChange={e=>patch('titleColor',e.target.value)}/></label></div><label>Alignment<select value={settings.titleAlign||'center'} onChange={e=>patch('titleAlign',e.target.value)}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label><label>Entrance animation<select value={settings.titleAnimation||'none'} onChange={e=>patch('titleAnimation',e.target.value)}><option value="none">None</option><option value="rise">Rise</option><option value="pop">Pop</option><option value="type">Typewriter</option></select></label></>:<p>To create a title, add an image or overlay clip to the TEXT / OVERLAY lane and select it.</p>}
  <b>Clip transitions</b><div className="ve-visual-row"><label>In<select value={settings.transitionIn||'none'} onChange={e=>patch('transitionIn',e.target.value)}><option value="none">None</option><option value="fade">Fade</option><option value="dissolve">Dissolve</option><option value="wipe-left">Wipe left</option><option value="wipe-right">Wipe right</option><option value="zoom">Zoom</option></select></label><label>Out<select value={settings.transitionOut||'none'} onChange={e=>patch('transitionOut',e.target.value)}><option value="none">None</option><option value="fade">Fade</option><option value="dissolve">Dissolve</option><option value="wipe-left">Wipe left</option><option value="wipe-right">Wipe right</option><option value="zoom">Zoom</option></select></label></div>
  <b>Keyframe animation</b><div className="ve-visual-row"><label>Scale {settings.scale??100}%<input type="range" min="10" max="300" value={settings.scale??100} onChange={e=>patch('scale',Number(e.target.value))}/></label><label>Opacity {settings.opacity??100}%<input type="range" min="0" max="100" value={settings.opacity??100} onChange={e=>patch('opacity',Number(e.target.value))}/></label></div><label>Rotation {settings.rotation??0}°<input type="range" min="-180" max="180" value={settings.rotation??0} onChange={e=>patch('rotation',Number(e.target.value))}/></label><button onClick={keyframe}>＋ Add keyframe at playhead</button><small>{(settings.keyframes||[]).length} keyframes saved in this clip's settings. Keyframes interpolate between saved points and are included in browser video export.</small>
  <b>Colour grading & looks</b>
  {[['exposure','Exposure',-100,100,0],['contrast','Contrast',50,200,100],['saturation','Saturation',0,200,100],['temperature','Temperature',-100,100,0],['blur','Soft focus',0,12,0]].map(([key,label,min,max,def]:any)=><label key={key}>{label} · {g[key]??def}<input type="range" min={min} max={max} value={g[key]??def} onChange={e=>grade(key,Number(e.target.value))}/></label>)}
  <label>Creative look<select value={g.look||'none'} onChange={e=>grade('look',e.target.value)}><option value="none">Neutral</option><option value="cinema">Cinematic</option><option value="vintage">Vintage</option><option value="mono">Monochrome</option><option value="warm">Warm</option><option value="cool">Cool</option><option value="dramatic">Dramatic</option></select></label>
  <button disabled={busy} onClick={()=>void save()}>{busy?'Saving…':'Save visual settings'}</button>
 </article>
}
