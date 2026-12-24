import {useEffect,useRef,useState} from 'react'
import type {FormEvent} from 'react'
import {ArrowLeft,Download,ImagePlus,RotateCcw,SlidersHorizontal,LayoutTemplate,WandSparkles,Bot,Send,Check,LoaderCircle,Undo2,Redo2,FlipHorizontal} from 'lucide-react'
import {supabase} from './lib/supabase'
import './photo-editing-studio.css'
import {photoTemplateCategories,photoTemplates} from './photo-template-catalog'

const looks=[
 ['natural','Natural','Everyday',''],['iphone-vivid','iPhone Vivid','iPhone-inspired','saturate(1.3) contrast(1.08) brightness(1.04)'],['iphone-warm','iPhone Warm','iPhone-inspired','saturate(1.1) sepia(.16) contrast(1.05)'],['iphone-cool','iPhone Cool','iPhone-inspired','saturate(1.08) hue-rotate(7deg) contrast(1.08)'],['iphone-natural-skin','Natural Skin','iPhone-inspired','saturate(1.04) brightness(1.03) contrast(1.02)'],['iphone-portrait','Portrait Depth','iPhone-inspired','contrast(1.08) saturate(1.08)'],['pixel-natural','Pixel Natural','Pixel-inspired','saturate(1.12) contrast(1.1) brightness(1.02)'],['pixel-rich','Pixel Rich','Pixel-inspired','saturate(1.38) contrast(1.14)'],['pixel-night','Pixel Night','Pixel-inspired','brightness(1.12) contrast(1.16) saturate(1.12)'],['pixel-hdr','Computational HDR','Pixel-inspired','contrast(1.28) brightness(1.06) saturate(1.12)'],['pixel-detail','Realistic Detail','Pixel-inspired','contrast(1.16) saturate(1.04)'],['dslr-neutral','DSLR Neutral','DSLR & Pro','contrast(1.08) saturate(1.06)'],['dslr-rich','DSLR Rich','DSLR & Pro','contrast(1.16) saturate(1.18)'],['pro-matte','Pro Matte','DSLR & Pro','contrast(1.08) brightness(1.04) saturate(.9)'],['beauty-soft','Soft Beauty','Portrait & Beauty','brightness(1.1) contrast(.94) saturate(1.05)'],['beauty-glow','Beauty Glow','Portrait & Beauty','brightness(1.08) saturate(1.16)'],['cinematic','Cinematic','Movie Grades','contrast(1.2) saturate(.82) sepia(.12)'],['teal-orange','Teal & Orange','Movie Grades','contrast(1.2) saturate(1.18) sepia(.08)'],['movie-fade','Movie Fade','Movie Grades','contrast(1.08) saturate(.78) brightness(1.04)'],['film','35mm Film','Film & Vintage','sepia(.22) contrast(1.12) saturate(.82)'],['vintage','Vintage Fade','Film & Vintage','sepia(.35) contrast(.9) brightness(1.08)'],['kodak-warm','Warm Film','Film & Vintage','sepia(.18) saturate(1.12) contrast(1.08)'],['fuji-cool','Cool Film','Film & Vintage','hue-rotate(9deg) saturate(.92) contrast(1.08)'],['mono','Monochrome','Black & White','grayscale(1) contrast(1.12)'],['noir','Noir','Black & White','grayscale(1) contrast(1.5) brightness(.88)'],['silver','Silver Gelatin','Black & White','grayscale(1) contrast(1.25)'],['studio','Studio','Studio Light','brightness(1.06) contrast(1.18) saturate(1.06)'],['softbox','Softbox Light','Studio Light','brightness(1.12) contrast(1.02)'],['golden-hour','Golden Hour','Studio Light','sepia(.12) brightness(1.1) saturate(1.18)'],['night','Night Lift','Night & HDR','brightness(1.2) contrast(1.08) saturate(1.1)'],['hdr','HDR Pop','Night & HDR','contrast(1.3) saturate(1.2)'],['low-key','Low Key','Night & HDR','brightness(.82) contrast(1.25)'],['bokeh-glow','Glow & Lens','Lens & Light','brightness(1.08) contrast(1.08) saturate(1.1)'],['light-leak','Light Leak','Lens & Light','sepia(.16) brightness(1.1) saturate(1.16)'],['social-pop','Social Pop','Social Media','saturate(1.32) contrast(1.12) brightness(1.04)'],['soft-social','Soft Social','Social Media','brightness(1.06) contrast(.96) saturate(1.08)']
] as const
const templates=photoTemplates.map(t=>[t.id,t.name,t.width,t.height,t.headline,t.subtitle,t.background,t.foreground,t.layout,t.fontFamily] as const)

