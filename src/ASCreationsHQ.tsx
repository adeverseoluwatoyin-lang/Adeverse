import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { supabase } from './lib/supabase'
import { ArrowLeft, BriefcaseBusiness, Building2, CheckCircle2, ClipboardList, FileText, FolderKanban, Image, Plus, Receipt, Search, ShieldCheck, Sparkles, Trash2, Users, Video, WandSparkles, X } from 'lucide-react'
import './as-creations.css'

type Tab='Overview'|'Projects'|'Clients'|'Briefs'|'Studios'|'Office Records'|'Finance'|'Deliveries'|'Templates'|'Assets'
type Row={id:string;[key:string]:any}
const tabs:Tab[]=['Overview','Projects','Clients','Briefs','Studios','Office Records','Finance','Deliveries','Templates','Assets']
const studios=[
 {name:'Creative Management Office',desc:'Client relationships, enquiries, project coordination and business administration.',icon:Building2},
 {name:'Graphics Design Studio',desc:'Brand identities, flyers, posters, invitations, certificates and design briefs.',icon:Image},
 {name:'Celebration Studio',desc:'Birthdays, weddings, anniversaries, graduations and memorable occasions.',icon:Sparkles},
 {name:'Video Production Studio',desc:'Video concepts, production briefs, review stages and delivery tracking.',icon:Video},
 {name:'Project & Proposal Writing Studio',desc:'Project proposals, business plans, reports, speeches, poems, scripts and advertisements.',icon:FileText},
 {name:'Client Delivery Centre',desc:'Organised handover records, delivery references and completion tracking.',icon:FolderKanban},
]
const money=(n:number)=>new Intl.NumberFormat('en-NG',{style:'currency',currency:'NGN',maximumFractionDigits:0}).format(Number(n)||0)
const today=()=>new Date().toISOString().slice(0,10)
export default function ASCreationsHQ({onClose}:{onClose:()=>void}){
 const [tab,setTab]=useState<Tab>('Overview'),[userId,setUserId]=useState<string|null>(null),[ready,setReady]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[query,setQuery]=useState('')
 const [clients,setClients]=useState<Row[]>([]),[projects,setProjects]=useState<Row[]>([]),[finance,setFinance]=useState<Row[]>([])
 const [kind,setKind]=useState(''),[editing,setEditing]=useState<Row|null>(null)
 const [form,setForm]=useState<Record<string,string>>({}),[uploadFile,setUploadFile]=useState<File|null>(null),[uploadTitle,setUploadTitle]=useState(''),[uploadProject,setUploadProject]=useState(''),[uploadCategory,setUploadCategory]=useState('Project file')
 const tables={clients:'as_clients',projects:'as_projects',briefs:'as_creative_briefs',records:'as_office_records',finance:'as_finance_entries',deliveries:'as_deliveries',templates:'as_templates',assets:'as_assets'} as const
 const [data,setData]=useState<Record<keyof typeof tables,Row[]>>({clients:[],projects:[],briefs:[],records:[],finance:[],deliveries:[],templates:[],assets:[]})
 async function load(){
  if(!supabase){setMessage('Supabase is not configured.');setReady(true);return}
  const {data:{user}}=await supabase.auth.getUser()
  if(!user){setMessage('Sign in to open your private A&S business workspace.');setReady(true);return}
  setUserId(user.id)
  const keys=Object.keys(tables) as (keyof typeof tables)[]
  const db:any=supabase;const results=await Promise.all(keys.map(k=>db.from(tables[k]).select('*').order('created_at',{ascending:false}).limit(300)))
  const next={...data}
  results.forEach((r,i)=>{const k=keys[i];if(r.error){setMessage('A&S database is not ready: '+r.error.message+'. Run migration 022.')}else next[k]=(r.data??[]) as Row[]})
  setData(next);setClients(next.clients);setProjects(next.projects);setFinance(next.finance);setReady(true)
 }
 useEffect(()=>{void load()},[])
 const allProjects=projects.length,active=projects.filter(p=>!['Completed','Cancelled'].includes(p.status)).length
 const income=finance.filter(f=>['Income','Receipt'].includes(f.entry_type)&&['Paid','Received','Verified'].includes(f.status)).reduce((s,f)=>s+Number(f.amount||0),0)
 const filtered=(rows:Row[])=>rows.filter(r=>Object.values(r).join(' ').toLowerCase().includes(query.toLowerCase()))
 function openForm(k:string,row?:Row){
  setKind(k);setEditing(row??null);setMessage('')
  const defaults:Record<string,Record<string,string>>={
   clients:{name:'',phone:'',email:'',address:'',notes:''},
   projects:{title:'',client_name:'',department:'Creative Management Office',service_type:'General creative project',description:'',budget:'0',amount_paid:'0',due_date:'',status:'Enquiry',priority:'Normal'},
   briefs:{title:'',project_id:'',client_name:'',studio:'Project & Proposal Writing Studio',brief_type:'Creative brief',objectives:'',audience:'',requirements:'',deliverables:'',deadline:'',status:'Draft'},
   records:{reference_no:'AS-REC-'+Date.now().toString().slice(-6),record_type:'Correspondence',subject:'',direction:'Incoming',correspondent:'',record_date:today(),status:'Open',details:'',decision:'',follow_up_date:''},
   finance:{entry_type:'Quotation',project_id:'',reference_no:'AS-'+Date.now().toString().slice(-6),client_name:'',description:'',amount:'0',entry_date:today(),status:'Draft'},
   deliveries:{title:'',project_id:'',client_name:'',delivery_method:'Digital',delivery_reference:'',status:'Preparing',notes:''},
   templates:{title:'',category:'Proposal',content:''}
  }
  setForm({...defaults[k],...(row??{})} as Record<string,string>)
 }
 async function uploadAsset(){
  if(!supabase||!userId||!uploadFile)return;
  if(uploadFile.size>50*1024*1024){setMessage('This file exceeds the 50 MB upload limit.');return}
  const allowed=['image/png','image/jpeg','image/webp','image/gif','application/pdf','text/plain','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/vnd.ms-excel','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','video/mp4','video/webm','audio/mpeg','audio/mp4'];if(!allowed.includes(uploadFile.type)){setMessage('This file format is not supported by the private asset library.');return}
  setBusy(true);setMessage('');
  const safe=uploadFile.name.replace(/[^a-zA-Z0-9._-]/g,'_');
  const path=userId+'/'+Date.now()+'-'+safe;
  const up=await supabase.storage.from('as-creations-files').upload(path,uploadFile,{upsert:false,contentType:uploadFile.type||'application/octet-stream'});
  if(up.error){setMessage('Upload failed: '+up.error.message);setBusy(false);return}
  const db:any=supabase;
  const ins=await db.from('as_assets').insert({owner_id:userId,project_id:uploadProject||null,title:uploadTitle||uploadFile.name,file_name:uploadFile.name,storage_path:path,mime_type:uploadFile.type||'application/octet-stream',file_size:uploadFile.size,category:uploadCategory});
  if(ins.error){await supabase.storage.from('as-creations-files').remove([path]);setMessage('File record failed: '+ins.error.message)}
  else{setUploadFile(null);setUploadTitle('');setUploadProject('');setMessage('File safely added to your private asset library.');await load()}
  setBusy(false)
 }
 async function openAsset(row:Row){
  if(!supabase)return;
  const {data,error}=await supabase.storage.from('as-creations-files').createSignedUrl(row.storage_path,300);
  if(error)setMessage(error.message);else if(data?.signedUrl)window.open(data.signedUrl,'_blank','noopener,noreferrer')
 }
 async function deleteAsset(row:Row){
  if(!supabase||!userId||!window.confirm('Delete this file permanently?'))return;
  const db:any=supabase;const gone=await db.from('as_assets').delete().eq('id',row.id).eq('owner_id',userId);
  if(gone.error){setMessage(gone.error.message);return}
  const {error}=await supabase.storage.from('as-creations-files').remove([row.storage_path]);
  if(error)setMessage('Asset record deleted, but storage cleanup needs attention: '+error.message);else setMessage('File deleted.');
  await load()
 }
 async function save(e:FormEvent){
  e.preventDefault();if(!supabase||!userId)return
  const table=tables[kind as keyof typeof tables];if(!table)return
  const payload={...form,owner_id:userId};delete (payload as any).id;delete (payload as any).created_at;delete (payload as any).updated_at;if(kind==='projects'&&(payload as any).client_id){const linked=clients.find(c=>c.id===(payload as any).client_id);if(linked)(payload as any).client_name=linked.name}if(kind==='briefs'&&(payload as any).project_id){const linked=projects.find(p=>p.id===(payload as any).project_id);if(linked&&!(payload as any).client_name)(payload as any).client_name=linked.client_name||''}if((payload as any).project_id==='')(payload as any).project_id=null;if((payload as any).client_id==='')(payload as any).client_id=null
  ;['budget','amount_paid','amount'].forEach(k=>{if(k in payload)(payload as any)[k]=Number((payload as any)[k]||0)})
  ;['due_date','deadline','follow_up_date'].forEach(k=>{if((payload as any)[k]==='')(payload as any)[k]=null})
  setBusy(true);setMessage('')
  const db:any=supabase;const result=editing?await db.from(table).update(payload).eq('id',editing.id).eq('owner_id',userId):await db.from(table).insert(payload)
  if(result.error)setMessage('Could not save record: '+result.error.message)
  else{setMessage('Saved to your private A&S records.');setKind('');await load()}
  setBusy(false)
 }
 async function remove(k:keyof typeof tables,row:Row){
  if(!supabase||!userId||!window.confirm('Delete this record permanently?'))return
  const db:any=supabase;const {error}=await db.from(tables[k]).delete().eq('id',row.id).eq('owner_id',userId)
  if(error)setMessage('Could not delete: '+error.message);else{setMessage('Record deleted.');await load()}
 }
 const list=(k:keyof typeof tables)=>filtered(data[k])

 function printBusinessDocument(row:Row,kind:'finance'|'template'|'brief'){
  const esc=(v:any)=>String(v??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]!))
  const title=kind==='finance'?(row.entry_type||'Business document'):kind==='template'?'Business template':'Creative brief'
  const fields=kind==='finance'?[['Reference',row.reference_no],['Client / Payee',row.client_name],['Project',projects.find(p=>p.id===row.project_id)?.title||'—'],['Date',row.entry_date],['Status',row.status],['Description',row.description],['Amount',money(Number(row.amount))]]:kind==='template'?[['Category',row.category],['Content',row.content]]:[['Client',row.client_name],['Studio',row.studio],['Project',projects.find(p=>p.id===row.project_id)?.title||'—'],['Brief type',row.brief_type],['Deadline',row.deadline],['Status',row.status],['Objectives',row.objectives],['Target audience',row.audience],['Requirements',row.requirements],['Deliverables',row.deliverables]]
  const html='<!doctype html><html><head><meta charset="utf-8"><title>'+esc(title)+'</title><style>body{font:14px Arial;color:#222;margin:40px;line-height:1.55}.head{display:flex;align-items:center;gap:18px;border-bottom:3px solid #b68a35;padding-bottom:18px}.head img{width:90px;height:90px;object-fit:contain}.brand{font-size:20px;font-weight:bold;letter-spacing:2px;color:#8a641f}.type{margin:28px 0 18px;font-size:25px;color:#7b581e}.row{padding:12px 0;border-bottom:1px solid #ddd}.label{font-size:10px;text-transform:uppercase;color:#777}.value{white-space:pre-wrap;margin-top:4px}.foot{margin-top:45px;padding-top:14px;border-top:1px solid #ddd;color:#777;font-size:11px}@media print{body{margin:18mm}}</style></head><body><div class="head"><img src="'+location.origin+'/as-ifemide-creations-logo.png"><div><div class="brand">A&S IFEMIDE CREATIONS</div><div>Turning Moments into Magic.</div></div></div><h1 class="type">'+esc(title)+'</h1>'+fields.map(([k,v])=>'<div class="row"><div class="label">'+esc(k)+'</div><div class="value">'+esc(v)+'</div></div>').join('')+'<div class="foot">Prepared by A&S Ifemide Creations · '+new Date().toLocaleDateString('en-GB')+'</div><script>window.onload=()=>window.print()</script></body></html>'
  const w=window.open('','_blank')
  if(!w){setMessage('Allow pop-ups to print or save this document as PDF.');return}
  w.document.write(html);w.document.close()
 }
 function exportRegister(){
  const k=tab==='Clients'?'clients':tab==='Briefs'?'briefs':tab==='Projects'?'projects':tab==='Briefs'?'briefs':tab==='Office Records'?'records':tab==='Finance'?'finance':tab==='Deliveries'?'deliveries':tab==='Templates'?'templates':tab==='Assets'?'assets':'briefs'
  const rows=list(k)
  if(!rows.length){setMessage('There are no records to export yet.');return}
  const cols=Array.from(new Set(rows.flatMap(r=>Object.keys(r))))
  const csv=[cols.join(','),...rows.map(r=>cols.map(c=>'"'+String(r[c]??'').replaceAll('"','""')+'"').join(','))].join('\n')
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  const a=document.createElement('a');a.href=url;a.download='as-'+k+'-'+today()+'.csv';a.click();URL.revokeObjectURL(url)
 }
 function input(label:string,name:string,type='text',required=false){return <label>{label}<input type={type} required={required} value={form[name]??''} onChange={e=>setForm({...form,[name]:e.target.value})}/></label>}
 function area(label:string,name:string){return <label className="as-wide">{label}<textarea rows={4} value={form[name]??''} onChange={e=>setForm({...form,[name]:e.target.value})}/></label>}
 function select(label:string,name:string,options:string[]){return <label>{label}<select value={form[name]??options[0]} onChange={e=>setForm({...form,[name]:e.target.value})}>{options.map(o=><option key={o} value={o}>{o===''?'— None —':(name==='project_id'?projects.find(p=>p.id===o)?.title:name==='client_id'?clients.find(c=>c.id===o)?.name:o)||o}</option>)}</select></label>}
 const formTitle=kind==='clients'?'Client record':kind==='projects'?'Project / enquiry':kind==='briefs'?'Creative brief':kind==='records'?'Office record':kind==='finance'?'Financial document / entry':kind==='deliveries'?'Client delivery': 'Business template'
 return <div className="as-overlay"><div className="as-shell">
 <header className="as-header"><button className="as-back" onClick={onClose}><ArrowLeft size={16}/> ADEVERSE</button><div className="as-brand"><img src="/as-ifemide-creations-logo.png" alt="A&S Ifemide Creations"/><div><b>A&S IFEMIDE CREATIONS</b><span>TURNING MOMENTS INTO MAGIC.</span></div></div><div className="as-private"><ShieldCheck size={15}/> PRIVATE HQ</div><button className="as-close" onClick={onClose} aria-label="Close"><X/></button></header>
 <div className="as-body"><aside className="as-sidebar"><div className="as-side-brand"><img src="/as-ifemide-creations-logo.png" alt="A&S logo"/><strong>A&S CREATIONS</strong><small>BUSINESS HEADQUARTERS</small></div><nav>{tabs.map(t=><button key={t} className={tab===t?'active':''} onClick={()=>{setTab(t);setKind('');setQuery('')}}>{t==='Overview'?<Building2 size={16}/>:t==='Projects'?<BriefcaseBusiness size={16}/>:t==='Clients'?<Users size={16}/>:t==='Briefs'?<FileText size={16}/>:t==='Studios'?<WandSparkles size={16}/>:t==='Office Records'?<ClipboardList size={16}/>:t==='Finance'?<Receipt size={16}/>:t==='Deliveries'?<FolderKanban size={16}/>:t==='Assets'?<Image size={16}/>:<FileText size={16}/>} {t}</button>)}</nav><div className="as-sidebar-note">IDEAS INTO EXPERIENCES<br/><b>CRAFTED WITH PURPOSE.</b></div></aside>
 <main className="as-main"><div className="as-topline"><span>CREATIVE BUSINESS · OPERATIONS · CLIENT EXPERIENCE</span><span>{new Date().toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'})}</span></div>
 {tab==='Assets'&&<><div className="as-page-title"><small>PRIVATE CREATIVE FILES</small><h1>Asset Library</h1><p>Keep source files, design drafts, approved artwork and client deliverables organised.</p></div><div className="as-upload-panel"><label>File title<input value={uploadTitle} onChange={e=>setUploadTitle(e.target.value)} placeholder="e.g. Client brand identity final"/></label><label>Project<select value={uploadProject} onChange={e=>setUploadProject(e.target.value)}><option value="">No linked project</option>{projects.map(p=><option key={p.id} value={p.id}>{p.title}</option>)}</select></label><label>Category<select value={uploadCategory} onChange={e=>setUploadCategory(e.target.value)}>{['Project file','Design draft','Approved artwork','Video','Document','Client delivery','Reference material'].map(x=><option key={x}>{x}</option>)}</select></label><label>Choose file<input type="file" onChange={e=>setUploadFile(e.target.files?.[0]??null)}/></label><button disabled={!uploadFile||busy} onClick={()=>void uploadAsset()}><Plus size={16}/>{busy?'Uploading…':'Upload to private library'}</button><small>Private storage · 50 MB maximum per file. Use only files you have rights to store.</small></div><div className="as-table">{filtered(data.assets).map(row=><article key={row.id}><div><b>{row.title}</b><small>{row.file_name} · {row.category} · {(Number(row.file_size||0)/1024/1024).toFixed(2)} MB</small></div><button onClick={()=>void openAsset(row)}>Open / Download</button><button className="as-delete" onClick={()=>void deleteAsset(row)}><Trash2 size={14}/></button></article>)}{data.assets.length===0&&<p className="as-empty">Your private creative asset library is empty.</p>}</div></>}
 {tab==='Overview'&&<><section className="as-hero"><div><span className="as-kicker">WELCOME TO YOUR CREATIVE HEADQUARTERS</span><h1>Turning moments<br/><em>into magic.</em></h1><p>One organised space to manage clients, creative work, business records and memorable deliveries.</p><button onClick={()=>{setTab('Projects');openForm('projects')}}><Plus size={16}/> Create a project</button></div><img src="/as-ifemide-creations-logo.png" alt="A&S Ifemide Creations emblem"/></section><div className="as-stats"><article><Users/><small>CLIENTS</small><b>{clients.length}</b></article><article><BriefcaseBusiness/><small>PROJECTS</small><b>{allProjects}</b></article><article><ActivityIcon/><small>ACTIVE WORK</small><b>{active}</b></article><article><Receipt/><small>VERIFIED CASHFLOW</small><b>{money(income)}</b></article></div><section className="as-section-head"><div><small>YOUR CREATIVE DEPARTMENTS</small><h2>Six studios. One business.</h2></div></section><div className="as-studio-grid">{studios.map(s=>{const I=s.icon;return <button key={s.name} onClick={()=>{setTab('Studios');setQuery(s.name)}}><I/><b>{s.name}</b><p>{s.desc}</p><span>Open studio →</span></button>})}</div><section className="as-section-head"><div><small>WORK IN MOTION</small><h2>Recent projects</h2></div><button onClick={()=>setTab('Projects')}>View all →</button></section><div className="as-table">{projects.slice(0,5).map(p=><article key={p.id}><div><b>{p.title}</b><small>{p.client_name||'No client'} · {p.department}</small></div><span className={'as-status '+String(p.status).toLowerCase().replaceAll(' ','-')}>{p.status}</span><strong>{money(Number(p.budget))}</strong><button onClick={()=>openForm('projects',p)}>Edit</button></article>)}{projects.length===0&&<p className="as-empty">Your project register is ready for its first entry.</p>}</div></>}
 {tab==='Studios'&&<><div className="as-page-title"><small>CREATIVE DEPARTMENTS</small><h1>Studios & services</h1><p>Each studio is connected to the same client and project registers.</p></div><div className="as-studio-grid">{studios.filter(s=>!query||s.name.toLowerCase().includes(query.toLowerCase())).map(s=>{const I=s.icon;return <article key={s.name}><I/><b>{s.name}</b><p>{s.desc}</p><button onClick={()=>{setTab('Briefs');openForm('briefs');setForm(old=>({...old,studio:s.name,brief_type:s.name+' brief'}))}}>Start work in this studio →</button></article>})}</div><div className="as-callout">Creative production and editing are tracked here as briefs, project stages, review notes and delivery records. Full professional video/photo editing tools are separate production software.</div></>}
 {tab!=='Overview'&&tab!=='Studios'&&<><div className="as-page-title"><small>A&S BUSINESS REGISTER</small><h1>{tab}</h1><p>Search, create, update and maintain your private business records.</p></div><div className="as-toolbar"><div><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder={'Search '+tab.toLowerCase()+'…'}/></div>{tab!=='Assets'&&<button className="as-export" onClick={exportRegister}>Export CSV</button>}<button onClick={()=>openForm(tab==='Clients'?'clients':tab==='Briefs'?'briefs':tab==='Projects'?'projects':tab==='Office Records'?'records':tab==='Finance'?'finance':tab==='Deliveries'?'deliveries':tab==='Templates'?'templates':'briefs')}><Plus size={16}/> New {tab==='Briefs'?'brief':tab==='Office Records'?'record':tab==='Finance'?'entry':tab==='Deliveries'?'delivery':tab==='Templates'?'template':tab.slice(0,-1)}</button></div>
 {tab==='Finance'&&<div className="as-finance-summary"><article><small>INVOICED</small><b>{money(data.finance.filter(x=>x.entry_type==='Invoice').reduce((n,x)=>n+Number(x.amount||0),0))}</b></article><article><small>RECEIVED</small><b>{money(data.finance.filter(x=>['Receipt','Income'].includes(x.entry_type)&&['Paid','Received','Verified'].includes(x.status)).reduce((n,x)=>n+Number(x.amount||0),0))}</b></article><article><small>EXPENSES</small><b>{money(data.finance.filter(x=>x.entry_type==='Expense'&&['Paid','Verified'].includes(x.status)).reduce((n,x)=>n+Number(x.amount||0),0))}</b></article></div>}<div className="as-table">{(tab==='Clients'?list('clients'):tab==='Briefs'?list('briefs'):tab==='Projects'?list('projects'):tab==='Office Records'?list('records'):tab==='Finance'?list('finance'):tab==='Deliveries'?list('deliveries'):tab==='Templates'?list('templates'):list('briefs')).map(row=><article key={row.id}><div><b>{row.title||row.name||row.subject||row.reference_no}</b><small>{row.client_name||row.correspondent||row.category||row.record_type||row.entry_type||row.department||'A&S record'} · {row.created_at?new Date(row.created_at).toLocaleDateString('en-GB'):''}</small></div><span className="as-status">{row.status||'Saved'}</span><strong>{row.amount!==undefined?money(Number(row.amount)):row.budget!==undefined?money(Number(row.budget)):row.phone||''}</strong><button onClick={()=>openForm(tab==='Clients'?'clients':tab==='Projects'?'projects':tab==='Office Records'?'records':tab==='Finance'?'finance':tab==='Deliveries'?'deliveries':tab==='Templates'?'templates':'briefs',row)}>Edit</button>{tab==='Finance'&&<button onClick={()=>printBusinessDocument(row,'finance')}>Print</button>}{tab==='Templates'&&<button onClick={()=>printBusinessDocument(row,'template')}>Print</button>}{tab==='Briefs'&&<button onClick={()=>printBusinessDocument(row,'brief')}>Print</button>}<button className="as-delete" onClick={()=>void remove(tab==='Clients'?'clients':tab==='Projects'?'projects':tab==='Office Records'?'records':tab==='Finance'?'finance':tab==='Deliveries'?'deliveries':tab==='Templates'?'templates':'briefs',row)}><Trash2 size={14}/></button></article>)}{list(tab==='Clients'?'clients':tab==='Projects'?'projects':tab==='Office Records'?'records':tab==='Finance'?'finance':tab==='Deliveries'?'deliveries':tab==='Templates'?'templates':'briefs').length===0&&<p className="as-empty">{ready?'No records yet. Create your first entry.':'Loading your private records…'}</p>}</div></>}
 {kind&&<div className="as-modal"><form onSubmit={save}><header><div><small>PRIVATE BUSINESS REGISTER</small><h2>{formTitle}</h2></div><button type="button" onClick={()=>setKind('')}><X/></button></header><div className="as-form-grid">
 {kind==='clients'&&<>{input('Client / organisation name','name','text',true)}{input('Phone','phone','tel')}{input('Email','email','email')}{input('Address','address')}{area('Notes','notes')}</>}
 {kind==='projects'&&<>{select('Link existing client','client_id',['',...clients.map(c=>c.id)])}{input('Project title','title','text',true)}{input('Client name','client_name')}{select('Department','department',studios.map(s=>s.name))}{input('Service type','service_type')}{input('Budget (₦)','budget','number')}{input('Amount paid (₦)','amount_paid','number')}{input('Due date','due_date','date')}{select('Status','status',['Enquiry','Quoted','Approved','In progress','Review','Delivered','Completed','On hold','Cancelled'])}{select('Priority','priority',['Low','Normal','High','Urgent'])}{area('Project description','description')}</>}
 {kind==='briefs'&&<>{select('Linked project','project_id',['',...projects.map(p=>p.id)])}{input('Brief title','title','text',true)}{input('Client','client_name')}{select('Studio','studio',studios.map(s=>s.name))}{input('Brief type','brief_type')}{input('Deadline','deadline','date')}{select('Status','status',['Draft','Awaiting client','Approved','In progress','Complete'])}{area('Objectives','objectives')}{area('Target audience','audience')}{area('Requirements','requirements')}{area('Deliverables','deliverables')}</>}
 {kind==='records'&&<>{input('Reference number','reference_no','text',true)}{select('Record type','record_type',['Correspondence','Decision','Meeting','Task','Document','Financial record','General administration'])}{input('Subject','subject','text',true)}{select('Direction','direction',['Incoming','Outgoing','Internal'])}{input('From / To / Person responsible','correspondent')}{input('Record date','record_date','date')}{select('Status','status',['Open','Pending','Under review','Approved','Closed','Archived'])}{input('Follow-up date','follow_up_date','date')}{area('Details / notes','details')}{area('Decision / outcome','decision')}</>}
 {kind==='finance'&&<>{select('Linked project','project_id',['',...projects.map(p=>p.id)])}{select('Entry type','entry_type',['Quotation','Invoice','Receipt','Payment','Expense','Income'])}{input('Reference number','reference_no','text',true)}{input('Client / payee','client_name')}{input('Description','description')}{input('Amount (₦)','amount','number',true)}{input('Date','entry_date','date')}{select('Status','status',['Draft','Issued','Pending','Paid','Received','Verified','Cancelled'])}</>}
 {kind==='deliveries'&&<>{select('Linked project','project_id',['',...projects.map(p=>p.id)])}{input('Delivery title','title','text',true)}{input('Client','client_name')}{select('Method','delivery_method',['Digital','Physical','Email','Cloud link','In person'])}{input('Delivery reference / link','delivery_reference')}{select('Status','status',['Preparing','Ready for review','Delivered','Client confirmed','Revision requested'])}{area('Delivery notes','notes')}</>}
 {kind==='templates'&&<>{input('Template title','title','text',true)}{select('Category','category',['Project Proposal','Business Plan','Grant Proposal','Technical Proposal','Research Report','Speech','Poem','Script','Advertisement','Design Brief','Other'])}{area('Template content','content')}</>}
 </div><footer><button type="button" onClick={()=>setKind('')}>Cancel</button><button className="as-save" disabled={busy}>{busy?'Saving…':'Save record'}</button></footer>{message&&<p className="as-message">{message}</p>}</form></div>}
 {message&&!kind&&<p className="as-message">{message}</p>}
 <footer className="as-footer"><span><ShieldCheck size={13}/> OWNER-PRIVATE BUSINESS DATA</span><span>A&S IFEMIDE CREATIONS · TURNING MOMENTS INTO MAGIC.</span></footer>
 </main></div></div></div>
}
function ActivityIcon(){return <CheckCircle2/>}
