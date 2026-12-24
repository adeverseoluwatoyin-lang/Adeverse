import './video-editing-ai-assistant.css'
import { useState } from 'react'
import type { FormEvent } from 'react'
import { Bot, Check, LoaderCircle, Send, Sparkles } from 'lucide-react'
import { supabase } from './lib/supabase'
type Clip = { id:string; asset_id:string; track_type:string; track_number:number; position_seconds:number; source_in_seconds:number; source_out_seconds:number|null; title:string; volume?:number; fade_in_seconds?:number; fade_out_seconds?:number; playback_rate?:number; visual_settings?:any }
type Asset = { id:string; title:string; mime_type:string; duration_seconds:number|null }
type Action = { type:'update_clip'|'delete_clip'|'add_title'; clip_id:string; reason?:string; patch?:Record<string,unknown>; title?:string; titleColor?:string; titleSize?:number; titleAlign?:string }
function parseReply(raw:string):{message:string;actions:Action[]}|null {
 const tick=String.fromCharCode(96), cleaned=raw.split(tick.repeat(3)).join('').trim()
 const start=cleaned.indexOf('{'),end=cleaned.lastIndexOf('}')
 if(start<0||end<=start)return null
 try { const data=JSON.parse(cleaned.slice(start,end+1)); if(typeof data.message!=='string'||!Array.isArray(data.actions))return null
 return {message:data.message,actions:data.actions.filter((a:any)=>a&&['update_clip','delete_clip','add_title'].includes(a.type)&&typeof a.clip_id==='string').slice(0,20)} } catch{return null}
}
export default function VideoEditingAIAssistant({projectId,userId,clips,assets,onChanged,onStatus}:{projectId:string;userId:string;clips:Clip[];assets:Asset[];onChanged:()=>void;onStatus:(s:string)=>void}){
 const [open,setOpen]=useState(false),[draft,setDraft]=useState(''),[busy,setBusy]=useState(false),[answer,setAnswer]=useState(''),[pending,setPending]=useState<Action[]>([]),[notice,setNotice]=useState('')
 async function ask(e?:FormEvent){
  e?.preventDefault();const instruction=draft.trim();if(!instruction||busy)return
  if(!projectId||!userId){setNotice('Open a project before using the AI editor.');return}
  if(!supabase){setNotice('Supabase is not configured.');return}
  const {data,error}=await supabase.auth.getSession(),token=data.session?.access_token
  if(error||!token){setNotice('Your ADEVERSE session has expired. Sign in again.');return}
  setBusy(true);setNotice('');setPending([]);setAnswer('');setDraft('')
  const context={project_id:projectId,clips:clips.map(c=>({id:c.id,title:c.title,track_type:c.track_type,track_number:c.track_number,position_seconds:c.position_seconds,source_in_seconds:c.source_in_seconds,source_out_seconds:c.source_out_seconds,volume:c.volume,fade_in_seconds:c.fade_in_seconds,fade_out_seconds:c.fade_out_seconds,playback_rate:c.playback_rate,visual_settings:c.visual_settings,asset:assets.find(a=>a.id===c.asset_id)?.title||'Unknown media'})),assets:assets.map(a=>({id:a.id,title:a.title,mime_type:a.mime_type,duration_seconds:a.duration_seconds}))}
  const instructions='You are ADEVERSE practical AI video editor. Analyse the user instruction and actual project timeline. Respond ONLY valid JSON: {"message":"brief explanation","actions":[...]}. Never invent clip IDs. Allowed actions: {"type":"update_clip","clip_id":"...","patch":{"position_seconds":number,"source_in_seconds":number,"source_out_seconds":number|null,"volume":number,"fade_in_seconds":number,"fade_out_seconds":number,"playback_rate":number},"reason":"..."}, {"type":"delete_clip","clip_id":"...","reason":"..."}, {"type":"add_title","clip_id":"...","title":"...","titleColor":"#ffffff","titleSize":32,"titleAlign":"center","reason":"..."}. Do not claim edits are applied or video rendered. Keep source In/Out valid. Position/fades nonnegative; playback rate 0.25-4; volume 0-2. For vague requests ask a question and return actions []. Be honest about unsupported features. Max 20 actions.'
  try{
   const response=await fetch(import.meta.env.VITE_SUPABASE_URL+'/functions/v1/adeverse-ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({assistant_key:'video',conversation_id:null,message:instructions+'\n\nPROJECT CONTEXT:\n'+JSON.stringify(context)+'\n\nUSER INSTRUCTION:\n'+instruction})})
   if(!response.ok){const p=await response.json().catch(()=>({}));throw new Error(p?.error||'AI request failed ('+response.status+').')}
   if(!response.body)throw new Error('AI response stream is unavailable.')
   const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',raw='',receivedDone=false
   const consume=(line:string)=>{if(!line.trim())return;const packet=JSON.parse(line);if(packet.type==='delta'&&typeof packet.text==='string')raw+=packet.text;if(packet.type==='error')throw new Error(packet.error||'AI request failed.');if(packet.type==='done'){receivedDone=true;if(typeof packet.answer==='string')raw=packet.answer}}
   while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const lines=buffer.split('\\n');buffer=lines.pop()||'';for(const line of lines)consume(line)}
   buffer+=decoder.decode();if(buffer.trim())consume(buffer)
   if(!receivedDone)throw new Error('The AI response stream ended unexpectedly. Please retry.')
   const parsed=parseReply(raw);if(!parsed){setAnswer(raw||'The AI returned an empty response. Please try again.');return}
   setAnswer(parsed.message);setPending(parsed.actions)
  }catch(err){setNotice(err instanceof Error?err.message:'AI editing request failed.')}finally{setBusy(false)}
 }
 async function apply(){
  if(!pending.length||!supabase)return
  setBusy(true);setNotice('')
  try{
   for(const action of pending){
    const clip=clips.find(c=>c.id===action.clip_id);if(!clip)throw new Error('A referenced clip no longer exists. Refresh and ask again.')
    if(action.type==='delete_clip'){
     const {error}=await supabase.from('video_timeline_items').delete().eq('id',clip.id).eq('project_id',projectId);if(error)throw error
    }else if(action.type==='update_clip'){
     const allowed=['position_seconds','source_in_seconds','source_out_seconds','volume','fade_in_seconds','fade_out_seconds','playback_rate'],patch:any={}
     for(const [key,value] of Object.entries(action.patch||{}))if(allowed.includes(key)&&(typeof value==='number'||(key==='source_out_seconds'&&value===null)))patch[key]=value
     if(!Object.keys(patch).length)continue
     if(['position_seconds','source_in_seconds','fade_in_seconds','fade_out_seconds'].some(k=>typeof patch[k]==='number'&&patch[k]<0))throw new Error('AI proposed a negative time value.')
     if(typeof patch.playback_rate==='number'&&(patch.playback_rate<.25||patch.playback_rate>4))throw new Error('Playback rate must be 0.25× to 4×.')
     if(typeof patch.volume==='number'&&(patch.volume<0||patch.volume>2))throw new Error('Volume must be 0 to 2.')
     const nextIn=patch.source_in_seconds??clip.source_in_seconds,nextOut=patch.source_out_seconds===undefined?clip.source_out_seconds:patch.source_out_seconds
     if(nextOut!==null&&nextOut!==undefined&&nextOut<=nextIn)throw new Error('AI proposed an invalid trim range.')
     const {error}=await supabase.from('video_timeline_items').update(patch).eq('id',clip.id).eq('project_id',projectId);if(error)throw error
    }else if(action.type==='add_title'){
     const visual={...(clip.visual_settings||{}),title:String(action.title||'').slice(0,120),titleColor:/^#[0-9a-f]{6}$/i.test(action.titleColor||'')?action.titleColor:'#ffffff',titleSize:Math.max(14,Math.min(100,Number(action.titleSize)||32)),titleAlign:['left','center','right'].includes(action.titleAlign||'')?action.titleAlign:'center'}
     const {error}=await supabase.from('video_timeline_items').update({visual_settings:visual}).eq('id',clip.id).eq('project_id',projectId);if(error)throw error
    }
   }
   const count=pending.length;setPending([]);setNotice('Approved edits saved to the timeline.');onStatus('AI Editor applied '+count+' approved timeline change(s).');onChanged()
  }catch(err){setNotice(err instanceof Error?err.message:'Some edits could not be applied.');onChanged()}finally{setBusy(false)}
 }
 return <section className="ve-ai-editor"><div className="ve-ai-editor-head"><div className="ve-ai-mark"><Sparkles size={18}/></div><div><h3>AI Video Editing Assistant</h3><p>Describe the edit. Review proposed timeline changes before applying.</p></div><button className="ve-ai-toggle" onClick={()=>setOpen(v=>!v)}>{open?'Close assistant':'Open assistant'}</button></div>
 {open&&<div className="ve-ai-editor-body"><div className="ve-ai-context"><span>{clips.length} timeline clips</span><span>{assets.length} media assets</span><span>Project-aware editing</span></div>
 {answer&&<div className="ve-ai-answer"><b><Bot size={15}/> Assistant</b><p>{answer}</p></div>}
 {pending.length>0&&<div className="ve-ai-plan"><h4>Proposed edits · {pending.length}</h4>{pending.map((a,i)=><div key={i}><b>{a.type.replaceAll('_',' ')}</b><span>{clips.find(c=>c.id===a.clip_id)?.title||a.clip_id}</span><small>{a.reason||a.title||'Timeline change'}</small></div>)}<div className="ve-ai-plan-actions"><button disabled={busy} onClick={()=>setPending([])}>Discard plan</button><button disabled={busy} onClick={()=>void apply()}><Check size={15}/> Apply approved edits</button></div></div>}
 <form className="ve-ai-compose" onSubmit={ask}><textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="e.g. Move the second clip after the first, reduce music volume to 35%, and add a title…" rows={3}/><button disabled={busy||!draft.trim()}>{busy?<LoaderCircle size={17} className="ve-ai-spin"/>:<Send size={17}/>} {busy?'Working…':'Ask AI editor'}</button></form>
 {notice&&<p className="ve-ai-notice">{notice}</p>}<small className="ve-ai-footnote">Nothing changes until you approve. Supported edits: timeline position, trims, audio levels, fades, speed, titles and clip removal. Full AI rendering, automatic captions and background removal are not yet supported.</small></div>}</section>
}

import './video-editing-ai-assistant.css'
