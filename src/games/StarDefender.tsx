import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Crosshair, Heart, Pause, Play, RotateCcw, Shield, Sparkles, Trophy, Zap } from 'lucide-react'

type Hud={score:number;lives:number;wave:number}
type Mode='ready'|'running'|'paused'|'over'
type Shot={x:number;y:number;vy:number}
type Invader={x:number;y:number;alive:boolean}
export default function StarDefender({onBack}:{onBack:()=>void}){
 const canvasRef=useRef<HTMLCanvasElement>(null)
 const modeRef=useRef<Mode>('ready')
 const keys=useRef<Record<string,boolean>>({})
 const [mode,setMode]=useState<Mode>('ready')
 const [hud,setHud]=useState<Hud>({score:0,lives:3,wave:1})
 const [best,setBest]=useState(()=>{try{return Number(localStorage.getItem('adeverse-star-defender-best')||0)}catch{return 0}})
 const [muted,setMuted]=useState(true)
 const mutedRef=useRef(true)
 const waveRef=useRef(1)
 const livesRef=useRef(3)
 const scoreRef=useRef(0)
 const resetGame=useRef<(()=>void)|null>(null)
 const audio=useRef<AudioContext|null>(null)
 function changeMode(next:Mode){modeRef.current=next;setMode(next)}
 function start(){scoreRef.current=0;livesRef.current=3;waveRef.current=1;setHud({score:0,lives:3,wave:1});keys.current={};resetGame.current?.();changeMode('running')}
 function pause(){if(modeRef.current==='running')changeMode('paused');else if(modeRef.current==='paused')changeMode('running')}
 function sound(frequency:number){if(mutedRef.current)return;try{const Ctx=window.AudioContext||(window as any).webkitAudioContext;if(!audio.current)audio.current=new Ctx();const ctx=audio.current;const osc=ctx.createOscillator(),gain=ctx.createGain();osc.frequency.value=frequency;gain.gain.setValueAtTime(.045,ctx.currentTime);gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.09);osc.connect(gain);gain.connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+.1)}catch{}}
 useEffect(()=>{
  const canvas=canvasRef.current;if(!canvas)return
  const ctx=canvas.getContext('2d');if(!ctx)return
  const drawingContext:CanvasRenderingContext2D=ctx
  const W=480,H=640
  const player={x:W/2,y:H-58,w:34,h:25}
  let bullets:Shot[]=[],enemyShots:Shot[]=[],invaders:Invader[]=[]
  let direction=1,enemySpeed=34,fireClock=0,enemyFireClock=0,last=0,hudClock=0
  const stars=Array.from({length:75},()=>({x:Math.random()*W,y:Math.random()*H,r:Math.random()*1.5+.3,a:Math.random()*.55+.2}))
  const spawn=(wave:number)=>{invaders=[];for(let r=0;r<Math.min(3+Math.floor((wave-1)/2),5);r++)for(let c=0;c<8;c++)invaders.push({x:55+c*52,y:75+r*42,alive:true});enemySpeed=34+wave*5;direction=1}
  spawn(1)
  resetGame.current=()=>{player.x=W/2;bullets=[];enemyShots=[];waveRef.current=1;spawn(1);direction=1;fireClock=0;enemyFireClock=0}
  const keydown=(e:KeyboardEvent)=>{if(['ArrowLeft','ArrowRight',' ','a','d','A','D'].includes(e.key))e.preventDefault();keys.current[e.key.toLowerCase()]=true;if(e.key==='Escape')pause()}
  const keyup=(e:KeyboardEvent)=>{keys.current[e.key.toLowerCase()]=false}
  window.addEventListener('keydown',keydown);window.addEventListener('keyup',keyup)
  function draw(){
   drawingContext.fillStyle='#071b2b';drawingContext.fillRect(0,0,W,H)
   stars.forEach(s=>{drawingContext.globalAlpha=s.a;drawingContext.fillStyle='#b9e8ff';drawingContext.beginPath();drawingContext.arc(s.x,s.y,s.r,0,Math.PI*2);drawingContext.fill()});drawingContext.globalAlpha=1
   const glow=drawingContext.createRadialGradient(W/2,H,20,W/2,H,360);glow.addColorStop(0,'#123d4c55');glow.addColorStop(1,'#071b2b00');drawingContext.fillStyle=glow;drawingContext.fillRect(0,0,W,H)
   invaders.forEach((e,i)=>{if(!e.alive)return;drawingContext.save();drawingContext.translate(e.x,e.y);drawingContext.fillStyle=i%3===0?'#f1bd63':'#51d7bd';drawingContext.shadowColor=i%3===0?'#f1bd63':'#51d7bd';drawingContext.shadowBlur=12;drawingContext.beginPath();drawingContext.moveTo(-14,-8);drawingContext.lineTo(-8,-14);drawingContext.lineTo(-3,-10);drawingContext.lineTo(3,-10);drawingContext.lineTo(8,-14);drawingContext.lineTo(14,-8);drawingContext.lineTo(12,8);drawingContext.lineTo(6,13);drawingContext.lineTo(-6,13);drawingContext.lineTo(-12,8);drawingContext.closePath();drawingContext.fill();drawingContext.shadowBlur=0;drawingContext.fillStyle='#082435';drawingContext.fillRect(-7,-3,4,5);drawingContext.fillRect(3,-3,4,5);drawingContext.restore()})
   drawingContext.save();drawingContext.translate(player.x,player.y);drawingContext.fillStyle='#8de8d0';drawingContext.shadowColor='#59e0c1';drawingContext.shadowBlur=18;drawingContext.beginPath();drawingContext.moveTo(0,-17);drawingContext.lineTo(17,11);drawingContext.lineTo(7,8);drawingContext.lineTo(0,13);drawingContext.lineTo(-7,8);drawingContext.lineTo(-17,11);drawingContext.closePath();drawingContext.fill();drawingContext.shadowBlur=0;drawingContext.fillStyle='#e5b35c';drawingContext.beginPath();drawingContext.moveTo(-5,13);drawingContext.lineTo(0,22+Math.random()*5);drawingContext.lineTo(5,13);drawingContext.fill();drawingContext.restore()
   bullets.forEach(b=>{drawingContext.fillStyle='#f4d17b';drawingContext.shadowColor='#f4d17b';drawingContext.shadowBlur=12;drawingContext.fillRect(b.x-2,b.y-8,4,13)});drawingContext.shadowBlur=0
   enemyShots.forEach(b=>{drawingContext.fillStyle='#ff8c80';drawingContext.shadowColor='#ff6b70';drawingContext.shadowBlur=9;drawingContext.fillRect(b.x-2,b.y-5,4,11)});drawingContext.shadowBlur=0
   drawingContext.strokeStyle='#24546a';drawingContext.globalAlpha=.7;drawingContext.beginPath();drawingContext.moveTo(0,H-25);drawingContext.lineTo(W,H-25);drawingContext.stroke();drawingContext.globalAlpha=1
  }
  let raf=0
  function frame(now:number){
   const dt=Math.min(.035,(now-last)/1000||0);last=now
   if(modeRef.current==='running'){
    if(keys.current.arrowleft||keys.current.a)player.x-=250*dt
    if(keys.current.arrowright||keys.current.d)player.x+=250*dt
    player.x=Math.max(22,Math.min(W-22,player.x))
    fireClock-=dt;enemyFireClock-=dt
    if((keys.current[' ']||keys.current.space)&&fireClock<=0){bullets.push({x:player.x,y:player.y-16,vy:-470});fireClock=.24;sound(640)}
    bullets=bullets.filter(b=>{b.y+=b.vy*dt;return b.y>-15})
    let playerHit=false\n    enemyShots=enemyShots.filter(b=>{b.y+=b.vy*dt;if(Math.abs(b.x-player.x)<19&&Math.abs(b.y-player.y)<18){if(!playerHit){playerHit=true;livesRef.current=Math.max(0,livesRef.current-1);setHud(old=>({...old,lives:livesRef.current}));sound(130);if(livesRef.current===0){changeMode('over');setBest(prev=>{const value=Math.max(prev,scoreRef.current);try{localStorage.setItem('adeverse-star-defender-best',String(value))}catch{};return value})}}return false}return b.y<H+10})
    let edge=false
    invaders.forEach(e=>{if(e.alive){e.x+=direction*enemySpeed*dt;if(e.x>W-25||e.x<25)edge=true}})
    if(edge){direction*=-1;invaders.forEach(e=>{if(e.alive)e.y+=13})}
    if(enemyFireClock<=0){const alive=invaders.filter(e=>e.alive);if(alive.length){const shooter=alive[Math.floor(Math.random()*alive.length)];enemyShots.push({x:shooter.x,y:shooter.y+12,vy:190+waveRef.current*10})}enemyFireClock=Math.max(.35,1.25-waveRef.current*.05)}
    bullets.forEach(b=>{const target=invaders.find(e=>e.alive&&Math.abs(e.x-b.x)<17&&Math.abs(e.y-b.y)<15);if(target){target.alive=false;b.y=-100;scoreRef.current+=10;setHud(old=>({...old,score:scoreRef.current}));sound(280)}})
    if(invaders.some(e=>e.alive&&e.y>player.y-35)&&modeRef.current==='running'){livesRef.current=Math.max(0,livesRef.current-1);setHud(old=>({...old,lives:livesRef.current}));if(livesRef.current===0){changeMode('over');setBest(prev=>{const value=Math.max(prev,scoreRef.current);try{localStorage.setItem('adeverse-star-defender-best',String(value))}catch{};return value})}else invaders.forEach(e=>{if(e.alive)e.y=Math.min(e.y,H-100)})}
    if(invaders.length&&invaders.every(e=>!e.alive)){const next=waveRef.current+1;waveRef.current=next;spawn(next);enemyShots=[];scoreRef.current+=100;setHud(old=>({...old,wave:next,score:scoreRef.current}))}
    hudClock+=dt;if(hudClock>.12){hudClock=0}
   }
   draw();raf=requestAnimationFrame(frame)
  }
  raf=requestAnimationFrame(frame)
  return()=>{cancelAnimationFrame(raf);resetGame.current=null;window.removeEventListener('keydown',keydown);window.removeEventListener('keyup',keyup)}
 },[])
 const hold=(key:string,on:boolean)=>{keys.current[key]=on}
 const overlay=mode!=='running'
 return <section className="stardefender">
  <header className="stardefender-head"><button onClick={onBack}><ArrowLeft size={18}/></button><div><span>ADEVERSE · ARCADE COMMAND</span><h1>Star Defender</h1></div><div className="stardefender-best"><Trophy size={15}/><b>{best}</b><small>BEST SCORE</small></div></header>
  <div className="stardefender-hud"><article><span>SCORE</span><b>{hud.score.toLocaleString()}</b></article><article><span>WAVE</span><b>{hud.wave}</b></article><article><span>HULL</span><b>{Array.from({length:3},(_,i)=><Heart key={i} size={15} fill={i<hud.lives?'currentColor':'none'} />)}</b></article><button onClick={pause} disabled={mode==='ready'||mode==='over'}>{mode==='paused'?<Play size={16}/>:<Pause size={16}/>}</button></div>
  <div className="stardefender-stage"><canvas ref={canvasRef} width="480" height="640" aria-label="Star Defender game field"/>{overlay&&<div className="stardefender-overlay"><div>{mode==='over'?<Trophy size={38}/>:<Crosshair size={38}/>}</div><span>{mode==='ready'?'DEFEND THE SECTOR':mode==='paused'?'MISSION PAUSED':'SHIP DESTROYED'}</span><h2>{mode==='ready'?'The stars need a defender.':mode==='paused'?'Take a breath.':'Mission complete.'}</h2><p>{mode==='ready'?'Pilot your ship, clear each wave and protect your hull.':mode==='paused'?'Your mission is frozen. Resume when ready.':'Your final score is '+hud.score.toLocaleString()+'. Re-enter the sector and beat your record.'}</p><button onClick={()=>mode==='paused'?changeMode('running'):start()}>{mode==='ready'?<Play size={16}/>:mode==='paused'?<Play size={16}/>:<RotateCcw size={16}/>} {mode==='ready'?'Start mission':mode==='paused'?'Resume mission':'Play again'}</button></div>}</div>
  <div className="stardefender-controls"><button onPointerDown={()=>hold('arrowleft',true)} onPointerUp={()=>hold('arrowleft',false)} onPointerLeave={()=>hold('arrowleft',false)} onPointerCancel={()=>hold('arrowleft',false)}>◀</button><button onPointerDown={()=>hold('arrowright',true)} onPointerUp={()=>hold('arrowright',false)} onPointerLeave={()=>hold('arrowright',false)} onPointerCancel={()=>hold('arrowright',false)}>▶</button><button className="fire" onPointerDown={()=>hold(' ',true)} onPointerUp={()=>hold(' ',false)} onPointerLeave={()=>hold(' ',false)} onPointerCancel={()=>hold(' ',false)}><Zap size={17}/> FIRE</button></div>
  <footer className="stardefender-foot"><span><Shield size={14}/> Protect your hull</span><span><Sparkles size={14}/> Clear every wave</span><button onClick={()=>setMuted(v=>{mutedRef.current=!v;return !v})}>{muted?'Sound off':'Sound on'}</button></footer>
 </section>
}