type EditorState={look:string;intensity:number;brightness:number;contrast:number;saturation:number;rotation:number;warmth:number;vignette:number;flip:boolean;template:string;headline:string;subtitle:string;fontFamily:string;textColor:string;backgroundColor:string;layout:string;textSize:number;bandOpacity:number;crop:string}
const initial:EditorState={look:'natural',intensity:100,brightness:100,contrast:100,saturation:100,rotation:0,warmth:0,vignette:0,flip:false,template:'',headline:'',subtitle:'',fontFamily:'Arial',textColor:'#ffffff',backgroundColor:'#14283d',layout:'bottom',textSize:100,bandOpacity:91,crop:'original'}
type AIAction={type:'set_look'|'adjust'|'set_template'|'set_text';look?:string;intensity?:number;brightness?:number;contrast?:number;saturation?:number;warmth?:number;vignette?:number;template?:string;headline?:string;subtitle?:string;reason?:string}
function parseAI(raw:string):{message:string;actions:AIAction[]}|null{const clean=raw.replace(/```(?:json)?/g,'').trim(),a=clean.indexOf('{'),b=clean.lastIndexOf('}');if(a<0||b<=a)return null;try{const v=JSON.parse(clean.slice(a,b+1));if(typeof v.message!=='string'||!Array.isArray(v.actions))return null;return{message:v.message,actions:v.actions.filter((x:any)=>x&&['set_look','adjust','set_template','set_text'].includes(x.type)).slice(0,12)}}catch{return null}}
export default function PhotoEditingStudio({onClose}:{onClose:()=>void}){
 const [file,setFile]=useState<File|null>(null),[url,setUrl]=useState(''),[s,setS]=useState<EditorState>(initial),[format,setFormat]=useState('image/png'),[message,setMessage]=useState('')
 const [history,setHistory]=useState<EditorState[]>([]),[future,setFuture]=useState<EditorState[]>([])
 const [galleryItems,setGalleryItems]=useState<any[]>([]),[gallerySelection,setGallerySelection]=useState(''),[photoProjects,setPhotoProjects]=useState<any[]>([]),[currentProjectId,setCurrentProjectId]=useState(''),[projectName,setProjectName]=useState('Untitled photo project'),[templateCategory,setTemplateCategory]=useState('all'),[sourceGalleryId,setSourceGalleryId]=useState('')
 const [aiOpen,setAiOpen]=useState(false),[draft,setDraft]=useState(''),[aiBusy,setAiBusy]=useState(false),[aiAnswer,setAiAnswer]=useState(''),[aiPlan,setAiPlan]=useState<AIAction[]>([])
 const canvas=useRef<HTMLCanvasElement>(null),imgRef=useRef<HTMLImageElement|null>(null)
 useEffect(()=>{void loadCreativeLibrary()},[])
 async function loadCreativeLibrary(){
  if(!supabase)return
  const {data:{user}}=await supabase.auth.getUser();if(!user)return
  const [g,p]=await Promise.all([supabase.from('personal_gallery_items').select('*').order('created_at',{ascending:false}).limit(100),supabase.from('photo_editing_projects').select('*').order('updated_at',{ascending:false}).limit(50)])
  if(!g.error)setGalleryItems(g.data??[])
  if(!p.error)setPhotoProjects(p.data??[])
 }
 async function saveBlobToGallery(blob:Blob,name:string){
  const {data:{user}}=await supabase!.auth.getUser();if(!user)throw new Error('Sign in to use Personal Gallery.')
  const path=user.id+'/'+Date.now()+'-'+name.replace(/[^a-zA-Z0-9._-]/g,'_')
  const up=await supabase!.storage.from('personal-gallery').upload(path,blob,{contentType:blob.type||'application/octet-stream'})
  if(up.error)throw new Error(up.error.message)
  const ins=await supabase!.from('personal_gallery_items').insert({owner_id:user.id,title:name.replace(/\.[^.]+$/,''),file_name:name,storage_path:path,mime_type:blob.type||'application/octet-stream',file_size:blob.size,source_workspace:'photo_editor'}).select().single()
  if(ins.error){await supabase!.storage.from('personal-gallery').remove([path]);throw new Error(ins.error.message)}
  setGalleryItems(old=>[ins.data,...old]);return ins.data
 }
 async function uploadMultiplePhotos(files:FileList|null){
  if(!files?.length)return
  const batch=Array.from(files).filter(x=>x.type.startsWith('image/'))
  if(!batch.length){setMessage('Choose image files.');return}
  setFile(batch[0]);setSourceGalleryId('');setCurrentProjectId('');setS(initial);setHistory([]);setFuture([])
  try{
   const saved=[]
   for(const image of batch)saved.push(await saveBlobToGallery(image,image.name))
   if(saved[0])setSourceGalleryId(saved[0].id)
   setMessage(batch.length+' image/design file(s) uploaded to Personal Gallery. The first image is loaded on the canvas; choose the others from the gallery list.')
  }catch(e){setMessage(e instanceof Error?e.message:'Some files could not be added to Personal Gallery.')}
 }
 async function importGalleryItem(){
  const item=galleryItems.find(x=>x.id===gallerySelection);if(!item)return
  const {data,error}=await supabase!.storage.from('personal-gallery').createSignedUrl(item.storage_path,900)
  if(error||!data?.signedUrl){setMessage(error?.message||'Could not open gallery file.');return}
  const response=await fetch(data.signedUrl);if(!response.ok){setMessage('Could not download gallery file.');return}
  const blob=await response.blob();setFile(new File([blob],item.file_name,{type:item.mime_type||blob.type}));setSourceGalleryId(item.id);setCurrentProjectId('');setS(initial);setHistory([]);setFuture([]);setMessage('Photo imported from Personal Gallery.')
 }
 async function saveToGallery(){
  const c=canvas.current;if(!c)return
  c.toBlob(async blob=>{if(!blob){setMessage('Could not prepare edited image.');return}try{await saveBlobToGallery(blob,'ADEVERSE-photo-'+Date.now()+'.png');setMessage('Edited image saved to Personal Gallery.')}catch(e){setMessage(e instanceof Error?e.message:'Gallery save failed.')}},'image/png')
 }
 async function savePhotoProject(){
  if(!file){setMessage('Upload or import a photo before saving.');return}
  const {data:{user}}=await supabase!.auth.getUser();if(!user){setMessage('Sign in to save projects.');return}
  try{
   let galleryId=sourceGalleryId
   if(!galleryId){const saved=await saveBlobToGallery(file,file.name);galleryId=saved.id;setSourceGalleryId(galleryId)}
   const payload={owner_id:user.id,title:projectName.trim()||'Untitled photo project',status:'draft',editor_state:s,source_gallery_item_id:galleryId,last_saved_at:new Date().toISOString()}
   const result=currentProjectId?await supabase!.from('photo_editing_projects').update(payload).eq('id',currentProjectId).select().single():await supabase!.from('photo_editing_projects').insert(payload).select().single()
   if(result.error)throw new Error(result.error.message)
   setCurrentProjectId(result.data.id);setPhotoProjects(old=>[result.data,...old.filter(x=>x.id!==result.data.id)]);setMessage('Project saved. You can continue it later.')
  }catch(e){setMessage(e instanceof Error?e.message:'Could not save photo project.')}
 }
 async function resumePhotoProject(id:string){
  const project=photoProjects.find(x=>x.id===id);if(!project)return
  const item=galleryItems.find(x=>x.id===project.source_gallery_item_id)
  if(!item){setMessage('The original photo is missing from Personal Gallery.');return}
  const {data,error}=await supabase!.storage.from('personal-gallery').createSignedUrl(item.storage_path,900)
  if(error||!data?.signedUrl){setMessage(error?.message||'Could not open saved project.');return}
  const response=await fetch(data.signedUrl);if(!response.ok){setMessage('Could not restore project photo.');return}
  const blob=await response.blob();setFile(new File([blob],item.file_name,{type:item.mime_type||blob.type}));setSourceGalleryId(item.id);setS({...initial,...project.editor_state});setCurrentProjectId(project.id);setProjectName(project.title);setHistory([]);setFuture([]);setMessage('Unfinished photo project restored.')
 }
 useEffect(()=>{if(!currentProjectId||!file)return;const timer=window.setTimeout(async()=>{const {error}=await supabase!.from('photo_editing_projects').update({editor_state:s,last_saved_at:new Date().toISOString()}).eq('id',currentProjectId);if(!error)setPhotoProjects(old=>old.map(p=>p.id===currentProjectId?{...p,editor_state:s}:p))},1500);return()=>window.clearTimeout(timer)},[s,currentProjectId,file])

 const selected=looks.find(x=>x[0]===s.look)??looks[0],groups=[...new Set(looks.map(x=>x[2]))],tpl=templates.find(x=>x[0]===s.template)
 function change(patch:Partial<EditorState>){setHistory(h=>[...h.slice(-29),s]);setFuture([]);setS(old=>({...old,...patch}))}
 useEffect(()=>{if(!file){setUrl('');imgRef.current=null;return}const u=URL.createObjectURL(file);setUrl(u);const img=new Image();img.onload=()=>{imgRef.current=img;draw()};img.src=u;return()=>URL.revokeObjectURL(u)},[file])
 useEffect(()=>{draw()},[s,url])
 function draw(){
  const c=canvas.current,img=imgRef.current;if(!c||!img)return
  const ratios:Record<string,number>={square:1,portrait:4/5,story:9/16,landscape:16/9,original:img.naturalWidth/img.naturalHeight}
  const ratio=ratios[s.crop]||img.naturalWidth/img.naturalHeight
  let cw=img.naturalWidth,ch=img.naturalHeight
  if(cw/ch>ratio)cw=ch*ratio;else ch=cw/ratio
  const t=templates.find(x=>x[0]===s.template),scale=t?Math.min(t[2]/cw,t[3]/ch):Math.min(1,1800/Math.max(cw,ch)),mw=t?.[2]??Math.round(cw*scale),mh=t?.[3]??Math.round(ch*scale),w=cw*scale,h=ch*scale;c.width=mw;c.height=mh
  const ctx=c.getContext('2d');if(!ctx)return
  const raw=selected[3].match(/[a-z-]+([^)]*)/g)??[]
  const fx=raw.map(v=>{const m=v.match(/^([a-z-]+)(([-d.]+)(.*))$/);if(!m)return v;const n=Number(m[2]);return m[1]+'('+(1+(n-1)*s.intensity/100)+m[3]+')'}).join(' ')
  ctx.save();ctx.translate(mw/2,mh/2);ctx.rotate(s.rotation*Math.PI/180);ctx.scale(s.flip?-1:1,1)
  ctx.filter=[fx,'brightness('+s.brightness+'%)','contrast('+s.contrast+'%)','saturate('+s.saturation+'%)','sepia('+Math.abs(s.warmth)/200+')'].join(' ')
  const sx=(img.naturalWidth-cw)/2,sy=(img.naturalHeight-ch)/2
  ctx.drawImage(img,sx,sy,cw,ch,-w/2,-h/2,w,h);ctx.restore();ctx.filter='none'
  if(s.warmth<0){ctx.fillStyle='rgba(70,130,220,'+Math.abs(s.warmth)/900+')';ctx.fillRect(0,0,mw,mh)}
  if(s.vignette>0){const g=ctx.createRadialGradient(mw/2,mh/2,Math.min(mw,mh)*.18,mw/2,mh/2,Math.max(mw,mh)*.72);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(1,'rgba(0,0,0,'+(s.vignette/100*.78)+')');ctx.fillStyle=g;ctx.fillRect(0,0,mw,mh)}
  if(t){const bandY=s.layout==='center'?mh*.34:s.layout==='top'?0:mh*.68,bandH=mh*.32;ctx.fillStyle=s.backgroundColor+'e8';ctx.globalAlpha=s.bandOpacity/100;ctx.fillRect(0,bandY,mw,bandH);ctx.globalAlpha=1;ctx.textAlign=s.layout==='left'?'left':s.layout==='right'?'right':'center';ctx.fillStyle=s.textColor;const tx=s.layout==='left'?mw*.09:s.layout==='right'?mw*.91:mw/2;ctx.font='700 '+Math.round(mw*.065*s.textSize/100)+'px '+s.fontFamily;ctx.fillText((s.headline||t[4]).toUpperCase(),tx,bandY+bandH*.47,mw*.82);ctx.font='400 '+Math.round(mw*.025*s.textSize/100)+'px '+s.fontFamily;ctx.fillText(s.subtitle||t[5],tx,bandY+bandH*.72,mw*.82);ctx.strokeStyle='rgba(255,255,255,.8)';ctx.lineWidth=Math.max(2,mw*.003);ctx.strokeRect(mw*.055,mh*.055,mw*.89,mh*.89)}
 }
 function autoEnhance(){
  const img=imgRef.current;if(!img){setMessage('Upload a photo before using Auto Improve.');return}
  const sample=document.createElement('canvas');sample.width=96;sample.height=96
  const ctx=sample.getContext('2d',{willReadFrequently:true});if(!ctx){setMessage('Photo analysis is unavailable in this browser.');return}
  ctx.drawImage(img,0,0,96,96);const pixels=ctx.getImageData(0,0,96,96).data
  let total=0,totalSq=0,colour=0,count=0
  for(let i=0;i<pixels.length;i+=4){const y=.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2];total+=y;totalSq+=y*y;colour+=(Math.max(pixels[i],pixels[i+1],pixels[i+2])-Math.min(pixels[i],pixels[i+1],pixels[i+2]));count++}
  const mean=total/count,spread=Math.sqrt(Math.max(0,totalSq/count-mean*mean)),colourfulness=colour/count
  const nextBrightness=Math.max(82,Math.min(122,Math.round(100+(126-mean)*.28)))
  const nextContrast=Math.max(92,Math.min(128,Math.round(108+(42-spread)*.25)))
  const nextSaturation=Math.max(92,Math.min(122,Math.round(108+(32-colourfulness)*.18)))
  change({look:'natural',intensity:100,brightness:nextBrightness,contrast:nextContrast,saturation:nextSaturation})
  setMessage('Auto Improve analysed overall exposure, contrast and colour. Review the preview and adjust to taste.')
 }
 function reset(){change(initial)}
 function undo(){if(!history.length)return;setFuture(f=>[s,...f]);setS(history[history.length-1]);setHistory(h=>h.slice(0,-1))}
 function redo(){if(!future.length)return;setHistory(h=>[...h,s]);setS(future[0]);setFuture(f=>f.slice(1))}
 function exportImage(){const c=canvas.current;if(!c)return;c.toBlob(b=>{if(!b){setMessage('Export failed.');return}const u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download='ADEVERSE-photo-'+Date.now()+'.'+(format==='image/jpeg'?'jpg':format==='image/webp'?'webp':'png');a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);setMessage('Export complete. Your original upload remains unchanged.')},format,.94)}
 async function askAI(e?:FormEvent){e?.preventDefault();const prompt=draft.trim();if(!prompt||aiBusy)return;if(!supabase){setMessage('Supabase is not configured.');return}const {data,error}=await supabase.auth.getSession(),token=data.session?.access_token;if(error||!token){setMessage('Sign in again to use the AI Photo Assistant.');return}
  setAiBusy(true);setAiPlan([]);setAiAnswer('');setDraft('')
  const instruction='You are ADEVERSE Photo Editing Assistant. Analyse the current photo-editing settings and user instruction. Return ONLY JSON: {"message":"short explanation","actions":[...]}. Allowed actions: {"type":"set_look","look":"one exact look ID from supplied list","intensity":number}; {"type":"adjust","brightness":number,"contrast":number,"saturation":number,"warmth":number,"vignette":number}; {"type":"set_template","template":"one exact template ID"}; {"type":"set_text","headline":"...","subtitle":"..."}. Do not claim you can remove objects, generate pixels, replace backgrounds, or perform AI retouching. For unsupported requests explain limitation and return actions []. Do not invent IDs. Keep values within supplied ranges.'
  try{const response=await fetch(import.meta.env.VITE_SUPABASE_URL+'/functions/v1/adeverse-ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+token,apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({assistant_key:'photo',conversation_id:null,message:instruction+'\nCURRENT SETTINGS: '+JSON.stringify(s)+'\nAVAILABLE LOOK IDS: '+looks.map(x=>x[0]).join(', ')+'\nAVAILABLE TEMPLATE IDS: '+templates.map(x=>x[0]).join(', ')+'\nUSER REQUEST: '+prompt})})
   if(!response.ok){const p=await response.json().catch(()=>({}));throw new Error(p?.error||'AI request failed ('+response.status+').')}if(!response.body)throw new Error('AI response stream unavailable.')
   const reader=response.body.getReader(),decoder=new TextDecoder();let buffer='',raw='',doneReceived=false
   const consume=(line:string)=>{if(!line.trim())return;const packet=JSON.parse(line);if(packet.type==='delta'&&typeof packet.text==='string')raw+=packet.text;if(packet.type==='error')throw new Error(packet.error||'AI request failed.');if(packet.type==='done'){doneReceived=true;if(typeof packet.answer==='string')raw=packet.answer}}
   while(true){const {value,done}=await reader.read();if(done)break;buffer+=decoder.decode(value,{stream:true});const lines=buffer.split('\n');buffer=lines.pop()||'';for(const line of lines)consume(line)}
   buffer+=decoder.decode();if(buffer.trim())consume(buffer);if(!doneReceived)throw new Error('AI stream ended unexpectedly. Retry.')
   const parsed=parseAI(raw);if(!parsed){setAiAnswer(raw||'The assistant returned no usable plan.');return}setAiAnswer(parsed.message);setAiPlan(parsed.actions)
  }catch(err){setMessage(err instanceof Error?err.message:'Photo AI request failed.')}finally{setAiBusy(false)}
 }
 function applyAI(){if(!aiPlan.length)return;for(const a of aiPlan){if(a.type==='set_look'&&looks.some(x=>x[0]===a.look))change({look:a.look!,intensity:Math.max(0,Math.min(150,Number(a.intensity??100)))});if(a.type==='adjust')change({brightness:clamp(a.brightness,0,200,s.brightness),contrast:clamp(a.contrast,0,200,s.contrast),saturation:clamp(a.saturation,0,200,s.saturation),warmth:clamp(a.warmth,-100,100,s.warmth),vignette:clamp(a.vignette,0,100,s.vignette)});if(a.type==='set_template'&&templates.some(x=>x[0]===a.template)){const t=templates.find(x=>x[0]===a.template)!;change({template:a.template!,headline:t[4],subtitle:t[5]})}if(a.type==='set_text')change({headline:String(a.headline??s.headline).slice(0,100),subtitle:String(a.subtitle??s.subtitle).slice(0,140)})}setAiPlan([]);setMessage('Approved AI adjustments applied to your preview. Export when satisfied.')}
 function clamp(v:number|undefined,min:number,max:number,fallback:number){return typeof v==='number'&&Number.isFinite(v)?Math.max(min,Math.min(max,v)):fallback}
 return <div className="photo-studio-overlay"><section className="photo-studio">
 <header className="photo-head"><button onClick={onClose}><ArrowLeft size={18}/> Back</button><div><small>ADEVERSE CREATIVE STUDIOS</small><h1>Premium Photo Editing Studio</h1><p>Camera looks · Professional adjustments · Editable design templates · AI-assisted editing</p></div><span>PRIVATE WORKSPACE</span></header>
 <div className="photo-toolbar"><label className="photo-upload"><ImagePlus size={17}/>{file?'Change photo':'Upload photo'}<input type="file" accept="image/*" multiple onChange={e=>void uploadMultiplePhotos(e.target.files)}/></label><label className="photo-upload">Upload design / artwork<input type="file" accept="image/*" onChange={e=>{const f=e.target.files?.[0];if(f){setFile(f);setSourceGalleryId('');setCurrentProjectId('');setS(initial);setHistory([]);setFuture([]);setMessage('Your design artwork is loaded as the editable canvas base.')}}}/></label><select aria-label="Personal Gallery images" value={gallerySelection} onChange={e=>setGallerySelection(e.target.value)}><option value="">Personal Gallery</option>{galleryItems.filter(x=>x.mime_type?.startsWith('image/')).map(x=><option key={x.id} value={x.id}>{x.title||x.file_name}</option>)}</select><button onClick={()=>void importGalleryItem()} disabled={!gallerySelection}>Import</button><input aria-label="Photo project title" value={projectName} onChange={e=>setProjectName(e.target.value)} placeholder="Project name"/><button onClick={()=>void savePhotoProject()} disabled={!file}>Save project</button><select aria-label="Resume unfinished project" value={currentProjectId} onChange={e=>void resumePhotoProject(e.target.value)}><option value="">Continue unfinished project</option>{photoProjects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select><button onClick={()=>void saveToGallery()} disabled={!file}>Save to Gallery</button><button onClick={undo} disabled={!history.length}><Undo2 size={15}/> Undo</button><button onClick={redo} disabled={!future.length}><Redo2 size={15}/> Redo</button><button onClick={autoEnhance} disabled={!file}><WandSparkles size={15}/> Auto Improve</button><button onClick={reset} disabled={!file}><RotateCcw size={15}/> Reset</button><label>Format <select value={format} onChange={e=>setFormat(e.target.value)}><option value="image/png">PNG</option><option value="image/jpeg">JPG</option><option value="image/webp">WebP</option></select></label><button className="photo-export" disabled={!file} onClick={exportImage}><Download size={16}/> Export image</button></div>
 <div className="photo-layout"><aside className="photo-controls"><h3><SlidersHorizontal size={16}/> CAMERA EFFECTS & FILTERS</h3><label>Effect intensity <b>{s.intensity}%</b><input type="range" min="0" max="150" value={s.intensity} onChange={e=>change({intensity:+e.target.value})}/></label>{groups.map(g=><div className="photo-group" key={g}><h4>{g}</h4><div>{looks.filter(x=>x[2]===g).map(x=><button className={s.look===x[0]?'selected':''} key={x[0]} onClick={()=>change({look:x[0]})}>{x[1]}</button>)}</div></div>)}
 <h3><SlidersHorizontal size={16}/> LIGHT & COLOUR LAB</h3>{([['Brightness','brightness',0,200],['Contrast','contrast',0,200],['Saturation','saturation',0,200],['Warmth','warmth',-100,100],['Vignette','vignette',0,100]] as const).map(([label,key,min,max])=><label key={key}>{label}<b>{s[key]}{key==='warmth'?'':'%'}</b><input type="range" min={min} max={max} value={s[key]} onChange={e=>change({[key]:+e.target.value})}/></label>)}
 <label>Rotation <b>{s.rotation}°</b><input type="range" min="-180" max="180" value={s.rotation} onChange={e=>change({rotation:+e.target.value})}/></label><button className="photo-tool-button" onClick={()=>change({flip:!s.flip})}><FlipHorizontal size={15}/> {s.flip?'Unflip image':'Flip horizontally'}</button><label>Composition crop<select value={s.crop} onChange={e=>change({crop:e.target.value})}><option value="original">Original ratio</option><option value="square">Square · 1:1</option><option value="portrait">Portrait · 4:5</option><option value="story">Story · 9:16</option><option value="landscape">Landscape · 16:9</option></select></label>
 <h3><LayoutTemplate size={16}/> TEMPLATES & DESIGN ENGINE</h3><label>Template category<select value={templateCategory} onChange={e=>setTemplateCategory(e.target.value)}><option value="all">All categories · 140 designs</option>{photoTemplateCategories.map(t=><option key={t.id} value={t.id}>{t.label} · 10 designs</option>)}</select></label><div className="photo-templates">{templates.filter(t=>templateCategory==='all'||t[0].startsWith(templateCategory+'-')).map(t=><button key={t[0]} className={s.template===t[0]?'selected':''} onClick={()=>change({template:t[0],headline:t[4],subtitle:t[5],backgroundColor:t[6],textColor:t[7],layout:t[8],fontFamily:t[9]})}>{t[1]}<small>{t[2]} × {t[3]}</small></button>)}</div>{tpl&&<><label>Headline<input value={s.headline} maxLength={100} onChange={e=>change({headline:e.target.value})}/></label><label>Subtitle<input value={s.subtitle} maxLength={140} onChange={e=>change({subtitle:e.target.value})}/></label><label>Typography<select value={s.fontFamily} onChange={e=>change({fontFamily:e.target.value})}><option>Arial</option><option>Georgia</option><option>Verdana</option><option>Impact</option><option>Trebuchet MS</option><option>Times New Roman</option></select></label><label>Text size <b>{s.textSize}%</b><input type="range" min="60" max="150" value={s.textSize} onChange={e=>change({textSize:+e.target.value})}/></label><label>Text colour<input type="color" value={s.textColor} onChange={e=>change({textColor:e.target.value})}/></label><label>Band colour<input type="color" value={s.backgroundColor} onChange={e=>change({backgroundColor:e.target.value})}/></label><label>Band opacity <b>{s.bandOpacity}%</b><input type="range" min="10" max="100" value={s.bandOpacity} onChange={e=>change({bandOpacity:+e.target.value})}/></label><label>Text layout<select value={s.layout} onChange={e=>change({layout:e.target.value})}><option value="bottom">Bottom band</option><option value="top">Top band</option><option value="center">Centre band</option><option value="left">Left aligned</option><option value="right">Right aligned</option></select></label><button className="photo-tool-button" onClick={()=>change({template:''})}>Remove template</button></>}</aside>
 <main className="photo-preview"><div className="photo-preview-head"><span>LIVE PREVIEW</span><span>{selected[1]}{tpl?' · '+tpl[1]:''}</span></div><div className="photo-canvas">{file?<canvas ref={canvas}/>:<div><ImagePlus size={42}/><h2>Your creative canvas</h2><p>Upload a photograph to begin.</p></div>}</div>
 <section className="photo-ai"><div className="photo-ai-title"><WandSparkles size={22}/><div><strong>AI Photo Editing Assistant</strong><p>Describe the look or design you want. Review its plan before applying.</p></div><button onClick={()=>setAiOpen(v=>!v)}>{aiOpen?'Close':'Open AI'}</button></div>{aiOpen&&<><form className="photo-ai-compose" onSubmit={askAI}><textarea rows={3} value={draft} onChange={e=>setDraft(e.target.value)} placeholder="e.g. Give this portrait a natural iPhone look, warm the lighting slightly and create a graduation design…"/><button disabled={aiBusy||!draft.trim()}>{aiBusy?<LoaderCircle size={16}/>:<Send size={16}/>} {aiBusy?'Thinking…':'Ask Photo Assistant'}</button></form>{aiAnswer&&<p className="photo-ai-answer"><Bot size={15}/> {aiAnswer}</p>}{aiPlan.length>0&&<div className="photo-ai-plan"><b>Proposed changes · {aiPlan.length}</b>{aiPlan.map((a,i)=><p key={i}>{a.type.replaceAll('_',' ')} · {a.reason||a.look||a.template||a.headline||'Adjustment proposal'}</p>)}<button onClick={()=>setAiPlan([])}>Discard</button><button onClick={applyAI}><Check size={15}/> Apply approved changes</button></div>}<small>AI can currently orchestrate the built-in editing and design controls. Generative object removal, background replacement and pixel-level AI retouching are not connected yet.</small></>}</section>
 {message&&<p className="photo-message">{message}</p>}</main></div></section></div>
}
