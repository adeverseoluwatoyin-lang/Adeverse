import { useMemo, useState } from 'react'
import { Laugh, Shuffle, Star, Brain, Sparkles } from 'lucide-react'
import './comedy-arena.css'
const cards=[
{kind:'Quick jokes',setup:'Why did the scarecrow win an award?',punch:'Because he was outstanding in his field.'},
{kind:'Quick jokes',setup:'Why do programmers prefer dark mode?',punch:'Because light attracts bugs.'},
{kind:'Quick jokes',setup:'What do you call a sleeping bull?',punch:'A bulldozer.'},
{kind:'Quick jokes',setup:'Why did the maths book look sad?',punch:'It had too many problems.'},
{kind:'Quick jokes',setup:'What did one wall say to the other wall?',punch:'I’ll meet you at the corner.'},
{kind:'Quick jokes',setup:'Why was the computer cold?',punch:'It left its Windows open.'},
{kind:'Quick jokes',setup:'What kind of tree fits in your hand?',punch:'A palm tree.'},
{kind:'Quick jokes',setup:'Why did the bicycle fall over?',punch:'It was two-tired.'},
{kind:'Riddles',setup:'I speak without a mouth and hear without ears. What am I?',punch:'An echo.'},
{kind:'Riddles',setup:'The more you take, the more you leave behind. What are they?',punch:'Footsteps.'},
{kind:'Riddles',setup:'What has keys but cannot open locks?',punch:'A piano.'},
{kind:'Riddles',setup:'What gets wetter as it dries?',punch:'A towel.'},
{kind:'Riddles',setup:'What has a neck but no head?',punch:'A bottle.'},
{kind:'Riddles',setup:'What can travel around the world while staying in one corner?',punch:'A stamp.'},
{kind:'Wordplay',setup:'I used to be a banker, but I lost interest.',punch:'That career had no cents left.'},
{kind:'Wordplay',setup:'I wondered why the ball was getting bigger.',punch:'Then it hit me.'},
]
export default function ComedyArena(){
 const [kind,setKind]=useState('All'),[index,setIndex]=useState(0),[revealed,setRevealed]=useState(false),[favourites,setFavourites]=useState<number[]>(()=>{try{return JSON.parse(localStorage.getItem('adeverse-comedy-favourites')||'[]')}catch{return []}}),[rating,setRating]=useState<Record<number,string>>(()=>{try{return JSON.parse(localStorage.getItem('adeverse-comedy-reactions')||'{}')}catch{return {}}})
 const filtered=useMemo(()=>cards.map((card,id)=>({...card,id})).filter(x=>kind==='All'||x.kind===kind),[kind])
 const current=filtered[index%Math.max(filtered.length,1)]
 function react(id:number,value:string){setRating(old=>{const next={...old,[id]:value};try{localStorage.setItem('adeverse-comedy-reactions',JSON.stringify(next))}catch{}return next})}
 function next(){setIndex(v=>(v+1)%Math.max(filtered.length,1));setRevealed(false)}
 function shuffle(){setIndex(Math.floor(Math.random()*Math.max(filtered.length,1)));setRevealed(false)}
 function toggle(id:number){setFavourites(old=>{const next=old.includes(id)?old.filter(x=>x!==id):[...old,id];try{localStorage.setItem('adeverse-comedy-favourites',JSON.stringify(next))}catch{}return next})}
 return <section className="comedy-arena"><header className="comedy-hero"><div><span>ADEVERSE · LAUGHTER & LIGHT MOMENTS</span><h1>Comedy Arena</h1><p>A little humour, a few brain teasers and a lighter break in the middle of a busy day.</p></div><Laugh size={48}/></header><div className="comedy-controls">{['All','Quick jokes','Riddles','Wordplay'].map(x=><button key={x} className={kind===x?'active':''} onClick={()=>{setKind(x);setIndex(0);setRevealed(false)}}>{x}</button>)}</div>{current&&<article className="comedy-card"><div className="comedy-card-top"><span><Sparkles size={14}/> {current.kind.toUpperCase()}</span><button onClick={()=>toggle(current.id)} className={favourites.includes(current.id)?'saved':''}><Star size={17} fill={favourites.includes(current.id)?'currentColor':'none'}/>{favourites.includes(current.id)?'Saved':'Save'}</button></div><div className="comedy-question">{current.kind==='Riddles'?<Brain size={28}/>:<Laugh size={28}/>}<small>{revealed?'THE ANSWER':'YOUR SETUP'}</small><h2>{revealed?current.punch:current.setup}</h2></div><div className="comedy-actions"><button className="comedy-reveal" onClick={()=>setRevealed(v=>!v)}>{revealed?'Hide answer':'Reveal punchline / answer'}</button><button onClick={next}>Next card</button><button onClick={shuffle}><Shuffle size={15}/> Surprise me</button></div><div className="comedy-rating"><span>How did that land?</span>{['😂','🙂','🤔'].map(v=><button key={v} className={rating[current.id]===v?'chosen':''} onClick={()=>react(current.id,v)}>{v}</button>)}</div><small className="comedy-count">CARD {index+1} OF {filtered.length} · {favourites.length} SAVED</small></article>}<section className="comedy-saved"><div><span>YOUR PERSONAL COLLECTION</span><h2>Saved favourites</h2></div>{favourites.length?<div>{favourites.map(id=><article key={id}><p>{cards[id]?.setup}</p><small>{cards[id]?.kind}</small><button onClick={()=>toggle(id)}>Remove</button></article>)}</div>:<p>Save a joke or riddle to keep it here for another day.</p>}</section><p className="comedy-note">A small, family-friendly collection. Saved favourites stay in this browser on this device.</p></section>
}
