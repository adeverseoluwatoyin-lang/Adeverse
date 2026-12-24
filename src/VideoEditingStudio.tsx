import { useEffect, useMemo, useState } from 'react'
import type { DragEvent, FormEvent } from 'react'
import { supabase } from './lib/supabase'
import { ArrowLeft, Clapperboard, Film, FolderPlus, Music2, Play, Plus, Scissors, ShieldCheck, Trash2, Upload, Video, X } from 'lucide-react'
import './video-editing-studio.css'

type Project={id:string;title:string;description:string;aspect_ratio:string;frame_rate:number;status:string}
type Asset={id:string;project_id:string;title:string;file_name:string;storage_path:string;mime_type:string;file_size:number;duration_seconds:number|null}
type Clip={id:string;asset_id:string;track_type:string;track_number:number;position_seconds:number;source_in_seconds:number;source_out_seconds:number|null;title:string}
type BeatMarker={id:string;time_seconds:number;intensity:number;marker_type:string}
type Snapshot={id:string;label:string;notes:string;snapshot_state:any;created_at:string}
type EditDNA={id:string;name:string;description:string;recipe:any}
const db:any=supabase
const formatTime=(n:number)=>{const s=Math.max(0,Math.floor(n||0));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
const mediaKind=(mime:string)=>mime.startsWith('audio/')?'audio':mime.startsWith('image/')?'overlay':'video'

export default function VideoEditingStudio({onClose}:{onClose:()=>void}){
 const [userId,setUserId]=useState(''),[projects,setProjects]=useState<Project[]>([]),[projectId,setProjectId]=useState(''),[assets,setAssets]=useState<Asset[]>([]),[clips,setClips]=useState<Clip[]>([])
 const [title,setTitle]=useState(''),[description,setDescription]=useState(''),[file,setFile]=useState<File|null>(null),[assetTitle,setAssetTitle]=useState('')
 const [previewUrl,setPreviewUrl]=useState(''),[previewAsset,setPreviewAsset]=useState<Asset|null>(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false)
 const [ratio,setRatio]=useState('16:9'),[fps,setFps]=useState('30'),[currentTime,setCurrentTime]=useState(0),[timelineZoom,setTimelineZoom]=useState(4),[snapEnabled,setSnapEnabled]=useState(true)
 const [beatMarkers,setBeatMarkers]=useState<BeatMarker[]>([]),[snapshots,setSnapshots]=useState<Snapshot[]>([]),[editDna,setEditDna]=useState<EditDNA[]>([])
 const [snapshotLabel,setSnapshotLabel]=useState('Before experimentation'),[dnaName,setDnaName]=useState('My Edit DNA'),[analysing,setAnalysing]=useState(false),[preflight,setPreflight]=useState<any>(null)
 const project=projects.find(p=>p.id===projectId)
 async function load(){
  if(!supabase){setMessage('Supabase is not configured.');return}
  const {data:{user}}=await db.auth.getUser()
  if(!user){setMessage('Sign in to use your private editing studio.');return}
  setUserId(user.id)
  const {data,error}=await db.from('video_projects').select('*').order('updated_at',{ascending:false})
  if(error){setMessage('Run migration 024 first: '+error.message);return}
  const list=(data??[]) as Project[];setProjects(list)
  const selected=projectId||list[0]?.id||''
  if(selected){setProjectId(selected);await loadProject(selected)}
 }
 async function loadProject(id:string){
  const [a,c]=await Promise.all([
   db.from('video_assets').select('*').eq('project_id',id).order('created_at',{ascending:false}),
   db.from('video_timeline_items').select('*').eq('project_id',id).order('position_seconds')
  ])
  if(a.error||c.error){setMessage(a.error?.message||c.error?.message||'Could not load project.');return}
  setAssets((a.data??[]) as Asset[]);setClips((c.data??[]) as Clip[])
  const [beats,snaps,dna]=await Promise.all([
   db.from('video_beat_markers').select('*').eq('project_id',id).order('time_seconds'),
   db.from('video_project_snapshots').select('*').eq('project_id',id).order('created_at',{ascending:false}).limit(20),
   db.from('video_edit_dna').select('*').or('project_id.is.null,project_id.eq.'+id).order('created_at',{ascending:false})
  ])
  if(!beats.error)setBeatMarkers((beats.data??[]) as BeatMarker[])
  if(!snaps.error)setSnapshots((snaps.data??[]) as Snapshot[])
  if(!dna.error)setEditDna((dna.data??[]) as EditDNA[])
 }
 useEffect(()=>{void load()},[])
 useEffect(()=>{if(projectId)void loadProject(projectId)},[projectId])
 useEffect(()=>()=>{if(previewUrl)URL.revokeObjectURL(previewUrl)},[previewUrl])
 async function createProject(e:FormEvent){
  e.preventDefault();if(!userId||!title.trim())return
  setBusy(true);const {data,error}=await db.from('video_projects').insert({owner_id:userId,title:title.trim(),description,aspect_ratio:ratio,frame_rate:Number(fps)}).select().single()
  if(error)setMessage(error.message);else{setProjects(old=>[data,...old]);setProjectId(data.id);setTitle('');setDescription('');setMessage('Editing project created.')}
  setBusy(false)
 }
 async function upload(){
  if(!file||!projectId||!userId)return
  if(file.size>500*1024*1024){setMessage('Maximum file size is 500 MB.');return}
  const allowed=['video/mp4','video/webm','video/quicktime','audio/mpeg','audio/mp4','audio/wav','audio/webm','image/jpeg','image/png','image/webp']
  if(!allowed.includes(file.type)){setMessage('Unsupported media format. Use MP4, WebM, MOV, MP3, WAV, or common image formats.');return}
  setBusy(true);setMessage('')
  const safe=file.name.replace(/[^a-zA-Z0-9._-]/g,'_'),path=userId+'/'+projectId+'/'+Date.now()+'-'+safe
  const up=await db.storage.from('video-editing-assets').upload(path,file,{contentType:file.type,upsert:false})
  if(up.error){setMessage(up.error.message);setBusy(false);return}
  const {error}=await db.from('video_assets').insert({owner_id:userId,project_id:projectId,title:assetTitle||file.name,file_name:file.name,storage_path:path,mime_type:file.type,file_size:file.size})
  if(error){await db.storage.from('video-editing-assets').remove([path]);setMessage(error.message)}
  else{setFile(null);setAssetTitle('');setMessage('Media added to the private project bin.');await loadProject(projectId)}
  setBusy(false)
 }
 async function preview(asset:Asset){
  const {data,error}=await db.storage.from('video-editing-assets').createSignedUrl(asset.storage_path,900)
  if(error||!data?.signedUrl){setMessage(error?.message||'Could not open media.');return}
  setPreviewAsset(asset);setPreviewUrl(data.signedUrl)
 }
 async function addToTimeline(asset:Asset){
  const kind=mediaKind(asset.mime_type),last=clips.filter(c=>c.track_type===kind).reduce((m,c)=>Math.max(m,c.position_seconds+Math.max(0,(c.source_out_seconds??0)-c.source_in_seconds)),0)
  const {error}=await db.from('video_timeline_items').insert({owner_id:userId,project_id:projectId,asset_id:asset.id,track_type:kind,track_number:1,position_seconds:last,source_in_seconds:0,source_out_seconds:asset.duration_seconds,title:asset.title})
  if(error)setMessage(error.message);else{setMessage('Clip added to the '+kind+' track.');await loadProject(projectId)}
 }
 async function splitClip(clip:Clip){
  const asset=assets.find(a=>a.id===clip.asset_id)
  const sourceOut=clip.source_out_seconds??asset?.duration_seconds
  if(sourceOut===null||sourceOut===undefined){setMessage('This clip has no known duration. Set its Out point before splitting.');return}
  const duration=sourceOut-clip.source_in_seconds
  const offset=currentTime-clip.position_seconds
  if(offset<=0.05||offset>=duration-0.05){setMessage('Move the playhead inside the selected clip before splitting.');return}
  const splitSource=Number((clip.source_in_seconds+offset).toFixed(3))
  const splitTimeline=Number(currentTime.toFixed(3))
  const {error:updateError}=await db.from('video_timeline_items').update({source_out_seconds:splitSource}).eq('id',clip.id)
  if(updateError){setMessage(updateError.message);return}
  const {error:insertError}=await db.from('video_timeline_items').insert({owner_id:userId,project_id:projectId,asset_id:clip.asset_id,track_type:clip.track_type,track_number:clip.track_number,position_seconds:splitTimeline,source_in_seconds:splitSource,source_out_seconds:sourceOut,title:clip.title+' (split)'})
  if(insertError){
   await db.from('video_timeline_items').update({source_out_seconds:sourceOut}).eq('id',clip.id)
   setMessage('Split could not be saved; the original clip was restored: '+insertError.message)
   return
  }
  setMessage('Clip split at '+formatTime(currentTime)+'. Both sections remain independently editable.')
  await loadProject(projectId)
 }
 async function duplicateClip(clip:Clip){
  const asset=assets.find(a=>a.id===clip.asset_id)
  const duration=Math.max(0.1,(clip.source_out_seconds??asset?.duration_seconds??(clip.source_in_seconds+5))-clip.source_in_seconds)
  const nextPosition=Number((clip.position_seconds+duration).toFixed(3))
  const {error}=await db.from('video_timeline_items').insert({owner_id:userId,project_id:projectId,asset_id:clip.asset_id,track_type:clip.track_type,track_number:clip.track_number,position_seconds:nextPosition,source_in_seconds:clip.source_in_seconds,source_out_seconds:clip.source_out_seconds??asset?.duration_seconds??null,title:clip.title+' (copy)'})
  if(error)setMessage(error.message);else{setMessage('Clip duplicated after the original.');await loadProject(projectId)}
 }
 async function trimClipToPlayhead(clip:Clip,edge:'in'|'out'){
  const asset=assets.find(a=>a.id===clip.asset_id)
  const sourceOut=clip.source_out_seconds??asset?.duration_seconds
  if(sourceOut===null||sourceOut===undefined){setMessage('This media has no known duration.');return}
  const sourcePoint=Number((clip.source_in_seconds+(currentTime-clip.position_seconds)).toFixed(3))
  if(sourcePoint<=clip.source_in_seconds||sourcePoint>=sourceOut){setMessage('Move the playhead inside the selected clip to trim it.');return}
  const patch=edge==='in'?{source_in_seconds:sourcePoint}:{source_out_seconds:sourcePoint}
  const {error}=await db.from('video_timeline_items').update(patch).eq('id',clip.id)
  if(error)setMessage(error.message);else{setMessage('Clip '+(edge==='in'?'In':'Out')+' point trimmed to playhead.');await loadProject(projectId)}
 }
 async function removeClip(clip:Clip){const {error}=await db.from('video_timeline_items').delete().eq('id',clip.id);if(error)setMessage(error.message);else await loadProject(projectId)}
 async function updateClip(clip:Clip,field:'position_seconds'|'source_in_seconds'|'source_out_seconds',value:number){
  const patch:any={[field]:Math.max(0,value)}
  const {error}=await db.from('video_timeline_items').update(patch).eq('id',clip.id)
  if(error)setMessage(error.message);else await loadProject(projectId)
 }
 async function deleteAsset(asset:Asset){
  if(!window.confirm('Delete this media file and its timeline clips?'))return
  const {error}=await db.from('video_assets').delete().eq('id',asset.id)
  if(error){setMessage(error.message);return}
  await db.storage.from('video-editing-assets').remove([asset.storage_path]);setMessage('Media removed.');await loadProject(projectId)
 }
 async function analyseRhythm(asset:Asset){
  if(!asset.mime_type.startsWith('audio/')){setMessage('Choose an audio asset for Rhythm Forge.');return}
  setAnalysing(true);setMessage('Analysing audio locally in this browser…')
  try{
   const {data,error}=await db.storage.from('video-editing-assets').createSignedUrl(asset.storage_path,900)
   if(error||!data?.signedUrl)throw new Error(error?.message||'Could not access audio.')
   const response=await fetch(data.signedUrl);if(!response.ok)throw new Error('Audio download failed.')
   const bytes=await response.arrayBuffer(),AudioCtx=window.AudioContext||(window as any).webkitAudioContext
   if(!AudioCtx)throw new Error('This browser does not support local audio analysis.')
   const ctx=new AudioCtx(),decoded=await ctx.decodeAudioData(bytes)
   const channel=decoded.getChannelData(0),sampleRate=decoded.sampleRate,windowSize= Math.max(1024,Math.floor(sampleRate*.12)),hop=Math.floor(windowSize/2)
   const energy:number[]=[]
   for(let start=0;start<channel.length;start+=hop){let sum=0,count=0;for(let i=start;i<Math.min(channel.length,start+windowSize);i+=4){sum+=channel[i]*channel[i];count++}energy.push(Math.sqrt(sum/Math.max(1,count)))}
   const mean=energy.reduce((a,b)=>a+b,0)/Math.max(1,energy.length),threshold=mean*1.45,candidates:{time:number,intensity:number}[]=[]
   for(let i=2;i<energy.length-2;i++){if(energy[i]>threshold&&energy[i]>=energy[i-1]&&energy[i]>energy[i+1]&&(candidates.length===0||i*hop/sampleRate-candidates[candidates.length-1].time>.22))candidates.push({time:i*hop/sampleRate,intensity:Math.min(1,energy[i]/Math.max(mean*3,.0001))})}
   if(!candidates.length)throw new Error('No clear beat peaks found. Try a louder music track.')
   const rows=candidates.slice(0,600).map(b=>({owner_id:userId,project_id:projectId,audio_asset_id:asset.id,time_seconds:Number(b.time.toFixed(3)),intensity:Number(b.intensity.toFixed(3)),marker_type:'beat'}))
   const {error:clearError}=await db.from('video_beat_markers').delete().eq('project_id',projectId).eq('audio_asset_id',asset.id)
   if(clearError)throw clearError
   const {data:inserted,error:insertError}=await db.from('video_beat_markers').insert(rows).select()
   if(insertError)throw insertError
   setBeatMarkers((inserted??[]) as BeatMarker[]);setMessage('Rhythm Forge found '+rows.length+' candidate beat accents. These are editable suggestions, not guaranteed musical beats.')
   await ctx.close()
  }catch(e:any){setMessage(e?.message||'Local audio analysis failed.')}finally{setAnalysing(false)}
 }
 async function saveSnapshot(){
  if(!projectId)return
  const state={clips:clips.map(({asset_id,track_type,track_number,position_seconds,source_in_seconds,source_out_seconds,title})=>({asset_id,track_type,track_number,position_seconds,source_in_seconds,source_out_seconds,title})),aspect_ratio:project?.aspect_ratio,frame_rate:project?.frame_rate}
  const {data,error}=await db.from('video_project_snapshots').insert({owner_id:userId,project_id:projectId,label:snapshotLabel.trim()||'Untitled snapshot',notes:'Timeline state saved from Time Machine.',snapshot_state:state}).select().single()
  if(error)setMessage(error.message);else{setSnapshots(old=>[data,...old]);setMessage('Time Machine snapshot saved.')}
 }
 async function restoreSnapshot(snapshot:Snapshot){
  if(!window.confirm('Restore this snapshot? The current timeline clips will be replaced. Save a snapshot of the current edit first if you may need it.'))return
  const saved=snapshot.snapshot_state?.clips
  if(!Array.isArray(saved)){setMessage('This snapshot has no compatible timeline state.');return}
  const {error:deleteError}=await db.from('video_timeline_items').delete().eq('project_id',projectId)
  if(deleteError){setMessage(deleteError.message);return}
  if(saved.length){const {error}=await db.from('video_timeline_items').insert(saved.map((c:any)=>({...c,owner_id:userId,project_id:projectId})));if(error){setMessage('Snapshot restore incomplete: '+error.message);await loadProject(projectId);return}}
  setMessage('Snapshot restored.');await loadProject(projectId)
 }
 async function saveEditDNA(){
  if(!dnaName.trim()||!projectId)return
  const recipe={aspect_ratio:project?.aspect_ratio||'16:9',frame_rate:project?.frame_rate||30,track_layout:['video','audio','overlay'],created_with:'ADEVERSE Video Editing Studio'}
  const {data,error}=await db.from('video_edit_dna').insert({owner_id:userId,project_id:projectId,name:dnaName.trim(),description:'Reusable project format and track-layout recipe.',recipe}).select().single()
  if(error)setMessage(error.message);else{setEditDna(old=>[data,...old]);setMessage('Edit DNA saved. It can be applied to another project.')}
 }
 async function applyEditDNA(item:EditDNA){
  const r=item.recipe||{},patch:any={}
  if(r.aspect_ratio)patch.aspect_ratio=r.aspect_ratio
  if(r.frame_rate)patch.frame_rate=r.frame_rate
  if(!Object.keys(patch).length){setMessage('This Edit DNA contains no compatible project settings.');return}
  const {error}=await db.from('video_projects').update(patch).eq('id',projectId)
  if(error)setMessage(error.message);else{setProjects(old=>old.map(p=>p.id===projectId?{...p,...patch}:p));setMessage('Edit DNA applied to project settings. Existing clips were not changed.')}
 }
 async function runExportDoctor(){
  const findings:any[]=[]
  const assetIds=new Set(assets.map(a=>a.id))
  clips.forEach(c=>{
   if(!assetIds.has(c.asset_id))findings.push({severity:'blocking',code:'MISSING_MEDIA',message:'A timeline clip references media that is not in the project bin.',clip_id:c.id})
   if(c.source_out_seconds!==null&&c.source_out_seconds<=c.source_in_seconds)findings.push({severity:'blocking',code:'INVALID_TRIM',message:'A clip has an empty or reversed source range.',clip_id:c.id})
  })
  for(const track of ['video','audio','overlay']){
   const rows=clips.filter(c=>c.track_type===track).sort((a,b)=>a.position_seconds-b.position_seconds)
   for(let i=1;i<rows.length;i++){
    const prev=rows[i-1],duration=Math.max(0,(prev.source_out_seconds??prev.source_in_seconds+5)-prev.source_in_seconds)
    const gap=rows[i].position_seconds-(prev.position_seconds+duration)
    if(gap>3)findings.push({severity:'warning',code:'TIMELINE_GAP',message:track.toUpperCase()+' track has a gap of '+gap.toFixed(1)+' seconds.',clip_id:rows[i].id})
   }
  }
  if(!clips.some(c=>c.track_type==='video'))findings.push({severity:'blocking',code:'NO_VIDEO',message:'No video clips are placed on the timeline.'})
  if(!clips.some(c=>c.track_type==='audio'))findings.push({severity:'info',code:'NO_AUDIO',message:'No audio track is present. Confirm that silence is intentional.'})
  const blocking=findings.filter(x=>x.severity==='blocking').length,warnings=findings.filter(x=>x.severity==='warning').length
  const report={checked_at:new Date().toISOString(),clip_count:clips.length,asset_count:assets.length,findings,summary:{blocking,warnings,info:findings.length-blocking-warnings}}
  const severity=blocking?'blocking':warnings?'warning':'info'
  const {data,error}=await db.from('video_export_preflights').insert({owner_id:userId,project_id:projectId,report,severity}).select().single()
  if(error){setMessage(error.message);return}
  setPreflight(data);setMessage(blocking?'Export Doctor found '+blocking+' blocking issue(s).':'Export Doctor completed. Review the report before rendering.')
 }
 async function createFormatVariant(aspect:string){
  const {data,error}=await db.from('video_format_variants').insert({owner_id:userId,project_id:projectId,name:aspect+' delivery',aspect_ratio:aspect,framing_state:{mode:'needs_manual_framing',source_project_ratio:project?.aspect_ratio}}).select().single()
  if(error)setMessage(error.message);else setMessage('FramePilot variant created: '+data.name+'. Set its framing before export.')
 }
 const storyCards=useMemo(()=>[...clips].sort((a,b)=>a.position_seconds-b.position_seconds).map((c,i)=>({...c,sceneNumber:i+1,asset:assets.find(a=>a.id===c.asset_id)})),[clips,assets])
 const ordered=useMemo(()=>[...clips].sort((a,b)=>a.track_type.localeCompare(b.track_type)||a.position_seconds-b.position_seconds),[clips])
 const timelineDuration=Math.max(60,...clips.map(c=>c.position_seconds+Math.max(5,(c.source_out_seconds??c.source_in_seconds+5)-c.source_in_seconds)))
 async function dropClipOnTrack(event:DragEvent<HTMLDivElement>,track:'video'|'audio'|'overlay'){
  event.preventDefault()
  const id=event.dataTransfer.getData('text/plain')
  const clip=clips.find(c=>c.id===id)
  if(!clip)return
  const rect=event.currentTarget.getBoundingClientRect()
  let position=Math.max(0,(event.clientX-rect.left+event.currentTarget.scrollLeft)/timelineZoom)
  if(snapEnabled)position=Math.round(position*4)/4
  const {error}=await db.from('video_timeline_items').update({track_type:track,position_seconds:Number(position.toFixed(3))}).eq('id',clip.id)
  if(error)setMessage('Could not move clip: '+error.message)
  else{setMessage('Clip moved to '+track.toUpperCase()+' at '+formatTime(position)+(snapEnabled?' · snapped to 0.25 s':''));await loadProject(projectId)}
 }
 return <div className="ve-overlay"><div className="ve-shell">
  <header className="ve-header"><button onClick={onClose}><ArrowLeft size={16}/> ADEVERSE</button><div><Clapperboard/><span><b>PREMIUM VIDEO EDITING STUDIO</b><small>CREATE · EDIT · REFINE · DELIVER</small></span></div><span className="ve-private"><ShieldCheck size={14}/> PRIVATE WORKSPACE</span><button className="ve-close" onClick={onClose}><X/></button></header>
  <main className="ve-main"><section className="ve-intro"><div><small>CREATIVE STUDIOS / VIDEO PRODUCTION</small><h1>Every frame<br/><em>has a story.</em></h1><p>Organise footage, build a multi-track edit, trim source ranges and prepare your project for a professional render workflow.</p></div><div className="ve-project-controls"><label>Active project<select value={projectId} onChange={e=>setProjectId(e.target.value)}><option value="">Choose a project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><span>{project?project.aspect_ratio+' · '+project.frame_rate+' FPS':'No project selected'}</span></div></section>
  {!projects.length&&<form className="ve-create" onSubmit={createProject}><h2><FolderPlus/> Start your first edit</h2><div><label>Project title<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Graduation highlights"/></label><label>Aspect ratio<select value={ratio} onChange={e=>setRatio(e.target.value)}><option>16:9</option><option>9:16</option><option>1:1</option><option>4:5</option><option>21:9</option></select></label><label>Frame rate<select value={fps} onChange={e=>setFps(e.target.value)}><option>24</option><option>25</option><option>30</option><option>50</option><option>60</option></select></label><label className="ve-wide">Description<input value={description} onChange={e=>setDescription(e.target.value)} placeholder="What are you creating?"/></label></div><button disabled={busy}><Plus/> Create editing project</button></form>}
  {project&&<div className="ve-workspace"><section className="ve-preview-panel"><div className="ve-panel-title"><h2><Play/> Preview monitor</h2><span>{previewAsset?.title||'Select media to preview'}</span></div><div className="ve-monitor">{previewUrl&&previewAsset?(previewAsset.mime_type.startsWith('video/')?<video src={previewUrl} controls playsInline onTimeUpdate={e=>setCurrentTime(e.currentTarget.currentTime)}/>:previewAsset.mime_type.startsWith('audio/')?<div className="ve-audio-preview"><Music2/><audio src={previewUrl} controls/></div>:<img src={previewUrl} alt={previewAsset.title}/>):<div><Film/><b>Your preview monitor</b><small>Choose a source file from the media bin.</small></div>}</div><div className="ve-timecode"><label>PLAYHEAD <b>{formatTime(currentTime)}</b><input aria-label="Timeline playhead position in seconds" type="range" min="0" max={Math.max(60,...clips.map(c=>c.position_seconds+Math.max(5,(c.source_out_seconds??c.source_in_seconds+5)-c.source_in_seconds)))} step=".05" value={Math.min(currentTime,Math.max(60,...clips.map(c=>c.position_seconds+Math.max(5,(c.source_out_seconds??c.source_in_seconds+5)-c.source_in_seconds))))} onChange={e=>setCurrentTime(Number(e.target.value))}/></label></div></section>
  <section className="ve-bin"><div className="ve-panel-title"><h2><Film/> Media bin</h2><span>{assets.length} files</span></div><div className="ve-upload"><label>Media title<input value={assetTitle} onChange={e=>setAssetTitle(e.target.value)} placeholder="Optional display name"/></label><label className="ve-file"><Upload/> Import media<input type="file" accept="video/*,audio/*,image/png,image/jpeg,image/webp" onChange={e=>setFile(e.target.files?.[0]??null)}/></label><button disabled={!file||busy} onClick={()=>void upload()}>{busy?'Importing…':'Add to project'}</button><small>Private storage · Up to 500 MB per file. Import only media you have rights to use.</small></div><div className="ve-assets">{assets.map(a=><article key={a.id}><span className="ve-asset-icon">{a.mime_type.startsWith('audio/')?<Music2/>:a.mime_type.startsWith('image/')?<Film/>:<Video/>}</span><div><b>{a.title}</b><small>{a.file_name} · {(a.file_size/1024/1024).toFixed(1)} MB</small></div><button onClick={()=>void preview(a)}>Preview</button><button onClick={()=>void addToTimeline(a)}>Add</button><button className="ve-danger" onClick={()=>void deleteAsset(a)}><Trash2/></button></article>)}{!assets.length&&<p className="ve-empty">Import your first video, audio or image asset.</p>}</div></section>
  <section className="ve-timeline"><div className="ve-panel-title"><h2><Scissors/> Multi-track timeline</h2><div className="ve-timeline-tools"><label>Zoom <input aria-label="Timeline zoom" type="range" min="2" max="16" step="1" value={timelineZoom} onChange={e=>setTimelineZoom(Number(e.target.value))}/></label><button type="button" aria-pressed={snapEnabled} onClick={()=>setSnapEnabled(v=>!v)}>Snap {snapEnabled?"ON":"OFF"}</button><span>{clips.length} clips · autosaved</span></div></div><div className="ve-ruler" style={{minWidth:Math.max(720,timelineDuration*timelineZoom)}}>{Array.from({length:9},(_,i)=><span key={i}>{formatTime(i*10)}</span>)}</div>{(['video','audio','overlay'] as const).map(track=><div className="ve-track" key={track}><strong>{track.toUpperCase()} TRACK</strong><div className="ve-track-lane" style={{minWidth:Math.max(720,timelineDuration*timelineZoom)}} onDragOver={e=>e.preventDefault()} onDrop={e=>void dropClipOnTrack(e,track)}>{ordered.filter(c=>c.track_type===track).map(c=><article key={c.id} draggable onDragStart={e=>{e.dataTransfer.setData('text/plain',c.id);e.dataTransfer.effectAllowed='move'}} title="Drag this clip to another time or track" style={{left:(c.position_seconds*timelineZoom)+'px',width:(Math.max(8,((c.source_out_seconds??c.source_in_seconds+5)-c.source_in_seconds)*timelineZoom))+'px'}}><b>{c.title}</b><label>Start<input type="number" min="0" step=".1" value={c.position_seconds} onChange={e=>void updateClip(c,'position_seconds',Number(e.target.value))}/></label><label>In<input type="number" min="0" step=".1" value={c.source_in_seconds} onChange={e=>void updateClip(c,'source_in_seconds',Number(e.target.value))}/></label><label>Out<input type="number" min="0" step=".1" value={c.source_out_seconds??''} onChange={e=>void updateClip(c,'source_out_seconds',Number(e.target.value))}/></label><button onClick={()=>void trimClipToPlayhead(c,'in')} title="Trim start to playhead" aria-label="Trim clip start to playhead">In</button><button onClick={()=>void trimClipToPlayhead(c,'out')} title="Trim end to playhead" aria-label="Trim clip end to playhead">Out</button><button onClick={()=>void splitClip(c)} aria-label="Split clip at playhead" title="Split at playhead"><Scissors/></button><button onClick={()=>void duplicateClip(c)} aria-label="Duplicate clip" title="Duplicate clip"><Plus/></button><button onClick={()=>void removeClip(c)} aria-label="Remove clip"><Trash2/></button></article>)}</div></div>)}{!clips.length&&<p className="ve-empty">Add media from the bin to begin arranging your edit.</p>}</section>
  <section className="ve-signature">
   <div className="ve-panel-title"><h2>✦ ADEVERSE Creator Intelligence Deck</h2><span>Local-first creative tools</span></div>
   <div className="ve-signature-grid">
    <article><h3>◉ Rhythm Forge</h3><p>Analyse an audio track locally and create editable beat markers.</p><select id="ve-rhythm-source" defaultValue=""><option value="">Choose audio source</option>{assets.filter(a=>a.mime_type.startsWith('audio/')).map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select><button disabled={analysing} onClick={()=>{const el=document.getElementById('ve-rhythm-source') as HTMLSelectElement;const a=assets.find(x=>x.id===el.value);if(a)void analyseRhythm(a)}}>{analysing?'Analysing locally…':'Detect rhythm accents'}</button><small>{beatMarkers.length} saved beat markers · heuristic detection</small></article>
    <article><h3>◷ Time Machine</h3><p>Save a recoverable snapshot of the current timeline before experimenting.</p><input value={snapshotLabel} onChange={e=>setSnapshotLabel(e.target.value)} aria-label="Snapshot name"/><button onClick={()=>void saveSnapshot()}>Save snapshot</button><div className="ve-snapshot-list">{snapshots.slice(0,5).map(x=><div key={x.id}><span>{x.label}</span><button onClick={()=>void restoreSnapshot(x)}>Restore</button></div>)}</div></article>
    <article><h3>✧ Edit DNA</h3><p>Save your project's format and track layout as a reusable recipe.</p><input value={dnaName} onChange={e=>setDnaName(e.target.value)} aria-label="Edit DNA name"/><button onClick={()=>void saveEditDNA()}>Save this Edit DNA</button><div className="ve-snapshot-list">{editDna.slice(0,5).map(x=><div key={x.id}><span>{x.name}</span><button onClick={()=>void applyEditDNA(x)}>Apply</button></div>)}</div></article>
    <article><h3>▣ FramePilot</h3><p>Create linked delivery variants. Framing adjustments and rendering are the next phase.</p><div className="ve-format-buttons">{['9:16','1:1','4:5','16:9'].filter(x=>x!==project?.aspect_ratio).map(x=><button key={x} onClick={()=>void createFormatVariant(x)}>{x}</button>)}</div><small>Variants are stored independently; no source footage is duplicated.</small></article>
   </div>
   <div className="ve-beat-strip">{beatMarkers.slice(0,80).map(b=><button key={b.id} title={'Beat accent at '+b.time_seconds.toFixed(2)+' seconds'} onClick={()=>setCurrentTime(Number(b.time_seconds))} style={{height:(12+b.intensity*34)+'px'}} />)}</div>
  </section>
  <section className="ve-story-atlas">
   <div className="ve-panel-title"><h2>▤ Story Atlas</h2><span>{storyCards.length} timeline scenes</span></div>
   <div className="ve-story-cards">{storyCards.map(scene=><button key={scene.id} onClick={()=>setCurrentTime(scene.position_seconds)}><small>SCENE {String(scene.sceneNumber).padStart(2,"0")} · {formatTime(scene.position_seconds)}</small><b>{scene.title||scene.asset?.title||"Untitled scene"}</b><span>{scene.asset?.file_name||"Source unavailable"}</span></button>)}
   {!storyCards.length&&<p className="ve-empty">Add clips to the timeline and Story Atlas will map your sequence.</p>}</div>
  </section>
  <section className="ve-export-doctor">
   <div><h3>✚ Export Doctor</h3><p>Run a pre-export health check on this timeline. It does not render or upload your footage.</p></div>
   <button onClick={()=>void runExportDoctor()}>Run project check</button>
   {preflight&&<div className="ve-preflight-report"><b>{preflight.severity.toUpperCase()} · {preflight.report.summary.blocking} blocking · {preflight.report.summary.warnings} warnings</b>{preflight.report.findings.map((f:any,i:number)=><p key={i}><strong>{f.severity.toUpperCase()}</strong> — {f.message}</p>)}{!preflight.report.findings.length&&<p>No basic timeline issues detected. This is not yet a full codec, safe-area or loudness certification.</p>}</div>}
  </section>
  </div>}
  {message&&<div className="ve-message" role="status">{message}</div>}<footer className="ve-foot"><span><ShieldCheck/> OWNER-PRIVATE MEDIA</span><span>Timeline metadata is saved. Final multi-track rendering, keyframes, transitions and effects will be added as the render engine phase.</span></footer></main>
 </div></div>
}
