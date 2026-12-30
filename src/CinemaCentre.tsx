import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Film, Plus, Search, Star, Trash2, Clapperboard, PlayCircle, CheckCircle2, Download } from 'lucide-react'
import './cinema-centre.css'
type FilmItem={id:string;title:string;genre:string;year:string;status:'Watchlist'|'Watching'|'Watched';rating:number;notes:string;addedAt:string}
const genres=['Action','Adventure','Animation','Comedy','Crime','Documentary','Drama','Fantasy','Horror','Mystery','Romance','Sci-Fi','Thriller','Other']
export default function CinemaCentre({onOpenVideo}:{onOpenVideo:()=>void}){
 const [items,setItems]=useState<FilmItem[]>(()=>{try{return JSON.parse(localStorage.getItem('adeverse-cinema-library')||'[]')}catch{return []}})
 const [title,setTitle]=useState(''),[genre,setGenre]=useState('Drama'),[year,setYear]=useState(''),[query,setQuery]=useState(''),[filter,setFilter]=useState('All')
 useEffect(()=>{try{localStorage.setItem('adeverse-cinema-library',JSON.stringify(items))}catch{}},[items])
 const shown=useMemo(()=>items.filter(x=>(filter==='All'||x.status===filter)&&[x.title,x.genre,x.year].join(' ').toLowerCase().includes(query.toLowerCase())),[items,filter,query])
 const watching=items.filter(x=>x.status==='Watching').length,watched=items.filter(x=>x.status==='Watched').length
 function add(e:FormEvent){e.preventDefault();if(!title.trim())return;setItems(old=>[{id:crypto.randomUUID(),title:title.trim(),genre,year:year.trim(),status:'Watchlist',rating:0,notes:'',addedAt:new Date().toISOString()},...old]);setTitle('');setYear('')}
 function patch(id:string,changes:Partial<FilmItem>){setItems(old=>old.map(x=>x.id===id?{...x,...changes}:x))}
 function exportLibrary(){
  if(!items.length)return
  const quote=(value:string)=>'"'+String(value).replace(/"/g,'""')+'"'
  const rows=[['Title','Genre','Year','Status','Rating','Notes','Added'],...items.map(item=>[item.title,item.genre,item.year,item.status,item.rating?item.rating+'/5':'',item.notes,new Date(item.addedAt).toLocaleDateString()])]
  const csv='\\uFEFF'+rows.map(row=>row.map(quote).join(',')).join('\\r\\n')
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
  const link=document.createElement('a');link.href=url;link.download='adeverse-cinema-library.csv';link.click()
  window.setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <section className="cinema-centre">
  <header className="cinema-hero"><div><span>ADEVERSE · FILM & SCREEN ENTERTAINMENT</span><h1>Your Cinema Journal</h1><p>Build a personal watchlist, track what you are watching and keep ratings and notes for films you have completed.</p></div><Film size={48}/></header>
  <div className="cinema-stats"><article><Clapperboard/><b>{items.length}</b><small>IN YOUR LIBRARY</small></article><article><PlayCircle/><b>{watching}</b><small>CURRENTLY WATCHING</small></article><article><CheckCircle2/><b>{watched}</b><small>COMPLETED</small></article></div>
  <form className="cinema-add" onSubmit={add}><div><span>ADD TO YOUR CINEMA JOURNAL</span><h2>Save a film</h2></div><label>Film title<input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Enter a film title" maxLength={100} required/></label><label>Genre<select value={genre} onChange={e=>setGenre(e.target.value)}>{genres.map(g=><option key={g}>{g}</option>)}</select></label><label>Year<input value={year} onChange={e=>setYear(e.target.value.replace(/[^0-9]/g,''))} inputMode="numeric" placeholder="e.g. 2026" maxLength={4}/></label><button type="submit"><Plus size={15}/> Add film</button></form>
  <div className="cinema-library-head"><div><span>YOUR COLLECTION</span><h2>Film library</h2></div><button type="button" onClick={exportLibrary} disabled={!items.length} aria-label="Export cinema library"><Download size={15}/> Export CSV</button><label><Search size={15}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search your films"/></label></div>
  <div className="cinema-filters">{['All','Watchlist','Watching','Watched'].map(f=><button key={f} className={filter===f?'active':''} onClick={()=>setFilter(f)}>{f}</button>)}</div>
  {shown.length?<div className="cinema-grid">{shown.map(item=><article key={item.id}><div className="cinema-card-art"><Film size={25}/><span>{item.year||'FILM'}</span></div><div className="cinema-card-body"><div className="cinema-card-title"><div><h3>{item.title}</h3><small>{item.genre}{item.year?' · '+item.year:''}</small></div><button aria-label="Delete film" onClick={()=>setItems(old=>old.filter(x=>x.id!==item.id))}><Trash2 size={14}/></button></div><label>Status<select value={item.status} onChange={e=>patch(item.id,{status:e.target.value as FilmItem['status']})}><option>Watchlist</option><option>Watching</option><option>Watched</option></select></label><div className="cinema-rating"><span>Your rating</span>{[1,2,3,4,5].map(n=><button key={n} onClick={()=>patch(item.id,{rating:n})} aria-label={'Rate '+n+' stars'} className={item.rating>=n?'rated':''}><Star size={15} fill={item.rating>=n?'currentColor':'none'}/></button>)}</div><textarea value={item.notes} onChange={e=>patch(item.id,{notes:e.target.value})} placeholder="Personal review or notes…" maxLength={500}/></div></article>)}</div>:<div className="cinema-empty"><Film size={32}/><b>{items.length?'No films match this view.':'Your cinema journal is empty.'}</b><p>Add a film above to start building your personal collection.</p></div>}
  <footer className="cinema-foot"><p>Film titles, ratings and notes are stored locally in this browser. ADEVERSE does not provide film streaming or host copyrighted movies.</p><button onClick={onOpenVideo}>Open Video Centre <PlayCircle size={15}/></button></footer>
 </section>
}
