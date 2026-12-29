import { useEffect, useState } from 'react'
import { Check, Eraser, PenLine, RefreshCw } from 'lucide-react'
import './academic-signature-studio.css'
const readDefaultName=()=>{try{return localStorage.getItem('adeverse-letter-signature-name')||JSON.parse(localStorage.getItem('adeverse-letter-template-settings')||'{}').footerName||''}catch{return ''}}
const styles=[{id:'great-vibes',name:'Elegant Script',font:'Great Vibes'},{id:'allura',name:'Classic Signature',font:'Allura'},{id:'parisienne',name:'Formal Cursive',font:'Parisienne'},{id:'dancing',name:'Modern Flow',font:'Dancing Script'}]
export default function AcademicSignatureStudio(){
 const [name,setName]=useState(readDefaultName)
 const [style,setStyle]=useState(()=>localStorage.getItem('adeverse-letter-signature-style')||'great-vibes')
 const [ink,setInk]=useState(()=>localStorage.getItem('adeverse-letter-signature-ink')||'#124a38')
 const [saved,setSaved]=useState(()=>localStorage.getItem('adeverse-letter-signature')||'')
 const [status,setStatus]=useState('')
 useEffect(()=>{localStorage.setItem('adeverse-letter-signature-name',name)},[name])
 const selected=styles.find(x=>x.id===style)||styles[0]
 async function save(){
  if(!name.trim()){setStatus('Enter the exact name you want displayed in your signature.');return}
  try{
   await document.fonts.load('110px "'+selected.font+'"')
   const canvas=document.createElement('canvas');canvas.width=1500;canvas.height=380
   const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Signature preview is unavailable.')
   let size=142;ctx.textAlign='center';ctx.textBaseline='middle'
   do{ctx.font=size+'px "'+selected.font+'", cursive';if(ctx.measureText(name.trim()).width<1360)break;size-=4}while(size>54)
   ctx.fillStyle=ink;ctx.fillText(name.trim(),750,172)
   ctx.beginPath();ctx.moveTo(280,285);ctx.bezierCurveTo(480,330,970,315,1190,250);ctx.strokeStyle=ink;ctx.lineWidth=4;ctx.lineCap='round';ctx.stroke()
   const image=canvas.toDataURL('image/png');localStorage.setItem('adeverse-letter-signature',image);localStorage.setItem('adeverse-letter-signature-style',style);localStorage.setItem('adeverse-letter-signature-ink',ink);setSaved(image);setStatus('Refined signature saved and applied to supported academic document templates.')
   window.dispatchEvent(new CustomEvent('adeverse-academic-signature-change',{detail:{signature:image}}))
  }catch(error){setStatus(error instanceof Error?error.message:'Could not save this signature.')}
 }
 function clear(){localStorage.removeItem('adeverse-letter-signature');setSaved('');setStatus('Saved signature removed.')}
 return <section className="academic-signature-studio">
  <div className="academic-signature-heading"><div><span>PERSONAL SIGNATURE DESIGNER</span><h3>Create a refined digital signature</h3><p>Type your name and choose a polished script style. No finger-doodling required.</p></div><PenLine size={22}/></div>
  <label className="academic-signature-name">Name exactly as it should appear<input value={name} onChange={e=>setName(e.target.value)} placeholder="Enter your full name"/></label>
  <div className="academic-signature-styles">{styles.map(item=><button type="button" key={item.id} className={style===item.id?'selected':''} onClick={()=>setStyle(item.id)}><span style={{fontFamily:'"'+item.font+'",cursive'}}>{name||'Your Signature'}</span><small>{item.name}</small></button>)}</div>
  <div className="academic-signature-controls"><label>Ink colour<input type="color" value={ink} onChange={e=>setInk(e.target.value)}/></label><button type="button" onClick={save}><Check size={15}/> Save signature</button><button type="button" onClick={clear}><Eraser size={15}/> Clear saved</button></div>
  {saved&&<div className="academic-signature-saved"><span>SAVED SIGNATURE · TRANSPARENT PNG</span><img src={saved} alt="Saved refined digital signature"/></div>}
  {status&&<p className="academic-signature-status" role="status">{status}</p>}
  <small className="academic-signature-note">This is a stylised name signature, not a verified identity or institutional approval. Use it only on documents you are authorised to sign.</small>
 </section>
}
