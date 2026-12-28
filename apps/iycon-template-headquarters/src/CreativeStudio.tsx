import { useEffect, useRef, useState } from 'react';
import { jsPDF } from 'jspdf';
import { supabase } from './lib/supabase';

type Props={kind:'poster'|'invitation'; onSaved?:()=>void};
const presets = {
 poster: [
  {name:'Community announcement',title:'COMMUNITY ANNOUNCEMENT',subtitle:'Important information for our community',accent:'#d8ad54'},
  {name:'Event poster',title:'YOU ARE INVITED',subtitle:'Join us for a memorable community event',accent:'#d8ad54'},
  {name:'Programme poster',title:'COMMUNITY PROGRAMME',subtitle:'Together, we make a difference',accent:'#d8ad54'}
 ],
 invitation: [
  {name:'Formal invitation',title:'YOU ARE CORDIALLY INVITED',subtitle:'The pleasure of your company is requested',accent:'#d8ad54'},
  {name:'Executive meeting',title:'MEETING INVITATION',subtitle:'Your presence and contribution are valued',accent:'#d8ad54'},
  {name:'Celebration card',title:'PLEASE CELEBRATE WITH US',subtitle:'A special occasion for our community',accent:'#d8ad54'}
 ]
};
export default function CreativeStudio({kind,onSaved}:Props){
 const canvasRef=useRef<HTMLCanvasElement>(null);
 const [preset,setPreset]=useState(0);
 const [title,setTitle]=useState(presets[kind][0].title);
 const [subtitle,setSubtitle]=useState(presets[kind][0].subtitle);
 const [event,setEvent]=useState('IYCON — Iwo Youth Community of Nigeria');
 const [date,setDate]=useState('');
 const [venue,setVenue]=useState('');
 const [details,setDetails]=useState('');
 const [theme,setTheme]=useState('#173f6c');
 const [accent,setAccent]=useState('#d8ad54');
 const [photo,setPhoto]=useState('');
 const [logo,setLogo]=useState('');
 const [saving,setSaving]=useState(false);
 const [message,setMessage]=useState('');
 const [format,setFormat]=useState<'portrait'|'square'|'landscape'>('portrait');
 const size=format==='square'?[1080,1080]:format==='landscape'?[1600,900]:[1080,1350];
 useEffect(()=>{const p=presets[kind][preset];setTitle(p.title);setSubtitle(p.subtitle);setAccent(p.accent)},[kind,preset]);
 useEffect(()=>{
  const c=canvasRef.current;if(!c)return;c.width=size[0];c.height=size[1];const ctx=c.getContext('2d');if(!ctx)return;const context=ctx;
  const w=c.width,h=c.height;
  const gradient=context.createLinearGradient(0,0,w,h);gradient.addColorStop(0,theme);gradient.addColorStop(1,'#0b2340');context.fillStyle=gradient;context.fillRect(0,0,w,h);
  context.strokeStyle=accent;context.lineWidth=14;context.strokeRect(38,38,w-76,h-76);context.lineWidth=2;context.strokeRect(58,58,w-116,h-116);
  const draw=()=>{
   if(photo){const img=new Image();img.onload=()=>{const maxW=w*.72,maxH=h*.36,scale=Math.min(maxW/img.width,maxH/img.height);context.save();context.beginPath();context.roundRect(w*.14,h*.23,maxW,maxH,20);context.clip();context.drawImage(img,w*.14,h*.23,img.width*scale,img.height*scale);context.restore();text();};img.src=photo;}else text();
  };
  const text=()=>{
   if(logo){const im=new Image();im.onload=()=>{context.drawImage(im,w*.42,h*.08,w*.16,w*.16);drawText()};im.src=logo}else drawText();
  };
  const drawText=()=>{
   context.textAlign='center';context.fillStyle=accent;context.font='bold '+Math.round(w*.025)+'px Arial';context.fillText('IYCON • IWO COMMUNITY (UK & GLOBAL)',w/2,h*.18);
   context.fillStyle='#fff';context.font='bold '+Math.round(w*.065)+'px Georgia';wrap(title,w/2,h*(photo ? .66 : .39),w*.78,Math.round(w*.078));
   context.fillStyle='#f1e6d0';context.font=Math.round(w*.032)+'px Arial';wrap(subtitle,w/2,h*(photo ? .76 : .51),w*.76,Math.round(w*.045));
   context.fillStyle='#fff';context.font='bold '+Math.round(w*.034)+'px Arial';wrap(event,w/2,h*(photo ? .84 : .66),w*.8,Math.round(w*.05));
   context.font=Math.round(w*.029)+'px Arial';context.fillStyle='#f4d99c';
   const info=[date,venue,details].filter(Boolean);let y=h*.88;info.forEach(line=>{wrap(line,w/2,y,w*.8,Math.round(w*.042));y+=Math.round(w*.055)});
   context.fillStyle=accent;context.font='bold '+Math.round(w*.021)+'px Arial';context.fillText('ONE COMMUNITY. ONE VISION. ONE ORGANISED FUTURE.',w/2,h*.96);
  };
  function wrap(text:string,x:number,y:number,max:number,line:number){const words=text.split(/\s+/);let current='';const lines:string[]=[];for(const word of words){const test=(current+' '+word).trim();if(context.measureText(test).width>max&&current){lines.push(current);current=word}else current=test}if(current)lines.push(current);lines.forEach((v,i)=>context.fillText(v,x,y+i*line));}
  draw();
 },[kind,title,subtitle,event,date,venue,details,theme,accent,photo,logo,format]);
 const fileData=async(f?:File)=>{if(!f)return '';if(f.size>8*1024*1024)throw Error('Image must be under 8 MB.');return await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=()=>reject(Error('Unable to read image'));r.readAsDataURL(f)})};
 const download=async(type:'png'|'pdf')=>{const c=canvasRef.current;if(!c)return;if(type==='png'){const a=document.createElement('a');a.href=c.toDataURL('image/png');a.download=(title||kind)+'.png';a.click()}else{const pdf=new jsPDF({orientation:format==='landscape'?'landscape':'portrait',unit:'px',format:[c.width,c.height]});pdf.addImage(c.toDataURL('image/jpeg',.95),'JPEG',0,0,c.width,c.height);pdf.save((title||kind)+'.pdf')}};
 const save=async()=>{setSaving(true);setMessage('');try{const c=canvasRef.current;if(!c)throw Error('Preview is not ready.');const data={kind,title,subtitle,event,date,venue,details,theme,accent,photo,logo,format,design_png:c.toDataURL('image/png')};if(supabase){const {error}=await supabase.from('iycon_hq_documents').insert({title,category:kind==='poster'?'Poster Maker':'Invitation Card Maker',document_type:kind,content:data,status:'Design'});if(error)throw error;setMessage('Design saved to the shared IYCON workspace.')}else{const key='iyconhq_creative_designs';const old=JSON.parse(localStorage.getItem(key)||'[]');localStorage.setItem(key,JSON.stringify([{id:crypto.randomUUID(),...data,created_at:new Date().toISOString()},...old]));setMessage('Saved on this device. Add Supabase settings for shared cloud saving.')}onSaved?.()}catch(e){setMessage(e instanceof Error?e.message:'Could not save design.')}finally{setSaving(false)}};
 return <div className="creative-layout"><section className="editor-panel"><span className="eyebrow">DESIGN WORKSPACE</span><h2>{kind==='poster'?'Poster Maker':'Invitation Card Maker'}</h2><p className="creative-help">Create a polished IYCON design, preview it, and save a PNG or PDF directly to your device.</p>
 <label>Starting design<select value={preset} onChange={e=>setPreset(Number(e.target.value))}>{presets[kind].map((p,i)=><option value={i} key={p.name}>{p.name}</option>)}</select></label>
 <label>Canvas size<select value={format} onChange={e=>setFormat(e.target.value as typeof format)}><option value="portrait">Portrait poster / card</option><option value="square">Square social post</option><option value="landscape">Landscape banner</option></select></label>
 <label>Main heading<input value={title} onChange={e=>setTitle(e.target.value)}/></label><label>Subtitle<input value={subtitle} onChange={e=>setSubtitle(e.target.value)}/></label><label>Organisation / event name<input value={event} onChange={e=>setEvent(e.target.value)}/></label>
 <div className="two-fields"><label>Date / time<input value={date} onChange={e=>setDate(e.target.value)} placeholder="e.g. Saturday, 10 January • 10 AM"/></label><label>Venue<input value={venue} onChange={e=>setVenue(e.target.value)} placeholder="Venue or online platform"/></label></div>
 <label>Additional details<textarea rows={3} value={details} onChange={e=>setDetails(e.target.value)} placeholder="Registration, RSVP, contact or programme details"/></label>
 <div className="two-fields"><label>Background colour<input type="color" value={theme} onChange={e=>setTheme(e.target.value)}/></label><label>Accent colour<input type="color" value={accent} onChange={e=>setAccent(e.target.value)}/></label></div>
 <label>Upload event photograph<input type="file" accept="image/*" onChange={async e=>{try{setPhoto(await fileData(e.target.files?.[0]))}catch(err){setMessage(err instanceof Error?err.message:'Image upload failed')}}}/></label>
 <label>Upload IYCON / partner logo<input type="file" accept="image/*" onChange={async e=>{try{setLogo(await fileData(e.target.files?.[0]))}catch(err){setMessage(err instanceof Error?err.message:'Logo upload failed')}}}/></label>
 <div className="action-row"><button className="btn primary" onClick={()=>download('png')}>Download PNG</button><button className="btn light" onClick={()=>download('pdf')}>Download PDF</button><button className="btn gold" disabled={saving} onClick={save}>{saving?'Saving…':'Save design'}</button></div>{message&&<div className="notice-card"><span>{message}</span></div>}
 </section><section className="preview-panel"><div className="preview-head"><b>LIVE DESIGN PREVIEW</b><span>{size[0]} × {size[1]} px</span></div><div className="creative-canvas-wrap"><canvas ref={canvasRef}/></div></section></div>
}
