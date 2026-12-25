import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Download, ImagePlus, Plus, Sparkles, Trash2, Save, WandSparkles } from 'lucide-react'
import { supabase } from './lib/supabase'
import './ai-design-studio.css'

type DesignLayer = { id:string; kind:'text'|'rect'|'circle'; name:string; text:string; x:number; y:number; width:number; height:number; color:string; fontSize:number; opacity:number; rotation:number }
const makeLayer = (kind:DesignLayer['kind']):DesignLayer => ({id:'design-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),kind,name:kind==='text'?'Text layer':kind==='rect'?'Colour panel':'Circle accent',text:kind==='text'?'YOUR TEXT':'',x:50,y:kind==='text'?50:25,width:kind==='text'?76:30,height:kind==='text'?12:20,color:'#ffffff',fontSize:kind==='text'?54:20,opacity:kind==='rect'?72:100,rotation:0})
const starterLayers:DesignLayer[] = [
 {...makeLayer('text'),id:'headline',name:'Main headline',text:'YOUR BIG IDEA',x:50,y:67,width:84,height:15,fontSize:72},
 {...makeLayer('text'),id:'subtitle',name:'Supporting text',text:'A story worth sharing',x:50,y:79,width:80,height:8,fontSize:30}
]
function extractReply(payload:any):string {
 const candidates=[payload?.reply,payload?.message,payload?.response,payload?.content,payload?.data?.reply,payload?.data?.message,payload?.choices?.[0]?.message?.content]
 for(const value of candidates)if(typeof value==='string')return value
 return typeof payload==='string'?payload:JSON.stringify(payload)
}
export default function AIDesignStudio({onClose}:{onClose:()=>void}) {
 const canvasRef=useRef<HTMLCanvasElement>(null),imageRef=useRef<HTMLImageElement|null>(null)
 const [mode,setMode]=useState<'text'|'photo'>('text')
 const [prompt,setPrompt]=useState('')
 const [headline,setHeadline]=useState('YOUR BIG IDEA')
 const [subtitle,setSubtitle]=useState('A story worth sharing')
 const [background,setBackground]=useState('#102b42')
 const [accent,setAccent]=useState('#e5ad4b')
 const [textColor,setTextColor]=useState('#ffffff')
 const [width,setWidth]=useState(1080),[height,setHeight]=useState(1350)
 const [layers,setLayers]=useState<DesignLayer[]>(starterLayers)
 const [selected,setSelected]=useState('headline')
 const [photo,setPhoto]=useState<File|null>(null)
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('')
 const selectedLayer=layers.find(x=>x.id===selected)
 useEffect(()=>{
  const canvas=canvasRef.current;if(!canvas)return
  canvas.width=width;canvas.height=height
  const ctx=canvas.getContext('2d');if(!ctx)return
  ctx.fillStyle=background;ctx.fillRect(0,0,width,height)
  const draw=()=>{
   if(imageRef.current){const img=imageRef.current;const scale=Math.max(width/img.width,height/img.height);const w=img.width*scale,h=img.height*scale;ctx.save();ctx.globalAlpha=.84;ctx.drawImage(img,(width-w)/2,(height-h)/2,w,h);ctx.restore();ctx.fillStyle=background;ctx.globalAlpha=.35;ctx.fillRect(0,0,width,height);ctx.globalAlpha=1}
   ctx.save();ctx.strokeStyle=accent;ctx.lineWidth=Math.max(4,width*.006);ctx.strokeRect(width*.045,height*.04,width*.91,height*.92);ctx.restore()
   layers.forEach(layer=>{ctx.save();ctx.globalAlpha=layer.opacity/100;ctx.translate(width*layer.x/100,height*layer.y/100);ctx.rotate(layer.rotation*Math.PI/180);ctx.fillStyle=layer.color
    if(layer.kind==='rect')ctx.fillRect(-width*layer.width/200,-height*layer.height/200,width*layer.width/100,height*layer.height/100)
    if(layer.kind==='circle'){ctx.beginPath();ctx.arc(0,0,width*layer.width/200,0,Math.PI*2);ctx.fill()}
    if(layer.kind==='text'){ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='700 '+Math.max(16,layer.fontSize*width/1080)+'px Arial';ctx.shadowColor='rgba(0,0,0,.28)';ctx.shadowBlur=10;const words=layer.text.split(/\s+/);let line='',lines:string[]=[];const max=width*layer.width/100;for(const word of words){const test=line?line+' '+word:word;if(ctx.measureText(test).width>max&&line){lines.push(line);line=word}else line=test}if(line)lines.push(line);const lineHeight=Math.max(22,layer.fontSize*width/1080*1.18);lines.slice(0,4).forEach((text,i)=>ctx.fillText(text,0,(i-(Math.min(lines.length,4)-1)/2)*lineHeight))}
    ctx.restore()
   })
  }
  if(photo){const url=URL.createObjectURL(photo),img=new Image();img.onload=()=>{imageRef.current=img;draw();URL.revokeObjectURL(url)};img.onerror=()=>{setMessage('The selected photo could not be previewed.');URL.revokeObjectURL(url)};img.src=url}else{imageRef.current=null;draw()}
  return ()=>{imageRef.current=null}
 },[width,height,background,accent,textColor,layers,photo])
 function updateLayer(id:string,patch:Partial<DesignLayer>){setLayers(old=>old.map(layer=>layer.id===id?{...layer,...patch}:layer))}
 function addLayer(kind:DesignLayer['kind']){const next=makeLayer(kind);setLayers(old=>[...old,next]);setSelected(next.id)}
 async function generatePlan(){
  if(!prompt.trim()||busy)return
  const client=supabase
  if(!client){setMessage('AI service is not configured.');return}
  const {data:{session},error}=await client.auth.getSession()
  if(error||!session?.access_token){setMessage('Sign in again to use AI Design Studio.');return}
  setBusy(true);setMessage('')
  const instruction='You are ADEVERSE AI Design Director. Create a practical editable graphic layout from the user brief. You cannot see image pixels. Return ONLY JSON: {"message":"short design rationale","layers":[{"kind":"text|rect|circle","name":"...","text":"...","x":50,"y":50,"width":70,"height":15,"color":"#RRGGBB","fontSize":48,"opacity":100,"rotation":0}]}. Use 3 to 7 layers. Coordinates are centre percentages 0-100. Keep all numeric values within bounds: width/height 3-95, fontSize 12-100, opacity 0-100, rotation -180 to 180. Use high contrast, clean hierarchy, readable copy, balanced margins. Include the exact requested headline and supporting details when supplied. Do not claim to edit image pixels, remove objects or replace backgrounds. For photo posters, plan overlay layers only; the uploaded photo remains the background. Existing layers: '+JSON.stringify(layers)+'. Headline: '+headline+'. Subtitle: '+subtitle+'. Mode: '+mode+'. User brief: '+prompt
  try{
   const response=await fetch(import.meta.env.VITE_SUPABASE_URL+'/functions/v1/adeverse-ai',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token,apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY},body:JSON.stringify({assistant_key:'photo',conversation_id:null,message:instruction})})
   const payload=await response.json();if(!response.ok)throw new Error(payload?.error||payload?.message||'AI design request failed.')
   const raw=extractReply(payload);const clean=raw.replace(/```(?:json)?/g,'').trim();const start=clean.indexOf('{'),end=clean.lastIndexOf('}');if(start<0||end<=start)throw new Error('AI response did not contain a valid design plan.')
   const plan=JSON.parse(clean.slice(start,end+1));if(!Array.isArray(plan.layers))throw new Error('AI returned an incomplete design plan.')
   const safe=plan.layers.slice(0,8).filter((x:any)=>['text','rect','circle'].includes(x.kind)).map((x:any)=>({id:'ai-'+Date.now()+'-'+Math.random().toString(36).slice(2,7),kind:x.kind,name:String(x.name||'AI design layer').slice(0,50),text:String(x.text||'').slice(0,180),x:Math.max(0,Math.min(100,Number(x.x)||50)),y:Math.max(0,Math.min(100,Number(x.y)||50)),width:Math.max(3,Math.min(95,Number(x.width)||40)),height:Math.max(3,Math.min(95,Number(x.height)||12)),color:/^#[0-9a-f]{6}$/i.test(x.color)?x.color:accent,fontSize:Math.max(12,Math.min(100,Number(x.fontSize)||36)),opacity:Math.max(0,Math.min(100,Number(x.opacity)||100)),rotation:Math.max(-180,Math.min(180,Number(x.rotation)||0))} as DesignLayer))
   if(!safe.length)throw new Error('AI did not return any usable editable layers.')
   setLayers(safe);setSelected(safe[0].id);setMessage(String(plan.message||'Your editable design plan is ready.')+' You can edit every layer before export.')
  }catch(error){setMessage(error instanceof Error?error.message:'Could not generate the design.')}
  finally{setBusy(false)}
 }
 async function saveToGallery(){
  const canvas=canvasRef.current,client=supabase;if(!canvas||!client)return
  const {data:{user}}=await client.auth.getUser();if(!user){setMessage('Sign in to save to Personal Gallery.');return}
  canvas.toBlob(async blob=>{if(!blob){setMessage('Could not render the design.');return}try{const filename='ADEVERSE-AI-design-'+Date.now()+'.png',path=user.id+'/'+Date.now()+'-'+filename;const upload=await client.storage.from('personal-gallery').upload(path,blob,{contentType:'image/png'});if(upload.error)throw upload.error;const row=await client.from('personal_gallery_items').insert({owner_id:user.id,title:headline||'AI Design',file_name:filename,storage_path:path,mime_type:'image/png',file_size:blob.size,source_workspace:'ai_design_studio'});if(row.error){await client.storage.from('personal-gallery').remove([path]);throw row.error}setMessage('Design saved to your Personal Gallery.')}catch(error){setMessage(error instanceof Error?error.message:'Gallery save failed.')}},'image/png')
 }
 function exportDesign(){const canvas=canvasRef.current;if(!canvas)return;canvas.toBlob(blob=>{if(!blob){setMessage('Export failed.');return}const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='ADEVERSE-AI-design-'+Date.now()+'.png';link.click();URL.revokeObjectURL(url);setMessage('PNG export is ready.')},'image/png')}
 function saveDraft(){try{localStorage.setItem('adeverse-ai-design-draft',JSON.stringify({mode,prompt,headline,subtitle,background,accent,textColor,width,height,layers}));setMessage('Editable design draft saved on this device.')}catch{setMessage('Could not save draft on this device.')}}
 function restoreDraft(){try{const raw=localStorage.getItem('adeverse-ai-design-draft');if(!raw){setMessage('No saved AI design draft was found on this device.');return}const d=JSON.parse(raw);setMode(d.mode==='photo'?'photo':'text');setPrompt(d.prompt||'');setHeadline(d.headline||'');setSubtitle(d.subtitle||'');setBackground(d.background||'#102b42');setAccent(d.accent||'#e5ad4b');setTextColor(d.textColor||'#ffffff');setWidth(Number(d.width)||1080);setHeight(Number(d.height)||1350);setLayers(Array.isArray(d.layers)?d.layers:starterLayers);setMessage('Saved editable draft restored. Re-select the background photo if this was a photo poster.')}catch{setMessage('Saved draft could not be restored.')}}
 return <div className="ai-design-shell"><header className="ai-design-header"><button onClick={onClose}><ArrowLeft size={17}/> Back to Photo Studio</button><div><small>ADEVERSE CREATIVE STUDIOS</small><h1>AI Design Studio</h1><p>Turn a brief into an editable poster, flyer or social design.</p></div><span>EDITABLE DESIGN WORKSPACE</span></header><div className="ai-design-workspace"><aside className="ai-design-panel"><div className="ai-design-mode"><button className={mode==='text'?'active':''} onClick={()=>setMode('text')}>Text to Design</button><button className={mode==='photo'?'active':''} onClick={()=>setMode('photo')}>Photo to Poster</button></div><label>Design brief<textarea rows={4} value={prompt} onChange={e=>setPrompt(e.target.value)} placeholder="Describe the design style, audience, mood, details and layout you want…"/></label><label>Main headline<input value={headline} onChange={e=>setHeadline(e.target.value)} maxLength={100}/></label><label>Supporting text<input value={subtitle} onChange={e=>setSubtitle(e.target.value)} maxLength={160}/></label>{mode==='photo'&&<label className="ai-design-upload"><ImagePlus size={16}/> Choose background photo<input type="file" accept="image/*" onChange={e=>setPhoto(e.target.files?.[0]||null)}/></label>}<div className="ai-design-colours"><label>Background<input type="color" value={background} onChange={e=>setBackground(e.target.value)}/></label><label>Accent<input type="color" value={accent} onChange={e=>setAccent(e.target.value)}/></label><label>Text<input type="color" value={textColor} onChange={e=>setTextColor(e.target.value)}/></label></div><label>Canvas format<select value={width+'x'+height} onChange={e=>{const [w,h]=e.target.value.split('x').map(Number);setWidth(w);setHeight(h)}}><option value="1080x1350">Portrait poster · 4:5</option><option value="1080x1080">Square social · 1:1</option><option value="1080x1920">Story · 9:16</option><option value="1920x1080">Landscape · 16:9</option></select></label><button className="ai-design-generate" disabled={busy||!prompt.trim()} onClick={()=>void generatePlan()}>{busy?<Sparkles size={17}/>:<WandSparkles size={17}/>} {busy?'Creating editable layout…':'Generate with AI'}</button><div className="ai-design-actions"><button onClick={saveDraft}><Save size={15}/> Save draft</button><button onClick={restoreDraft}>Restore draft</button></div><small className="ai-design-note">AI plans editable design elements. The local canvas renders them. The AI does not receive or analyse your photo pixels.</small></aside><main className="ai-design-canvas-area"><div className="ai-design-canvas-toolbar"><b>LIVE DESIGN PREVIEW</b><div><button onClick={()=>addLayer('text')}><Plus size={14}/> Text</button><button onClick={()=>addLayer('rect')}>Panel</button><button onClick={()=>addLayer('circle')}>Circle</button><button onClick={exportDesign}><Download size={15}/> Export</button><button onClick={()=>void saveToGallery()}><Save size={15}/> Save to Gallery</button></div></div><div className="ai-design-canvas-wrap"><canvas ref={canvasRef}/></div>{message&&<p className="ai-design-message">{message}</p>}<section className="ai-design-layers"><header><div><b>Editable layers</b><small>{layers.length} elements · select any layer to edit it</small></div></header><div className="ai-design-layer-list">{layers.map(layer=><button className={selected===layer.id?'selected':''} key={layer.id} onClick={()=>setSelected(layer.id)}>{layer.kind==='text'?'T':layer.kind==='circle'?'◯':'▰'} {layer.name}</button>)}</div>{selectedLayer&&<div className="ai-design-layer-editor"><label>Layer name<input value={selectedLayer.name} onChange={e=>updateLayer(selectedLayer.id,{name:e.target.value})}/></label>{selectedLayer.kind==='text'&&<label>Text<input value={selectedLayer.text} onChange={e=>updateLayer(selectedLayer.id,{text:e.target.value})}/></label>}<label>Colour<input type="color" value={selectedLayer.color} onChange={e=>updateLayer(selectedLayer.id,{color:e.target.value})}/></label><label>X position<input type="range" min="0" max="100" value={selectedLayer.x} onChange={e=>updateLayer(selectedLayer.id,{x:+e.target.value})}/></label><label>Y position<input type="range" min="0" max="100" value={selectedLayer.y} onChange={e=>updateLayer(selectedLayer.id,{y:+e.target.value})}/></label><label>Width<input type="range" min="3" max="95" value={selectedLayer.width} onChange={e=>updateLayer(selectedLayer.id,{width:+e.target.value})}/></label><label>Opacity<input type="range" min="0" max="100" value={selectedLayer.opacity} onChange={e=>updateLayer(selectedLayer.id,{opacity:+e.target.value})}/></label>{selectedLayer.kind==='text'&&<label>Font size<input type="range" min="12" max="100" value={selectedLayer.fontSize} onChange={e=>updateLayer(selectedLayer.id,{fontSize:+e.target.value})}/></label>}<button className="ai-design-delete" onClick={()=>{setLayers(old=>old.filter(x=>x.id!==selectedLayer.id));setSelected('')}}><Trash2 size={14}/> Delete layer</button></div>}</section></main></div></div>
}
