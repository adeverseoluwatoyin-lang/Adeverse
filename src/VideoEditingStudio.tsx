import { useEffect, useMemo, useRef, useState } from 'react'
import type { DragEvent, FormEvent } from 'react'
import { supabase } from './lib/supabase'
import { makeADEVERSEUtterance } from './lib/adeverse-voice'
import { ArrowLeft, Clapperboard, Film, Mic, Music2, Plus, Scissors, ShieldCheck, Trash2, Upload, Video, X } from 'lucide-react'
import './video-editing-studio.css'
import SubtitleStudio from './SubtitleStudio'
import VoiceCloneStudio from './VoiceCloneStudio'
import VideoVisualTools,{VisualPreview,getVisualStyle} from './VideoVisualTools'
import VideoEditingAIAssistant from './VideoEditingAIAssistant'
import CreativeStudioStart from './CreativeStudioStart'

type Project={id:string;title:string;description:string;aspect_ratio:string;frame_rate:number;status:string}
type Asset={id:string;project_id:string;title:string;file_name:string;storage_path:string;mime_type:string;file_size:number;duration_seconds:number|null}
type Clip={id:string;asset_id:string;track_type:string;track_number:number;position_seconds:number;source_in_seconds:number;source_out_seconds:number|null;title:string;visual_settings?:any;volume?:number;fade_in_seconds?:number;fade_out_seconds?:number;playback_rate?:number}
type BeatMarker={id:string;time_seconds:number;intensity:number;marker_type:string}
type Snapshot={id:string;label:string;notes:string;snapshot_state:any;created_at:string}
type EditDNA={id:string;name:string;description:string;recipe:any}
const db:any=supabase
const videoTemplates=[{"id":"cinematic-film","name":"Cinematic Film","category":"Film & Story","width":1920,"height":1080,"background":"#182330","foreground":"#f4d7a1","headline":"CINEMATIC","subtitle":"Film title sequence","variant":1,"aspect":"16:9","fps":24},{"id":"travel-vlog","name":"Travel Vlog","category":"Vlogs & Lifestyle","width":1920,"height":1080,"background":"#1d4d5a","foreground":"#fff4dc","headline":"THE JOURNEY","subtitle":"Travel story opener","variant":2,"aspect":"16:9","fps":30},{"id":"reels-dynamic","name":"Dynamic Reels","category":"Social Media","width":1080,"height":1920,"background":"#33244f","foreground":"#ffffff","headline":"YOUR MOMENT","subtitle":"Vertical short-form edit","variant":3,"aspect":"9:16","fps":30},{"id":"shorts-bold","name":"Bold Shorts","category":"Social Media","width":1080,"height":1920,"background":"#6b2d3c","foreground":"#fff0e7","headline":"WATCH THIS","subtitle":"High-energy short","variant":4,"aspect":"9:16","fps":60},{"id":"product-showcase","name":"Product Showcase","category":"Business & Brand","width":1920,"height":1080,"background":"#172d2a","foreground":"#d8f3e7","headline":"MADE TO STAND OUT","subtitle":"Product promotion","variant":5,"aspect":"16:9","fps":30},{"id":"brand-ad","name":"Brand Advertisement","category":"Business & Brand","width":1920,"height":1080,"background":"#302b24","foreground":"#f6d59c","headline":"YOUR BRAND","subtitle":"Commercial campaign","variant":6,"aspect":"16:9","fps":30},{"id":"wedding-film","name":"Wedding Film","category":"Events & Celebrations","width":1920,"height":1080,"background":"#59434a","foreground":"#fff0e8","headline":"A BEAUTIFUL DAY","subtitle":"Wedding highlight film","variant":7,"aspect":"16:9","fps":24},{"id":"birthday-recap","name":"Birthday Recap","category":"Events & Celebrations","width":1080,"height":1920,"background":"#4c315b","foreground":"#ffe9b5","headline":"MAKE A WISH","subtitle":"Birthday memories","variant":8,"aspect":"9:16","fps":30},{"id":"documentary","name":"Documentary","category":"Film & Story","width":1920,"height":1080,"background":"#303b3c","foreground":"#e7e5d8","headline":"THE UNTOLD STORY","subtitle":"Documentary opener","variant":9,"aspect":"16:9","fps":24},{"id":"music-video","name":"Music Video","category":"Music & Performance","width":1920,"height":1080,"background":"#29223d","foreground":"#e8d7ff","headline":"FEEL THE SOUND","subtitle":"Performance edit","variant":10,"aspect":"16:9","fps":60},{"id":"podcast-clips","name":"Podcast Clips","category":"Social Media","width":1080,"height":1920,"background":"#222b39","foreground":"#dcecff","headline":"THE CONVERSATION","subtitle":"Podcast highlight","variant":1,"aspect":"9:16","fps":30},{"id":"photo-montage","name":"Photo Montage","category":"Memories","width":1920,"height":1080,"background":"#3d3a30","foreground":"#fff3d7","headline":"MOMENTS TO REMEMBER","subtitle":"Photo and video montage","variant":2,"aspect":"16:9","fps":30}] as const
const videoTemplateCategories=[...new Set(videoTemplates.map(t=>t.category))]
const formatTime=(n:number)=>{const s=Math.max(0,Math.floor(n||0));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')}
const mediaKind=(mime:string)=>mime.startsWith('audio/')?'audio':mime.startsWith('image/')?'overlay':'video'

async function readMediaDuration(file:File):Promise<number|null>{
 if(!file.type.startsWith('video/')&&!file.type.startsWith('audio/'))return null
 const url=URL.createObjectURL(file)
 try{
  const media=document.createElement(file.type.startsWith('audio/')?'audio':'video')
  media.preload='metadata'
  media.src=url
  const duration=await new Promise<number|null>(resolve=>{
   const done=(value:number|null)=>{media.onloadedmetadata=null;media.onerror=null;resolve(value)}
   media.onloadedmetadata=()=>done(Number.isFinite(media.duration)&&media.duration>0?Number(media.duration.toFixed(3)):null)
   media.onerror=()=>done(null)
   window.setTimeout(()=>done(null),10000)
  })
  media.removeAttribute('src');media.load()
  return duration
 }finally{URL.revokeObjectURL(url)}
}

export default function VideoEditingStudio({onClose}:{onClose:()=>void}){
 const [studioView,setStudioView]=useState<'import'|'editor'>('import')
 const [sidebarCollapsed,setSidebarCollapsed]=useState(false)
 const [activeVideoTemplate,setActiveVideoTemplate]=useState('')
 const [userId,setUserId]=useState(''),[projects,setProjects]=useState<Project[]>([]),[projectId,setProjectId]=useState(''),[assets,setAssets]=useState<Asset[]>([]),[clips,setClips]=useState<Clip[]>([]),[galleryItems,setGalleryItems]=useState<any[]>([]),[gallerySelection,setGallerySelection]=useState('')
 const [title,setTitle]=useState(''),[description,setDescription]=useState(''),[file,setFile]=useState<File|null>(null),[assetTitle,setAssetTitle]=useState('')
 const [previewUrl,setPreviewUrl]=useState(''),[previewAsset,setPreviewAsset]=useState<Asset|null>(null),[message,setMessage]=useState(''),[busy,setBusy]=useState(false),[isPlaying,setIsPlaying]=useState(false)
 const videoRef=useRef<HTMLVideoElement|null>(null),audioRef=useRef<HTMLAudioElement|null>(null)
 const [workspaceTab,setWorkspaceTab]=useState('Media'),[libraryTab,setLibraryTab]=useState('Media'),[inspectorTab,setInspectorTab]=useState('Video'),[searchMedia,setSearchMedia]=useState(''),[selectedClipId,setSelectedClipId]=useState('')
 const [ratio,setRatio]=useState('16:9'),[fps,setFps]=useState('30'),[currentTime,setCurrentTime]=useState(0),[timelineZoom,setTimelineZoom]=useState(4),[snapEnabled,setSnapEnabled]=useState(true),[selectedAudioTrack,setSelectedAudioTrack]=useState(1)
 const [beatMarkers,setBeatMarkers]=useState<BeatMarker[]>([]),[snapshots,setSnapshots]=useState<Snapshot[]>([]),[editDna,setEditDna]=useState<EditDNA[]>([])
 const [snapshotLabel,setSnapshotLabel]=useState('Before experimentation'),[dnaName,setDnaName]=useState('My Edit DNA'),[analysing,setAnalysing]=useState(false),[preflight,setPreflight]=useState<any>(null)
 const [recording,setRecording]=useState(false),[recordingSeconds,setRecordingSeconds]=useState(0)
 const [rendering,setRendering]=useState(false),[renderProgress,setRenderProgress]=useState(0),[exportQuality,setExportQuality]=useState('720'),[exportFps,setExportFps]=useState('30'),[exportBitrate,setExportBitrate]=useState('8')
 const recorderRef=useRef<MediaRecorder|null>(null),recordingChunks=useRef<Blob[]>([]),recordingStream=useRef<MediaStream|null>(null),recordingStarted=useRef(0)
 const [ttsText,setTtsText]=useState('Hello! Welcome to ADEVERSE Video Editing Studio.');const [ttsVoices,setTtsVoices]=useState<SpeechSynthesisVoice[]>([]);const [ttsVoiceURI,setTtsVoiceURI]=useState('');const [ttsRate,setTtsRate]=useState(1);const [ttsPitch,setTtsPitch]=useState(1);const [ttsStatus,setTtsStatus]=useState('Choose a voice available on this device.')
 const [voicePreset,setVoicePreset]=useState('deep');const [voicePitch,setVoicePitch]=useState(0.8);const [voiceIntensity,setVoiceIntensity]=useState(.65);const [voiceFx,setVoiceFx]=useState<string[]>(['eq','reverb']);const [voiceBusy,setVoiceBusy]=useState(false);
 const project=projects.find(p=>p.id===projectId)
 async function load(){
  if(!supabase){setMessage('Supabase is not configured.');return}
  const {data:{user}}=await db.auth.getUser()
  if(!user){setMessage('Sign in to use your private editing studio.');return}
  setUserId(user.id)
  const {data:galleryData}=await db.from('personal_gallery_items').select('*').order('created_at',{ascending:false}).limit(100);setGalleryItems(galleryData??[])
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
 useEffect(()=>{
  const video=videoRef.current,clip=clips.find(x=>x.id===selectedClipId)
  if(!video||!previewAsset?.mime_type.startsWith('video/')||!clip||isPlaying)return
  const offset=currentTime-clip.position_seconds
  if(offset>=0&&offset<Math.max(0,(clip.source_out_seconds??previewAsset.duration_seconds??0)-clip.source_in_seconds)){
   const target=clip.source_in_seconds+offset
   if(Number.isFinite(target)&&Math.abs(video.currentTime-target)>.18)video.currentTime=target
  }
 },[currentTime,selectedClipId,clips,previewAsset,isPlaying])
 function refreshTtsVoices(){
  if(!('speechSynthesis' in window)){setTtsStatus('Text-to-speech is not supported by this browser.');return}
  const available=window.speechSynthesis.getVoices()
  setTtsVoices(available)
  if(available.length&&!ttsVoiceURI)setTtsVoiceURI(available[0].voiceURI)
 }
 useEffect(()=>{
  if(!('speechSynthesis' in window)){setTtsStatus('Text-to-speech is not supported by this browser.');return}
  refreshTtsVoices()
  window.speechSynthesis.onvoiceschanged=refreshTtsVoices
  return()=>{window.speechSynthesis.cancel();window.speechSynthesis.onvoiceschanged=null}
 },[])
 function speakText(){
  const text=ttsText.trim()
  if(!text){setTtsStatus('Enter some text before playing.');return}
  if(!('speechSynthesis' in window)){setTtsStatus('Text-to-speech is not supported in this browser.');return}
  window.speechSynthesis.cancel()
  const utterance=makeADEVERSEUtterance(text)
  const voice=ttsVoices.find(v=>v.voiceURI===ttsVoiceURI)
  if(voice)utterance.voice=voice
  utterance.rate=ttsRate;utterance.pitch=ttsPitch
  utterance.onstart=()=>setTtsStatus('Speaking · '+(voice?.name||'Default device voice'))
  utterance.onend=()=>setTtsStatus('Playback finished. Choose another voice or edit your script.')
  utterance.onerror=event=>setTtsStatus('Speech playback error: '+event.error)
  window.speechSynthesis.speak(utterance)
 }
 function startVoiceover(){
  if(!projectId||!userId){setMessage('Create or open a project before recording.');return}
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined'){setMessage('Voice recording is not supported in this browser. Try a recent Chrome browser over HTTPS.');return}
  void navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}}).then(stream=>{
   recordingStream.current=stream;recordingChunks.current=[]
   const preferred=['audio/webm;codecs=opus','audio/webm','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t))
   const recorder=new MediaRecorder(stream,preferred?{mimeType:preferred}:undefined)
   recorderRef.current=recorder;recordingStarted.current=Date.now()
   recorder.ondataavailable=e=>{if(e.data.size)recordingChunks.current.push(e.data)}
   recorder.onerror=()=>setMessage('Voiceover recording encountered an error.')
   recorder.onstop=()=>{
    const blob=new Blob(recordingChunks.current,{type:recorder.mimeType||'audio/webm'})
    const ext=blob.type.includes('mp4')?'m4a':'webm'
    const voiceFile=new File([blob],'Voiceover-'+new Date().toISOString().replace(/[:.]/g,'-')+'.'+ext,{type:blob.type||'audio/webm'})
    setFile(voiceFile);setAssetTitle('Voiceover '+new Date().toLocaleString())
    setMessage('Voiceover captured. Tap “Add” in the media panel to save it to this private project, then add it to the audio track.')
    stream.getTracks().forEach(track=>track.stop());recordingStream.current=null;setRecording(false);setRecordingSeconds(0)
   }
   recorder.start(500);setRecording(true);setMessage('Recording voiceover… speak clearly into your microphone.')
  }).catch(error=>setMessage(error?.name==='NotAllowedError'?'Microphone permission was denied. Allow microphone access in your browser.':'Could not start microphone: '+(error?.message||'unknown error')))
 }
 function stopVoiceover(){if(recorderRef.current?.state==='recording')recorderRef.current.stop()}
 useEffect(()=>{
  if(!recording)return
  const timer=window.setInterval(()=>setRecordingSeconds(Math.floor((Date.now()-recordingStarted.current)/1000)),250)
  return()=>window.clearInterval(timer)
 },[recording])
 useEffect(()=>()=>{recordingStream.current?.getTracks().forEach(track=>track.stop());if(recorderRef.current?.state==='recording')recorderRef.current.stop()},[])
 async function saveProjectCheckpoint(){
  if(!projectId)return
  setBusy(true)
  const {error}=await db.from('video_projects').update({updated_at:new Date().toISOString()}).eq('id',projectId)
  if(error)setMessage('Project save failed: '+error.message)
  else setMessage('Project saved. Your media, timeline clips, settings and versions remain available in Saved projects.')
  setBusy(false)
 }
 async function createProject(e:FormEvent){
  e.preventDefault();if(!userId||!title.trim())return
  setBusy(true);const {data,error}=await db.from('video_projects').insert({owner_id:userId,title:title.trim(),description,aspect_ratio:ratio,frame_rate:Number(fps)}).select().single()
  if(error)setMessage(error.message);else{setProjects(old=>[data,...old]);setProjectId(data.id);setTitle('');setDescription('');setStudioView('editor');setMessage('Editing project created.')}
  setBusy(false)
 }
 async function importFromPersonalGallery(){
  const item=galleryItems.find(x=>x.id===gallerySelection);if(!item)return
  const {data,error}=await db.storage.from('personal-gallery').createSignedUrl(item.storage_path,900)
  if(error||!data?.signedUrl){setMessage(error?.message||'Could not open Personal Gallery file.');return}
  const response=await fetch(data.signedUrl);if(!response.ok){setMessage('Could not download selected gallery file.');return}
  const blob=await response.blob();setFile(new File([blob],item.file_name,{type:item.mime_type||blob.type}));setStudioView('editor');setAssetTitle(item.title||item.file_name);setMessage('Media imported from Personal Gallery. Tap Add to place it in this project.')
 }
 async function saveRenderedToGallery(blob:Blob,name:string){
  const path=userId+'/'+Date.now()+'-'+name.replace(/[^a-zA-Z0-9._-]/g,'_')
  const up=await db.storage.from('personal-gallery').upload(path,blob,{contentType:blob.type||'application/octet-stream'})
  if(up.error)throw new Error(up.error.message)
  const ins=await db.from('personal_gallery_items').insert({owner_id:userId,title:name.replace(/\.[^.]+$/,''),file_name:name,storage_path:path,mime_type:blob.type||'application/octet-stream',file_size:blob.size,source_workspace:'video_editor'}).select().single()
  if(ins.error){await db.storage.from('personal-gallery').remove([path]);throw new Error(ins.error.message)}
  setGalleryItems(old=>[ins.data,...old])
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
  const durationSeconds=await readMediaDuration(file)
  const {error}=await db.from('video_assets').insert({owner_id:userId,project_id:projectId,title:assetTitle||file.name,file_name:file.name,storage_path:path,mime_type:file.type,file_size:file.size,duration_seconds:durationSeconds})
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
  const {error}=await db.from('video_timeline_items').insert({owner_id:userId,project_id:projectId,asset_id:asset.id,track_type:kind,track_number:kind==='audio'?selectedAudioTrack:1,position_seconds:last,source_in_seconds:0,source_out_seconds:asset.duration_seconds,title:asset.title})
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
 async function updateClip(clip:Clip,field:'position_seconds'|'source_in_seconds'|'source_out_seconds'|'volume'|'fade_in_seconds'|'fade_out_seconds'|'playback_rate',value:number){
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
 async function renderVoice(exportFile:boolean){
  const clip=clips.find(x=>x.id===selectedClipId),asset=clip&&assets.find(a=>a.id===clip.asset_id);
  if(!clip||clip.track_type!=='audio'||!asset){setMessage('Select an audio clip on the timeline first.');return}
  setVoiceBusy(true);
  try{
   const {data,error}=await db.storage.from('video-editing-assets').createSignedUrl(asset.storage_path,900);if(error||!data?.signedUrl)throw new Error(error?.message||'Cannot access source audio.');
   const res=await fetch(data.signedUrl);if(!res.ok)throw new Error('Audio download failed.');
   const bytes=await res.arrayBuffer(),AC=window.AudioContext||(window as any).webkitAudioContext,OC=(window as any).OfflineAudioContext||(window as any).webkitOfflineAudioContext;if(!AC||!OC)throw new Error('Web Audio processing is unavailable.');
   const ctx=new AC(),decoded=await ctx.decodeAudioData(bytes),start=Math.max(0,clip.source_in_seconds),end=Math.min(decoded.duration,clip.source_out_seconds??decoded.duration),duration=end-start;if(duration<=0)throw new Error('Invalid clip duration.');
   const off=new OC(decoded.numberOfChannels,Math.ceil(duration*decoded.sampleRate),decoded.sampleRate),src=off.createBufferSource();src.buffer=decoded;src.playbackRate.value=voicePitch;
   let node:AudioNode=src;
   if(voiceFx.includes('eq')){const eq=off.createBiquadFilter();eq.type=voicePreset==='deep'||voicePreset==='monster'?'lowshelf':'peaking';eq.frequency.value=voicePreset==='radio'?1800:voicePreset==='chipmunk'?3200:180;eq.gain.value=(voicePreset==='deep'?9:5)*voiceIntensity;node.connect(eq);node=eq}
   if(voiceFx.includes('distortion')||voicePreset==='robot'||voicePreset==='alien'){const sh=off.createWaveShaper(),curve=new Float32Array(44100),amount=(voicePreset==='robot'?90:55)*voiceIntensity;for(let i=0;i<curve.length;i++){const x=i*2/curve.length-1;curve[i]=(1+amount/100)*x/(1+amount/100*Math.abs(x))}sh.curve=curve;sh.oversample='4x';node.connect(sh);node=sh}
   const gain=off.createGain();node.connect(gain);gain.connect(off.destination);
   if(voiceFx.includes('echo')||voiceFx.includes('reverb')||voicePreset==='cinematic'){const delay=off.createDelay(2),feedback=off.createGain(),wet=off.createGain();delay.delayTime.value=voiceFx.includes('echo')?.28:.17;feedback.gain.value=.16*voiceIntensity;wet.gain.value=.3*voiceIntensity;gain.connect(delay);delay.connect(wet);wet.connect(off.destination);delay.connect(feedback);feedback.connect(delay)}
   src.start(0,start,duration);const rendered=await off.startRendering(),channels=rendered.numberOfChannels,len=rendered.length,buffer=new ArrayBuffer(44+len*channels*2),view=new DataView(buffer),str=(o:number,v:string)=>{for(let i=0;i<v.length;i++)view.setUint8(o+i,v.charCodeAt(i))};str(0,'RIFF');view.setUint32(4,buffer.byteLength-8,true);str(8,'WAVE');str(12,'fmt ');view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels,true);view.setUint32(24,rendered.sampleRate,true);view.setUint32(28,rendered.sampleRate*channels*2,true);view.setUint16(32,channels*2,true);view.setUint16(34,16,true);str(36,'data');view.setUint32(40,len*channels*2,true);for(let c=0;c<channels;c++){const d=rendered.getChannelData(c);for(let i=0;i<len;i++){const v=Math.max(-1,Math.min(1,d[i]));view.setInt16(44+(i*channels+c)*2,v<0?v*32768:v*32767,true)}}
   const blob=new Blob([buffer],{type:'audio/wav'}),url=URL.createObjectURL(blob);if(exportFile){const a=document.createElement('a');a.href=url;a.download=asset.title.replace(/\.[^.]+$/,'')+'-voice-effect.wav';a.click();setMessage('Processed WAV exported. Original recording preserved.')}else{const player=new Audio(url);player.onended=()=>URL.revokeObjectURL(url);await player.play();setMessage('Processed voice preview playing.')}await ctx.close();
  }catch(e){setMessage(e instanceof Error?e.message:'Voice processing failed.')}finally{setVoiceBusy(false)}
 }
 async function exportAudioMixdown(){
  const audioClips=clips.filter(c=>c.track_type==='audio')
  if(!audioClips.length){setMessage('Add audio clips to A1–A4 before creating a mixdown.');return}
  setVoiceBusy(true);setMessage('Preparing multitrack audio mix…')
  let context:AudioContext|undefined
  try{
   const AudioCtx=window.AudioContext||(window as any).webkitAudioContext
   const Offline=(window as any).OfflineAudioContext||(window as any).webkitOfflineAudioContext
   if(!AudioCtx||!Offline)throw new Error('This browser does not support offline audio rendering.')
   context=new AudioCtx()
   const prepared=await Promise.all(audioClips.map(async clip=>{
    const asset=assets.find(a=>a.id===clip.asset_id)
    if(!asset)throw new Error('A timeline audio clip is missing its source asset.')
    const {data,error}=await db.storage.from('video-editing-assets').createSignedUrl(asset.storage_path,900)
    if(error||!data?.signedUrl)throw new Error(error?.message||'Could not access '+asset.title)
    const response=await fetch(data.signedUrl)
    if(!response.ok)throw new Error('Could not download '+asset.title+' for mixing.')
    const decoded=await context!.decodeAudioData(await response.arrayBuffer())
    const start=Math.max(0,clip.source_in_seconds||0)
    const end=Math.min(decoded.duration,clip.source_out_seconds??decoded.duration)
    const rate=Math.min(4,Math.max(.25,clip.playback_rate??1))
    const duration=Math.max(0,(end-start)/rate)
    return {clip,decoded,start,end,rate,duration,asset}
   }))
   const totalSeconds=Math.max(...prepared.map(x=>x.clip.position_seconds+x.duration))
   if(!Number.isFinite(totalSeconds)||totalSeconds<=0||totalSeconds>900)throw new Error('Mixdown must be between 0 and 15 minutes. Shorten the timeline before exporting.')
   const sampleRate=44100,frameCount=Math.ceil(totalSeconds*sampleRate)
   const offline=new Offline(2,frameCount,sampleRate)
   for(const item of prepared){
    if(item.duration<=0)continue
    const source=offline.createBufferSource()
    source.buffer=item.decoded
    source.playbackRate.value=item.rate
    const gain=offline.createGain()
    const volume=Math.max(0,Math.min(2,item.clip.volume??1))
    const fadeIn=Math.max(0,item.clip.fade_in_seconds??0),fadeOut=Math.max(0,item.clip.fade_out_seconds??0)
    const startAt=Math.max(0,item.clip.position_seconds)
    const endAt=startAt+item.duration
    gain.gain.setValueAtTime(0,0)
    gain.gain.setValueAtTime(volume,startAt+Math.min(fadeIn,item.duration))
    if(fadeIn>0){gain.gain.setValueAtTime(0,startAt);gain.gain.linearRampToValueAtTime(volume,startAt+Math.min(fadeIn,item.duration))}
    if(fadeOut>0){gain.gain.setValueAtTime(volume,Math.max(startAt,endAt-Math.min(fadeOut,item.duration)));gain.gain.linearRampToValueAtTime(0,endAt)}
    source.connect(gain);gain.connect(offline.destination)
    source.start(startAt,item.start,Math.max(.001,item.end-item.start))
   }
   const rendered=await offline.startRendering()
   const channels=2,len=rendered.length
   const buffer=new ArrayBuffer(44+len*channels*2),view=new DataView(buffer)
   const write=(offset:number,value:string)=>{for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i))}
   write(0,'RIFF');view.setUint32(4,buffer.byteLength-8,true);write(8,'WAVE');write(12,'fmt ')
   view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,channels,true)
   view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*channels*2,true)
   view.setUint16(32,channels*2,true);view.setUint16(34,16,true);write(36,'data');view.setUint32(40,len*channels*2,true)
   for(let i=0;i<len;i++)for(let c=0;c<channels;c++){
    const sample=Math.max(-1,Math.min(1,rendered.getChannelData(Math.min(c,rendered.numberOfChannels-1))[i]))
    view.setInt16(44+(i*channels+c)*2,sample<0?sample*32768:sample*32767,true)
   }
   const blob=new Blob([buffer],{type:'audio/wav'}),url=URL.createObjectURL(blob)
   const link=document.createElement('a');link.href=url;link.download=(project?.title||'ADEVERSE-project').replace(/[^a-z0-9-_]+/gi,'-')+'-audio-mix.wav';link.click()
   window.setTimeout(()=>URL.revokeObjectURL(url),60000)
   setMessage('Multitrack mixdown exported as WAV · '+audioClips.length+' clips · '+formatTime(totalSeconds)+'.')
  }catch(error){setMessage(error instanceof Error?error.message:'Audio mixdown failed.')}
  finally{if(context)await context.close().catch(()=>{});setVoiceBusy(false)}
 }
 async function renderVideo(){
  if(!projectId||!clips.some(x=>x.track_type==='video')){setMessage('Add at least one video clip to V1 before rendering.');return}
  if(typeof MediaRecorder==='undefined'||!HTMLCanvasElement.prototype.captureStream){setMessage('This browser cannot record a canvas stream. Try a current Chrome browser on HTTPS.');return}
  setRendering(true);setRenderProgress(0);setMessage('Preparing your video timeline…')
  const cleanupVideos:HTMLVideoElement[]=[]
  let audioContext:AudioContext|undefined,recorder:MediaRecorder|undefined
  try{
   const ratioValue=project?.aspect_ratio||'16:9',parts=ratioValue.split(':').map(Number),rw=parts[0]||16,rh=parts[1]||9
   const resolution=Number(exportQuality),width=rw>=rh?resolution:Math.round(resolution*rw/rh),height=rw>=rh?Math.round(resolution*rh/rw):resolution
   const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height
   const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Canvas rendering is unavailable.')
   const fps=Math.min(60,Math.max(24,Number(exportFps)||30))
   const videoClips=clips.filter(x=>x.track_type==='video').sort((a,b)=>a.position_seconds-b.position_seconds)
   const audioClips=clips.filter(x=>x.track_type==='audio')
   const overlayClips=clips.filter(x=>x.track_type==='overlay')
   const assetById=new Map(assets.map(a=>[a.id,a]))
   const preparedVideos=await Promise.all(videoClips.map(async clip=>{
    const asset=assetById.get(clip.asset_id);if(!asset)throw new Error('Missing source asset: '+clip.title)
    const {data,error}=await db.storage.from('video-editing-assets').createSignedUrl(asset.storage_path,1800)
    if(error||!data?.signedUrl)throw new Error(error?.message||'Could not access '+asset.title)
    const el=document.createElement('video');el.crossOrigin='anonymous';el.src=data.signedUrl;el.muted=true;el.playsInline=true;el.preload='auto'
    cleanupVideos.push(el);await new Promise<void>((resolve,reject)=>{el.onloadedmetadata=()=>resolve();el.onerror=()=>reject(new Error('Could not decode video '+asset.title));el.load()})
    const out=Math.min(el.duration,clip.source_out_seconds??el.duration),duration=Math.max(0,(out-clip.source_in_seconds)/Math.max(.25,Math.min(4,clip.playback_rate??1)))
    return {clip,el,duration}
   }))
   const preparedOverlays=await Promise.all(overlayClips.map(async clip=>{
    const asset=assetById.get(clip.asset_id);if(!asset)return {clip,image:null as HTMLImageElement|null}
    if(!asset.mime_type.startsWith('image/'))return {clip,image:null as HTMLImageElement|null}
    const {data,error}=await db.storage.from('video-editing-assets').createSignedUrl(asset.storage_path,1800)
    if(error||!data?.signedUrl)throw new Error(error.message)
    const image=new Image();image.crossOrigin='anonymous';image.src=data.signedUrl;await new Promise<void>((resolve,reject)=>{image.onload=()=>resolve();image.onerror=()=>reject(new Error('Could not decode overlay image '+asset.title))})
    return {clip,image}
   }))
   const total=Math.max(...preparedVideos.map(x=>x.clip.position_seconds+x.duration),...audioClips.map(x=>{const a=assetById.get(x.asset_id);return x.position_seconds+Math.max(0,((x.source_out_seconds??a?.duration_seconds??x.source_in_seconds+5)-x.source_in_seconds)/Math.max(.25,x.playback_rate??1))}))
   if(!Number.isFinite(total)||total<=0||total>300)throw new Error('Video export is limited to 5 minutes per render on this browser. Split longer projects into sections.')
   const canvasStream=canvas.captureStream(fps)
   let mixedStream=canvasStream
   if(audioClips.length){
    const AC=window.AudioContext||(window as any).webkitAudioContext
    if(!AC)throw new Error('Audio mixing is unavailable in this browser.')
    audioContext=new AC()
    const destination=audioContext.createMediaStreamDestination()
    const audioPrepared=await Promise.all(audioClips.map(async clip=>{
     const asset=assetById.get(clip.asset_id);if(!asset)throw new Error('Missing audio asset: '+clip.title)
     const {data,error}=await db.storage.from('video-editing-assets').createSignedUrl(asset.storage_path,1800)
     if(error||!data?.signedUrl)throw new Error(error.message)
     const response=await fetch(data.signedUrl);if(!response.ok)throw new Error('Could not download audio '+asset.title)
     const decoded=await audioContext!.decodeAudioData(await response.arrayBuffer())
     return {clip,decoded}
    }))
    const now=audioContext.currentTime+.25
    audioPrepared.forEach(({clip,decoded})=>{
     const source=audioContext!.createBufferSource(),gain=audioContext!.createGain()
     source.buffer=decoded;source.playbackRate.value=Math.max(.25,Math.min(4,clip.playback_rate??1))
     const from=Math.max(0,clip.source_in_seconds),to=Math.min(decoded.duration,clip.source_out_seconds??decoded.duration)
     const duration=(to-from)/source.playbackRate.value,at=now+Math.max(0,clip.position_seconds),volume=Math.max(0,Math.min(2,clip.volume??1))
     const fi=Math.min(duration,Math.max(0,clip.fade_in_seconds??0)),fo=Math.min(duration,Math.max(0,clip.fade_out_seconds??0))
     gain.gain.setValueAtTime(fi?0:volume,at);if(fi>0)gain.gain.linearRampToValueAtTime(volume,at+fi)
     if(fo>0){gain.gain.setValueAtTime(volume,at+Math.max(0,duration-fo));gain.gain.linearRampToValueAtTime(0,at+duration)}
     source.connect(gain);gain.connect(destination);source.start(at,from,Math.max(.01,to-from))
    })
    mixedStream=new MediaStream([...canvasStream.getVideoTracks(),...destination.stream.getAudioTracks()])
    await audioContext.resume()
   }
   const mime=['video/mp4;codecs=avc1.42E01E,mp4a.40.2','video/mp4','video/webm;codecs=vp9,opus','video/webm;codecs=vp8,opus','video/webm'].find(x=>MediaRecorder.isTypeSupported(x))
   if(!mime)throw new Error('No supported MP4 or WebM recording format was found in this browser.')
   const chunks:BlobPart[]=[];recorder=new MediaRecorder(mixedStream,{mimeType:mime,videoBitsPerSecond:Number(exportBitrate)*1000000,audioBitsPerSecond:192000})
   const finished=new Promise<Blob>((resolve,reject)=>{recorder!.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};recorder!.onerror=()=>reject(new Error('Browser video encoder stopped unexpectedly.'));recorder!.onstop=()=>resolve(new Blob(chunks,{type:mime}))})
   recorder.start(1000)
   const started=performance.now(),frameMs=1000/fps
   const drawFrame=async()=>{
    const t=Math.min(total,(performance.now()-started)/1000)
    ctx.fillStyle='#05070b';ctx.fillRect(0,0,width,height)
    const active=[...preparedVideos].reverse().find(x=>t>=x.clip.position_seconds&&t<x.clip.position_seconds+x.duration)
    if(active){
     const target=active.clip.source_in_seconds+(t-active.clip.position_seconds)*Math.max(.25,Math.min(4,active.clip.playback_rate??1))
     if(Math.abs(active.el.currentTime-target)>.07){active.el.currentTime=Math.min(active.el.duration-.01,Math.max(0,target));await new Promise<void>(resolve=>{const done=()=>{active.el.removeEventListener('seeked',done);resolve()};active.el.addEventListener('seeked',done);window.setTimeout(done,120)})}
     const style=getVisualStyle(active.clip,t),scale=Number(style.scale??1)
     ctx.save();if(style.wipeDirection){const cut=width*Math.max(0,Math.min(1,Number(style.wipeProgress??1)));ctx.beginPath();ctx.rect(style.wipeDirection==='left'?width-cut:0,0,cut,height);ctx.clip()}ctx.globalAlpha=Number(style.opacity??1);ctx.filter=String(style.filter||'none');ctx.translate(width/2,height/2);ctx.rotate((Number(style.rotation)||0)*Math.PI/180)
     const w=width*scale,h=height*scale,srcW=active.el.videoWidth||width,srcH=active.el.videoHeight||height,ratio=Math.min(w/srcW,h/srcH),dw=srcW*ratio,dh=srcH*ratio
     ctx.drawImage(active.el,-dw/2,-dh/2,dw,dh);ctx.restore()
     const v=active.clip.visual_settings||{},title=v.title
     if(title){ctx.save();ctx.globalAlpha=Number(v.opacity??100)/100;ctx.fillStyle=v.titleColor||'#fff';ctx.font='800 '+Math.max(14,Number(v.titleSize)||32)+'px system-ui,sans-serif';ctx.textAlign=v.titleAlign||'center';ctx.shadowColor='#000';ctx.shadowBlur=8;const tx=v.titleAlign==='left'?width*.08:v.titleAlign==='right'?width*.92:width/2;ctx.fillText(String(title).slice(0,120),tx,height*.48,width*.84);ctx.restore()}
    }
    for(const item of preparedOverlays){const clip=item.clip,begin=clip.position_seconds,end=begin+Math.max(.1,(clip.source_out_seconds??5)-clip.source_in_seconds);if(item.image&&t>=begin&&t<end){ctx.save();ctx.globalAlpha=Number(clip.visual_settings?.opacity??100)/100;ctx.drawImage(item.image,0,0,width,height);ctx.restore()}const title=clip.visual_settings?.title;if(title&&t>=begin&&t<end){ctx.save();ctx.fillStyle=clip.visual_settings.titleColor||'#fff';ctx.font='800 '+Number(clip.visual_settings.titleSize||32)+'px system-ui,sans-serif';ctx.textAlign=clip.visual_settings.titleAlign||'center';ctx.shadowColor='#000';ctx.shadowBlur=8;ctx.fillText(String(title).slice(0,120),width/2,height*.48,width*.84);ctx.restore()}}
    setRenderProgress(Math.min(99,Math.round(t/total*100)))
    if(t<total){await new Promise<void>(resolve=>window.setTimeout(resolve,Math.max(0,frameMs-(performance.now()-started-t*1000))));await drawFrame()}
   }
   await drawFrame()
   recorder.stop()
   const blob=await finished
   if(blob.size<1024)throw new Error('The rendered file is empty. Check the source media and try again.')
   const ext=mime.includes('mp4')?'mp4':'webm',fileName=(project?.title||'ADEVERSE-Video').replace(/[^a-z0-9-_]+/gi,'-')+'-final.'+ext,url=URL.createObjectURL(blob),link=document.createElement('a')
   link.href=url;link.download=fileName;link.click();window.setTimeout(()=>URL.revokeObjectURL(url),60000)
   await saveRenderedToGallery(blob,fileName)
   setRenderProgress(100);setMessage('Video export complete and saved to Personal Gallery · '+ext.toUpperCase()+' · '+(blob.size/1024/1024).toFixed(1)+' MB.')
  }catch(error){if(recorder&&recorder.state!=='inactive')recorder.stop();setMessage(error instanceof Error?error.message:'Video render failed.')}
  finally{cleanupVideos.forEach(v=>{v.pause();v.removeAttribute('src');v.load()});if(audioContext)await audioContext.close().catch(()=>{});setRendering(false)}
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
  const state={clips:clips.map(({asset_id,track_type,track_number,position_seconds,source_in_seconds,source_out_seconds,title,visual_settings,volume,fade_in_seconds,fade_out_seconds,playback_rate})=>({asset_id,track_type,track_number,position_seconds,source_in_seconds,source_out_seconds,title,visual_settings:visual_settings??{},volume:volume??1,fade_in_seconds:fade_in_seconds??0,fade_out_seconds:fade_out_seconds??0,playback_rate:playback_rate??1})),aspect_ratio:project?.aspect_ratio,frame_rate:project?.frame_rate}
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
 async function dropClipOnTrack(event:DragEvent<HTMLDivElement>,track:'video'|'audio'|'overlay',trackNumber=1){
  event.preventDefault()
  const id=event.dataTransfer.getData('text/plain')
  const clip=clips.find(c=>c.id===id)
  if(!clip)return
  const rect=event.currentTarget.getBoundingClientRect()
  let position=Math.max(0,(event.clientX-rect.left+event.currentTarget.scrollLeft)/timelineZoom)
  if(snapEnabled)position=Math.round(position*4)/4
  const {error}=await db.from('video_timeline_items').update({track_type:track,track_number:trackNumber,position_seconds:Number(position.toFixed(3))}).eq('id',clip.id)
  if(error)setMessage('Could not move clip: '+error.message)
  else{setMessage('Clip moved to '+track.toUpperCase()+' at '+formatTime(position)+(snapEnabled?' · snapped to 0.25 s':''));await loadProject(projectId)}
 }
 if(studioView==='import')return <CreativeStudioStart kind="video" templates={videoTemplates.map(t=>({id:t.id,name:t.name,category:t.category,width:t.width,height:t.height,background:t.background,foreground:t.foreground,headline:t.headline,subtitle:t.subtitle,variant:t.variant}))} templateCategories={videoTemplateCategories.map(x=>({id:x,label:x}))} onChooseTemplate={id=>{const t=videoTemplates.find(x=>x.id===id);if(!t)return;setActiveVideoTemplate(t.id);setRatio(t.aspect);setFps(String(t.fps));setTitle(t.name+' Project');setDescription('Started from the '+t.name+' video template.');setStudioView('editor');setMessage(t.name+' template selected. Create the project to begin editing.')}} onClose={onClose} projects={projects.map(x=>({id:x.id,title:x.title}))} galleryItems={galleryItems.map(x=>({id:x.id,title:x.title,file_name:x.file_name,mime_type:x.mime_type}))} onUpload={f=>{setFile(f);setAssetTitle(f.name);setStudioView('editor');setMessage('Media selected. Create or open a project, then add it to your media bin.')}} onImportGallery={id=>{setGallerySelection(id);void (async()=>{const item=galleryItems.find(x=>x.id===id);if(!item)return;const {data,error}=await db.storage.from('personal-gallery').createSignedUrl(item.storage_path,900);if(error||!data?.signedUrl){setMessage(error?.message||'Could not open Personal Gallery file.');return}const response=await fetch(data.signedUrl);if(!response.ok){setMessage('Could not download selected gallery file.');return}const blob=await response.blob();setFile(new File([blob],item.file_name,{type:item.mime_type||blob.type}));setAssetTitle(item.title||item.file_name);setStudioView('editor');setMessage('Media imported. Add it to the project media bin when ready.')})()}} onOpenProject={id=>{setProjectId(id);setStudioView('editor')}} onStartNew={()=>{setProjectId('');setFile(null);setTitle('');setDescription('');setStudioView('editor')}}/>;
 return <div className="ve-editor">
  <header className="ve-topbar">
   <button className="ve-brand" onClick={()=>setStudioView('import')}><ArrowLeft size={17}/><Clapperboard size={20}/><span><b>ADEVERSE</b><small>VIDEO STUDIO</small></span></button>
   <button className="ve-sidebar-toggle" onClick={()=>setSidebarCollapsed(v=>!v)} title={sidebarCollapsed?'Expand editing sidebar':'Collapse editing sidebar'} aria-label="Toggle editing sidebar">{sidebarCollapsed?'☰':'⇤'}</button><div className="ve-project-name"><Film size={15}/><span>{project?.title||'Untitled editing project'}</span><small>{project?project.aspect_ratio+' · '+project.frame_rate+' fps':'New project'}</small></div><select aria-label="Continue unfinished video project" className="ve-project-resume" value={projectId} onChange={e=>setProjectId(e.target.value)}><option value="">Saved projects</option>{projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select>
   <nav className="ve-mode-tabs">{['Media','Cut','Edit','Color','Audio','Export'].map(tab=><button key={tab} className={workspaceTab===tab?'active':''} onClick={()=>{setWorkspaceTab(tab);if(tab==='Media'||tab==='Audio')setLibraryTab(tab);if(tab==='Color')setInspectorTab('Color');if(tab==='Export')setMessage('Run Export Doctor, then use Render video below to create a WebM or MP4 delivery.')}}>{tab}</button>)}</nav>
   <div className="ve-top-actions"><span>1080p · {project?.frame_rate||24} fps</span><button disabled={!projectId||busy} onClick={()=>void saveProjectCheckpoint()}>Save project</button><button onClick={()=>{setWorkspaceTab('Export');document.getElementById('ve-render-panel')?.scrollIntoView({behavior:'smooth',block:'center'})}} className="ve-export-btn">Export</button><button className="ve-icon-btn" onClick={onClose} aria-label="Close editor"><X size={17}/></button></div>
  </header>
  <main className={"ve-editor-main "+(sidebarCollapsed?"sidebar-collapsed":"")}>
   <aside className="ve-library">
    <nav className="ve-library-nav">{['Media','Templates','Audio','Text','Transitions','Effects','AI Tools'].map(tab=><button key={tab} className={libraryTab===tab?'active':''} onClick={()=>setLibraryTab(tab)}>{tab==='Media'?<Film/>:tab==='Templates'?<Clapperboard/>:tab==='Audio'?<Music2/>:tab==='Text'?'T':tab==='Transitions'?'◈':tab==='Effects'?'✧':<Clapperboard/>}<span>{tab}</span></button>)}</nav>
    <section className="ve-library-content">
     <div className="ve-library-heading"><h2>{libraryTab}</h2><span>{libraryTab==='Media'?assets.length+' items':libraryTab==='Templates'?videoTemplates.length+' templates':libraryTab==='Audio'?assets.filter(a=>a.mime_type.startsWith('audio/')).length+' audio files':'Workspace'}</span></div>
     {libraryTab==='Media'||libraryTab==='Audio'?<>
      <input className="ve-search" placeholder="Search media…" onChange={e=>setSearchMedia(e.target.value.toLowerCase())}/>
      <select aria-label="Import from Personal Gallery" value={gallerySelection} onChange={e=>setGallerySelection(e.target.value)}><option value="">Personal Gallery</option>{galleryItems.map(x=><option key={x.id} value={x.id}>{x.title||x.file_name}</option>)}</select><button className="ve-import-button" disabled={!gallerySelection||!projectId} onClick={()=>void importFromPersonalGallery()}>Import gallery file</button><label className="ve-import-button"><Upload size={15}/> Import media<input type="file" accept={libraryTab==='Audio'?'audio/*':'video/*,audio/*,image/*'} onChange={e=>setFile(e.target.files?.[0]??null)}/></label>
      {file&&<div className="ve-pending-file"><span>{file.name}</span><button disabled={busy||!projectId} onClick={()=>void upload()}>{busy?'Adding…':'Add'}</button></div>}
      <div className="ve-media-grid">{assets.filter(a=>(libraryTab!=='Audio'||a.mime_type.startsWith('audio/'))&&((a.title+' '+a.file_name).toLowerCase().includes(searchMedia))).map(a=><article key={a.id} className={previewAsset?.id===a.id?'selected':''}><button className="ve-media-thumb" onClick={()=>void preview(a)}>{a.mime_type.startsWith('audio/')?<Music2/>:a.mime_type.startsWith('image/')?<Film/>:<Video/>}<small>{a.mime_type.split('/')[1]?.toUpperCase()}</small></button><b title={a.title}>{a.title}</b><div><button onClick={()=>void preview(a)}>Preview</button><button onClick={()=>void addToTimeline(a)}><Plus size={13}/> Add</button><button onClick={()=>void deleteAsset(a)} aria-label={'Delete '+a.title}><Trash2 size={12}/></button></div></article>)}</div>
      {!assets.length&&<p className="ve-empty">Import footage, audio and images to start your edit.</p>}
     </>:libraryTab==='Templates'?<div className="ve-video-template-panel"><div className="ve-template-intro"><b>Video Template Centre</b><small>Choose a project format and creative direction. Your timeline and editing tools stay fully editable.</small></div><div className="ve-video-template-grid">{videoTemplates.map(t=><button key={t.id} className={activeVideoTemplate===t.id?'active':''} onClick={()=>{setActiveVideoTemplate(t.id);setRatio(t.aspect);setFps(String(t.fps));if(projectId)void db.from('video_projects').update({aspect_ratio:t.aspect,frame_rate:t.fps}).eq('id',projectId).then(({error}:any)=>{if(error)setMessage(error.message);else setProjects(old=>old.map(p=>p.id===projectId?{...p,aspect_ratio:t.aspect,frame_rate:t.fps}:p))});setMessage(t.name+' template selected · '+t.aspect+' · '+t.fps+' fps. Continue editing with the full timeline and tools.')}}><span style={{background:t.background,color:t.foreground,aspectRatio:t.width+'/'+t.height}}><b>{t.headline}</b><small>{t.subtitle}</small></span><strong>{t.name}</strong><small>{t.category} · {t.aspect} · {t.fps} fps</small></button>)}</div></div>:<div className="ve-tool-placeholder"><Clapperboard/><b>{libraryTab} tools</b><p>{libraryTab==='Text'?'Titles, lower thirds and animated captions are planned for the next editing phase.':libraryTab==='Transitions'?'Transition controls will be connected to the render pipeline.':libraryTab==='Effects'?'Effects, masks, chroma key and grading controls are being built.': 'AI-assisted scene detection, transcription and smart edits will be added without blocking core editing.'}</p></div>}
    </section>
   </aside>
   <section className="ve-stage">
    {!project&&<form className="ve-new-project" onSubmit={createProject}><h2>{activeVideoTemplate?'Start with '+(videoTemplates.find(t=>t.id===activeVideoTemplate)?.name||'your template'):'Start a new edit'}</h2><p>Create your project workspace before importing footage. Your selected template sets the starting format; all edits remain yours.</p><label>Project name<input required value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Summer campaign"/></label><div><label>Aspect ratio<select value={ratio} onChange={e=>setRatio(e.target.value)}><option>16:9</option><option>9:16</option><option>1:1</option><option>4:5</option><option>21:9</option></select></label><label>Frame rate<select value={fps} onChange={e=>setFps(e.target.value)}><option>24</option><option>25</option><option>30</option><option>50</option><option>60</option></select></label></div><label>Description<input value={description} onChange={e=>setDescription(e.target.value)} placeholder="What are you creating?"/></label><button disabled={busy}>{busy?'Creating…':'Create project'}</button></form>}
    <div className="ve-stage-toolbar"><span>{project?.title||'Create a project to begin'}</span><div><select aria-label="Preview aspect ratio" value={project?.aspect_ratio||ratio} onChange={e=>{setRatio(e.target.value);if(projectId)void db.from('video_projects').update({aspect_ratio:e.target.value}).eq('id',projectId).then(({error}:any)=>{if(error)setMessage(error.message);else setProjects(old=>old.map(p=>p.id===projectId?{...p,aspect_ratio:e.target.value}:p))})}}><option>16:9</option><option>9:16</option><option>1:1</option><option>4:5</option><option>21:9</option></select><span>Fit</span></div></div>
    <div className="ve-canvas"><div className="ve-canvas-inner" style={{aspectRatio:(project?.aspect_ratio||'16:9').replace(':',' / ')}}><VisualPreview clip={clips.find(x=>x.id===selectedClipId&&x.track_type==='overlay')}/>{previewUrl&&previewAsset?(previewAsset.mime_type.startsWith('video/')?<video key={previewAsset.id} ref={videoRef} src={previewUrl} controls playsInline style={getVisualStyle(clips.find(x=>x.id===selectedClipId),currentTime)} onLoadedMetadata={e=>{const clip=clips.find(x=>x.id===selectedClipId);if(clip)e.currentTarget.currentTime=clip.source_in_seconds+Math.max(0,currentTime-clip.position_seconds)}} onPlay={()=>setIsPlaying(true)} onPause={()=>setIsPlaying(false)} onEnded={()=>setIsPlaying(false)} onTimeUpdate={e=>{const clip=clips.find(x=>x.id===selectedClipId);setCurrentTime(clip?clip.position_seconds+(e.currentTarget.currentTime-clip.source_in_seconds):e.currentTarget.currentTime)}}/>:previewAsset.mime_type.startsWith('audio/')?<div className="ve-audio-preview"><Music2/><audio ref={audioRef} src={previewUrl} controls onLoadedMetadata={e=>{const clip=clips.find(x=>x.id===selectedClipId);if(clip){e.currentTarget.currentTime=clip.source_in_seconds;e.currentTarget.playbackRate=clip.playback_rate??1;e.currentTarget.volume=clip.volume??1}}} onTimeUpdate={e=>{const clip=clips.find(x=>x.id===selectedClipId);if(!clip)return;const elapsed=e.currentTarget.currentTime-clip.source_in_seconds,duration=Math.max(0,(clip.source_out_seconds??previewAsset.duration_seconds??e.currentTarget.duration)-clip.source_in_seconds);let envelope=1;if((clip.fade_in_seconds??0)>0&&elapsed<Number(clip.fade_in_seconds))envelope=Math.min(envelope,Math.max(0,elapsed/Number(clip.fade_in_seconds)));if((clip.fade_out_seconds??0)>0&&duration-elapsed<Number(clip.fade_out_seconds))envelope=Math.min(envelope,Math.max(0,(duration-elapsed)/Number(clip.fade_out_seconds)));e.currentTarget.volume=Math.max(0,Math.min(1,(clip.volume??1)*envelope))}}/></div>:<img src={previewUrl} alt={previewAsset.title}/>):<div className="ve-canvas-empty"><Film/><b>Preview monitor</b><span>Select a clip or import media to preview your footage.</span></div>}</div></div>
    <div className="ve-transport"><span>{formatTime(currentTime)} / {formatTime(timelineDuration)}</span><button onClick={()=>setCurrentTime(0)} title="Go to start">|◀</button><button onClick={()=>setCurrentTime(Math.max(0,currentTime-1))} title="Back one second">◀</button><button onClick={()=>{const v=videoRef.current;if(!v)return;if(isPlaying){v.pause();setIsPlaying(false)}else{void v.play().catch(()=>setMessage('Playback could not start. Tap the video preview to allow playback.'))}}} title={isPlaying?'Pause preview':'Play preview'}>{isPlaying?'Ⅱ':'▶'}</button><button onClick={()=>setCurrentTime(Math.min(timelineDuration,currentTime+1))} title="Forward one second">▶</button><button onClick={()=>setCurrentTime(timelineDuration)} title="Go to end">▶|</button><input type="range" min="0" max={timelineDuration} step=".05" value={Math.min(currentTime,timelineDuration)} onChange={e=>setCurrentTime(Number(e.target.value))}/></div>
   </section>
   <aside className="ve-inspector">
    <nav>{['Video','Audio','Color','Effects'].map(tab=><button key={tab} className={inspectorTab===tab?'active':''} onClick={()=>setInspectorTab(tab)}>{tab}</button>)}</nav>
    {inspectorTab==='Video'?<><h3>Transform</h3><div className="ve-inspector-row"><label>Position X<input type="number" placeholder="0"/></label><label>Position Y<input type="number" placeholder="0"/></label></div><label className="ve-inspector-control">Scale <input type="range" min="10" max="300" defaultValue="100"/> <span>100%</span></label><label className="ve-inspector-control">Opacity <input type="range" min="0" max="100" defaultValue="100"/> <span>100%</span></label><label className="ve-inspector-control">Rotation <input type="range" min="-180" max="180" defaultValue="0"/> <span>0°</span></label><h3>Clip tools</h3><p>Select a timeline clip, position the playhead, then use Split or Trim.</p><div className="ve-inspector-actions">{(()=>{const selected=clips.find(x=>x.id===selectedClipId);return selected?<><button onClick={()=>void splitClip(selected)}><Scissors/> Split at playhead</button><button onClick={()=>void duplicateClip(selected)}><Plus/> Duplicate</button><button onClick={()=>void trimClipToPlayhead(selected,'in')}>Trim start</button><button onClick={()=>void trimClipToPlayhead(selected,'out')}>Trim end</button><button onClick={()=>void removeClip(selected)}>Remove clip</button><label className="ve-clip-number">Timeline start (s)<input type="number" min="0" step="0.05" defaultValue={selected.position_seconds} key={selected.id+'-position'} onBlur={e=>{const value=Number(e.currentTarget.value);if(Number.isFinite(value)&&value!==selected.position_seconds)void updateClip(selected,'position_seconds',value)}}/></label><label className="ve-clip-number">Source In (s)<input type="number" min="0" step="0.05" defaultValue={selected.source_in_seconds} key={selected.id+'-in'} onBlur={e=>{const value=Number(e.currentTarget.value);if(Number.isFinite(value)&&value!==selected.source_in_seconds)void updateClip(selected,'source_in_seconds',value)}}/></label><label className="ve-clip-number">Source Out (s)<input type="number" min="0" step="0.05" defaultValue={selected.source_out_seconds??assets.find(a=>a.id===selected.asset_id)?.duration_seconds??''} key={selected.id+'-out'} onBlur={e=>{const value=Number(e.currentTarget.value);if(Number.isFinite(value)&&value!==(selected.source_out_seconds??assets.find(a=>a.id===selected.asset_id)?.duration_seconds??null))void updateClip(selected,'source_out_seconds',value)}}/></label></>:<small>Select a clip in the timeline to edit it.</small>})()}</div></>:inspectorTab==='Audio'?<><h3>Audio mixer</h3><label className="ve-clip-number">Import destination<select value={selectedAudioTrack} onChange={e=>setSelectedAudioTrack(Number(e.target.value))}><option value={1}>A1 · Music</option><option value={2}>A2 · Music / ambience</option><option value={3}>A3 · Voiceover</option><option value={4}>A4 · Sound effects</option></select></label>{(()=>{const selected=clips.find(x=>x.id===selectedClipId);return selected&&selected.track_type==='audio'?<div className="ve-inspector-actions"><label className="ve-inspector-control">Volume · {Math.round((selected.volume??1)*100)}%<input type="range" min="0" max="2" step=".01" value={selected.volume??1} onChange={e=>void updateClip(selected,'volume',Number(e.target.value))}/></label><label className="ve-clip-number">Fade in (seconds)<input type="number" min="0" max="30" step=".1" value={selected.fade_in_seconds??0} onChange={e=>void updateClip(selected,'fade_in_seconds',Math.max(0,Number(e.target.value)||0))}/></label><label className="ve-clip-number">Fade out (seconds)<input type="number" min="0" max="30" step=".1" value={selected.fade_out_seconds??0} onChange={e=>void updateClip(selected,'fade_out_seconds',Math.max(0,Number(e.target.value)||0))}/></label><label className="ve-clip-number">Playback speed<input type="number" min=".25" max="4" step=".05" value={selected.playback_rate??1} onChange={e=>void updateClip(selected,'playback_rate',Math.min(4,Math.max(.25,Number(e.target.value)||1)))}/></label><small>These settings are saved to the selected audio clip. Fade and gain are applied in the audio preview; full multi-track mixdown is part of the export renderer.</small></div>:<p>Select an audio clip on the timeline to adjust its mix.</p>})()}<h3>Multitrack Mixdown</h3><p>Render the A1–A4 timeline audio lanes together, including each clip's volume, fades and playback speed.</p><div className="ve-inspector-actions"><button disabled={voiceBusy||!clips.some(c=>c.track_type==='audio')} onClick={()=>void exportAudioMixdown()}>{voiceBusy?'Rendering mix…':'Export full audio mix · WAV'}</button></div><small>Exports the audio mix as a separate WAV file. This does not yet render the video picture or combine it into an MP4.</small><h3>Voice Changer Studio</h3><p>Process a selected audio clip while keeping its source recording unchanged.</p><label className="ve-clip-number">Character preset<select value={voicePreset} onChange={e=>{const p=e.target.value;setVoicePreset(p);setVoicePitch(p==='chipmunk'||p==='child'?1.35:p==='deep'||p==='monster' ? .78 : p==='oldman' ? .88 : 1)}}><option value="deep">Deep male</option><option value="female">Female-style tone</option><option value="child">Child-style pitch</option><option value="robot">Robot</option><option value="alien">Alien</option><option value="monster">Monster</option><option value="cartoon">Cartoon character</option><option value="chipmunk">Chipmunk</option><option value="oldman">Old man</option><option value="radio">Radio presenter</option><option value="telephone">Telephone</option><option value="cinematic">Cinematic narrator</option></select></label><label className="ve-inspector-control">Pitch / speed · {voicePitch.toFixed(2)}x<input type="range" min=".5" max="1.6" step=".02" value={voicePitch} onChange={e=>setVoicePitch(Number(e.target.value))}/></label><label className="ve-inspector-control">Effect intensity · {Math.round(voiceIntensity*100)}%<input type="range" min="0" max="1" step=".01" value={voiceIntensity} onChange={e=>setVoiceIntensity(Number(e.target.value))}/></label><div className="ve-voice-fx">{[{id:'eq',label:'EQ / tone'},{id:'reverb',label:'Reverb'},{id:'echo',label:'Echo'},{id:'distortion',label:'Distortion'}].map(x=><label key={x.id}><input type="checkbox" checked={voiceFx.includes(x.id)} onChange={e=>setVoiceFx(old=>e.target.checked?[...old,x.id]:old.filter(v=>v!==x.id))}/>{x.label}</label>)}</div><div className="ve-inspector-actions"><button disabled={voiceBusy} onClick={()=>void renderVoice(false)}>▶ Preview processed voice</button><button disabled={voiceBusy} onClick={()=>void renderVoice(true)}>Export processed WAV</button><button onClick={()=>{setVoicePreset('deep');setVoicePitch(1);setVoiceIntensity(.5);setVoiceFx([])}}>Reset</button></div><small>Working effects: pitch/speed, EQ, distortion, echo and reverb. AI character conversion, denoising, chorus and flanger require a later dedicated processing engine.</small><h3>Project audio</h3><span className="ve-inspector-note">{assets.filter(a=>a.mime_type.startsWith('audio/')).length} audio assets · {clips.filter(c=>c.track_type==='audio').length} timeline audio clips</span></>:inspectorTab==='Color'?<><h3>Color wheels</h3><div className="ve-color-placeholder"><span>◉</span><span>◉</span></div><p>Exposure, contrast, temperature, tint, curves and scopes are in the colour pipeline phase.</p></>:<><h3>Effects library</h3><p>Transitions, filters, masks, chroma key and compositing are being connected to the renderer.</p></>}
   </aside>
   <section className="ve-timeline-panel">
    <div className="ve-timeline-head"><div><h2>Timeline</h2><span>{clips.length} clips · {formatTime(timelineDuration)} sequence</span></div><div className="ve-timeline-tools"><button onClick={()=>setSnapEnabled(v=>!v)} aria-pressed={snapEnabled}>Snap {snapEnabled?'ON':'OFF'}</button><label>Zoom <input type="range" min="2" max="16" value={timelineZoom} onChange={e=>setTimelineZoom(Number(e.target.value))}/></label><button onClick={()=>void saveSnapshot()}>Save version</button></div></div>
    <div className="ve-timeline-scroll"><div className="ve-ruler-new" style={{width:Math.max(800,timelineDuration*timelineZoom)}}>{Array.from({length:Math.ceil(timelineDuration/10)+1},(_,i)=><span key={i} style={{left:i*10*timelineZoom}}>{formatTime(i*10)}</span>)}<div className="ve-playhead" style={{left:currentTime*timelineZoom}}/></div>
     {([{type:'overlay' as const,number:1,label:'TEXT / OVERLAY'},{type:'video' as const,number:1,label:'V1 · VIDEO'},...[1,2,3,4].map(number=>({type:'audio' as const,number,label:'A'+number+' · AUDIO'}))]).map(track=><div className="ve-track-new" key={track.type+track.number}><strong>{track.label}</strong><div className="ve-lane-new" style={{width:Math.max(800,timelineDuration*timelineZoom)}} onDragOver={e=>e.preventDefault()} onDrop={e=>void dropClipOnTrack(e,track.type,track.number)}>{ordered.filter(x=>x.track_type===track.type&&(track.type!=='audio'||x.track_number===track.number)).map(clip=><button key={clip.id} className={'ve-clip-new '+(selectedClipId===clip.id?'selected':'')} draggable onClick={()=>{setSelectedClipId(clip.id);setCurrentTime(clip.position_seconds);const asset=assets.find(a=>a.id===clip.asset_id);if(asset)void preview(asset)}} onDragStart={e=>{e.dataTransfer.setData('text/plain',clip.id);e.dataTransfer.effectAllowed='move'}} style={{left:clip.position_seconds*timelineZoom,width:Math.max(75,((clip.source_out_seconds??clip.source_in_seconds+5)-clip.source_in_seconds)*timelineZoom)}}><span>{clip.title}</span><small>{formatTime((clip.source_out_seconds??0)-clip.source_in_seconds)}</small></button>)}{track.type==='video'&&<div className="ve-playhead-line" style={{left:currentTime*timelineZoom}}/>}</div></div>)}
    </div>
    {!clips.length&&<p className="ve-empty">Add media to the timeline to begin arranging your story.</p>}
    <div className="ve-extra-tools"><details className="ve-creator-drawer"><summary><span>✦</span><b>Creator tools, AI & advanced workflows</b><small>AI assistant · subtitles · voice · snapshots · export tools</small></summary><VideoEditingAIAssistant projectId={projectId} userId={userId} clips={clips} assets={assets} onChanged={()=>void loadProject(projectId)} onStatus={setMessage}/><VideoVisualTools clip={clips.find(x=>x.id===selectedClipId)} currentTime={currentTime} onSaved={settings=>{setClips(old=>old.map(x=>x.id===selectedClipId?{...x,visual_settings:settings}:x));setMessage('Visual settings saved to this clip.')}}/>
     <section><h3>Creator tools</h3><div className="ve-extra-grid">
      <SubtitleStudio projectId={projectId}/><VoiceCloneStudio projectId={projectId}/><article className="ve-tts-card"><b>Text to Speech · Voice Cast</b><p>Turn a written script into spoken dialogue. Voice choices come from the voices installed or provided by your device and browser.</p><textarea value={ttsText} onChange={e=>setTtsText(e.target.value)} rows={4} maxLength={5000} placeholder="Write your narration or dialogue…"/><label>Speaker voice<select value={ttsVoiceURI} onChange={e=>setTtsVoiceURI(e.target.value)}>{ttsVoices.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} · {v.lang}{v.default?' · Default':''}</option>)}</select></label><div className="ve-tts-sliders"><label>Speed · {ttsRate.toFixed(2)}x<input type="range" min=".5" max="2" step=".05" value={ttsRate} onChange={e=>setTtsRate(Number(e.target.value))}/></label><label>Pitch · {ttsPitch.toFixed(2)}<input type="range" min=".5" max="2" step=".05" value={ttsPitch} onChange={e=>setTtsPitch(Number(e.target.value))}/></label></div><div className="ve-tts-actions"><button onClick={speakText} disabled={!ttsText.trim()}>▶ Play voice</button><button onClick={()=>{window.speechSynthesis.pause();setTtsStatus('Speech paused.')}}>Pause</button><button onClick={()=>{window.speechSynthesis.resume();setTtsStatus('Speech resumed.')}}>Resume</button><button onClick={()=>{window.speechSynthesis.cancel();setTtsStatus('Speech stopped.')}}>Stop</button></div><small>{ttsStatus} · {ttsVoices.length} device voices detected</small></article>
      <article><b><Mic size={13}/> Voiceover Booth</b><p>Record narration directly from your device microphone. Your take is saved as a private audio asset after you add it.</p><small>{recording?'Recording · '+formatTime(recordingSeconds):'Ready to record'}</small>{recording?<button onClick={stopVoiceover}>Stop recording</button>:<button onClick={startVoiceover}>Start voiceover</button>}</article>
      <article><b>Rhythm Forge</b><p>Detect candidate beat accents in an audio file.</p><select id="ve-rhythm-source" defaultValue=""><option value="">Choose audio</option>{assets.filter(a=>a.mime_type.startsWith('audio/')).map(a=><option key={a.id} value={a.id}>{a.title}</option>)}</select><button disabled={analysing} onClick={()=>{const el=document.getElementById('ve-rhythm-source') as HTMLSelectElement;const a=assets.find(x=>x.id===el.value);if(a)void analyseRhythm(a)}}>{analysing?'Analysing…':'Analyse rhythm'}</button><small>{beatMarkers.length} saved markers</small></article>
      <article><b>Time Machine</b><p>Save a recoverable timeline snapshot.</p><input value={snapshotLabel} onChange={e=>setSnapshotLabel(e.target.value)} aria-label="Snapshot name"/><button onClick={()=>void saveSnapshot()}>Save version</button>{snapshots.slice(0,3).map(x=><button key={x.id} onClick={()=>void restoreSnapshot(x)}>Restore: {x.label}</button>)}</article>
      <article><b>Edit DNA</b><p>Save reusable project format settings.</p><input value={dnaName} onChange={e=>setDnaName(e.target.value)} aria-label="Edit DNA name"/><button onClick={()=>void saveEditDNA()}>Save Edit DNA</button>{editDna.slice(0,3).map(x=><button key={x.id} onClick={()=>void applyEditDNA(x)}>Apply: {x.name}</button>)}</article>
      <article><b>FramePilot</b><p>Create alternate delivery formats.</p>{['9:16','1:1','4:5','16:9'].filter(x=>x!==project?.aspect_ratio).map(x=><button key={x} onClick={()=>void createFormatVariant(x)}>{x}</button>)}</article>
     </div></section>
     <section><div className="ve-extra-heading"><h3>Story Atlas</h3><span>{storyCards.length} scenes</span></div><div className="ve-story-mini">{storyCards.map(x=><button key={x.id} onClick={()=>setCurrentTime(x.position_seconds)}>Scene {x.sceneNumber} · {x.title||x.asset?.title||'Untitled'}</button>)}</div></section>
     <section id="ve-render-panel" className="ve-render-panel"><div><h3>Final Video Renderer</h3><p>Render the timeline with video cuts, overlay titles, clip transforms, colour filters and the A1–A4 audio mix. Exports a downloadable MP4 when supported by this browser, otherwise WebM.</p></div><div className="ve-export-settings"><label>Resolution<select value={exportQuality} onChange={e=>setExportQuality(e.target.value)}><option value="360">360p · 640×360</option><option value="480">480p · 854×480</option><option value="720">720p HD · 1280×720</option><option value="1080">1080p Full HD · 1920×1080</option><option value="1440">1440p QHD · 2560×1440</option><option value="2160">2160p 4K · 3840×2160</option></select></label><label>Frame rate<select value={exportFps} onChange={e=>setExportFps(e.target.value)}><option value="24">24 fps · Cinematic</option><option value="25">25 fps · PAL</option><option value="30">30 fps · Standard</option><option value="50">50 fps · Smooth</option><option value="60">60 fps · High motion</option></select></label><label>Video bitrate<select value={exportBitrate} onChange={e=>setExportBitrate(e.target.value)}><option value="1">1 Mbps · Low</option><option value="2">2 Mbps · Economy</option><option value="4">4 Mbps · Balanced</option><option value="6">6 Mbps · High</option><option value="8">8 Mbps · Very high</option><option value="12">12 Mbps · Full HD detail</option><option value="20">20 Mbps · QHD</option><option value="35">35 Mbps · 4K</option><option value="50">50 Mbps · Maximum</option></select></label></div><div className="ve-render-meta"><span>{clips.filter(x=>x.track_type==='video').length} video clips</span><span>{clips.filter(x=>x.track_type==='audio').length} audio clips</span><span>{exportQuality}p · {exportFps} fps</span><span>{exportBitrate} Mbps</span><span>{formatTime(timelineDuration)}</span></div><button disabled={rendering||!clips.some(x=>x.track_type==='video')} onClick={()=>void renderVideo()}>{rendering?'Rendering video…':'Render & Export Final Video'}</button>{rendering&&<div className="ve-render-progress"><div style={{width:renderProgress+'%'}}/><span>{renderProgress}%</span></div>}<small>Browser-based export · Recommended projects up to 5 minutes · Keep this tab open until rendering finishes.</small></section><section className="ve-doctor-mini"><div><h3>Export Doctor</h3><p>Check timeline integrity before preparing a delivery.</p></div><button onClick={()=>void runExportDoctor()}>Run check</button>{preflight&&<small>{preflight.severity.toUpperCase()} · {preflight.report.summary.blocking} blocking · {preflight.report.summary.warnings} warnings</small>}</section>
    </details></div>
   </section>
  </main>
  <footer className="ve-editor-footer"><span><ShieldCheck size={14}/> PRIVATE PROJECT · AUTO-SAVED TIMELINE METADATA</span><span>Browser-based MP4 / WebM rendering · Keep this tab open during export.</span></footer>
  {message&&<div className="ve-toast" role="status">{message}<button onClick={()=>setMessage('')}><X size={14}/></button></div>}
 </div>
}
