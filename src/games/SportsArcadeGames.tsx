import { useEffect, useRef, useState } from 'react'
import { ArrowLeft, Pause, Play, RotateCcw, Volume2, VolumeX } from 'lucide-react'

type Props = { name: string; onBack: () => void; onSpeak?: (line: string) => void }
type Phase = 'ready' | 'flight' | 'result' | 'complete'
type Ball = { x:number; y:number; vx:number; vy:number; r:number }
type Scene = { ball:Ball|null; keeperX:number; keeperTarget:number; particles:{x:number;y:number;vx:number;vy:number;life:number}[]; shake:number; result:string }

const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v))
function recommendedBasketballAngle(width:number,height:number,power=72){
  const speed=500+power*4.5
  const horizontalDistance=width*(.77-.18)
  const verticalDrop=height*(.82-.29)
  let bestAngle=45,bestError=Infinity
  for(let angle=20;angle<=70;angle+=.1){
    const radians=angle*Math.PI/180
    const time=horizontalDistance/(speed*Math.cos(radians))
    const achievedDrop=speed*Math.sin(radians)*time-450*time*time
    const error=Math.abs(achievedDrop-verticalDrop)
    if(error<bestError){bestError=error;bestAngle=angle}
  }
  return Math.round(bestAngle)
}

export default function SportsArcadeGames({name,onBack,onSpeak}:Props){
  const basketball=name==='Basketball Shootout'
  const canvasRef=useRef<HTMLCanvasElement>(null)
  const rafRef=useRef(0)
  const lastRef=useRef(0)
  const scene=useRef<Scene>({ball:null,keeperX:.5,keeperTarget:.5,particles:[],shake:0,result:''})
  const [phase,setPhase]=useState<Phase>('ready')
  const [round,setRound]=useState(0)
  const [score,setScore]=useState(0)
  const [aim,setAim]=useState(basketball?45:50)
  const [power,setPower]=useState(72)
  const [paused,setPaused]=useState(false)
  const [sound,setSound]=useState(true)
  const [lastResult,setLastResult]=useState('Set your shot and take your first attempt.')
  const [best,setBest]=useState(()=>{try{return Number(localStorage.getItem('adeverse-'+(basketball?'basketball':'penalty')+'-best')||0)}catch{return 0}})
  const total=basketball?10:5
  const title=basketball?'Basketball Shootout':'Football Penalty Shootout'

  function tone(freq=560){if(!sound)return;try{const C=window.AudioContext||(window as any).webkitAudioContext;const c=new C();const o=c.createOscillator(),g=c.createGain();o.frequency.value=freq;g.gain.value=.035;o.connect(g);g.connect(c.destination);o.start();g.gain.exponentialRampToValueAtTime(.001,c.currentTime+.18);o.stop(c.currentTime+.19);o.onended=()=>c.close()}catch{}}
  function reset(){scene.current={ball:null,keeperX:.5,keeperTarget:.5,particles:[],shake:0,result:''};setPhase('ready');setRound(0);setScore(0);const canvas=canvasRef.current;setAim(basketball&&canvas?recommendedBasketballAngle(canvas.clientWidth,canvas.clientHeight):basketball?45:50);setPower(72);setPaused(false);setLastResult(basketball?'Ten shots. Drag your aim and tune the power.':'Five penalties. Pick a corner and beat the goalkeeper.')}
  function burst(x:number,y:number){scene.current.particles=Array.from({length:22},()=>({x,y,vx:(Math.random()-.5)*260,vy:(Math.random()-.8)*260,life:.65+Math.random()*.45}))}
  function takeShot(){
    if(phase==='flight'||phase==='complete'||paused)return
    const c=canvasRef.current;if(!c)return
    const w=c.clientWidth,h=c.clientHeight
    if(!basketball){
      const targetX=w*(.25+(aim/100)*.5)
      const startX=w*.5,startY=h*.84
      const dx=targetX-startX,dy=h*.22-startY
      scene.current.keeperTarget=[.25,.5,.75][Math.floor(Math.random()*3)]
      scene.current.ball={x:startX,y:startY,vx:dx*(2.15+power/180),vy:dy*(2.15+power/180),r:Math.max(8,w*.018)}
      scene.current.result=''
    }else{
      const startX=w*.18,startY=h*.82
      const angle=aim*Math.PI/180
      const speed=500+power*4.5
      scene.current.ball={x:startX,y:startY,vx:Math.cos(angle)*speed,vy:-Math.sin(angle)*speed,r:Math.max(9,w*.022)}
      scene.current.result=''
    }
    setPhase('flight');tone(360)
  }
  function finishShot(made:boolean,label:string){
    const nextRound=round+1,nextScore=score+(made?1:0)
    setRound(nextRound);setScore(nextScore);setPhase(nextRound>=total?'complete':'result')
    setLastResult(label);scene.current.result=label
    if(made){tone(basketball?820:740);(()=>{const canvas=canvasRef.current;burst(canvas?canvas.clientWidth*.5:180,canvas?canvas.clientHeight*.25:100)})()}
    else {tone(190);scene.current.shake=9}
    if(nextRound>=total){
      if(nextScore>best){setBest(nextScore);try{localStorage.setItem('adeverse-'+(basketball?'basketball':'penalty')+'-best',String(nextScore))}catch{}}
      onSpeak?.('Full time. You scored '+nextScore+' out of '+total+'.')
    }
  }
  function nextAttempt(){if(phase==='result'){setPhase('ready');setLastResult('Attempt '+(round+1)+'. Adjust your shot and go again.')}}

  useEffect(()=>{
    if(!basketball)return
    const canvas=canvasRef.current
    if(canvas)setAim(recommendedBasketballAngle(canvas.clientWidth,canvas.clientHeight))
  },[basketball])

  useEffect(()=>{
    const canvas=canvasRef.current;if(!canvas)return
    const ctx=canvas.getContext('2d');if(!ctx)return
    const resize=()=>{const dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.max(1,Math.floor(canvas.clientWidth*dpr));canvas.height=Math.max(1,Math.floor(canvas.clientHeight*dpr));ctx.setTransform(dpr,0,0,dpr,0,0)}
    resize();const observer=new ResizeObserver(resize);observer.observe(canvas)
    const draw=(time:number)=>{
      const w=canvas.clientWidth,h=canvas.clientHeight,dt=Math.min(.032,(time-(lastRef.current||time))/1000);lastRef.current=time
      if(!paused&&phase==='flight'&&scene.current.ball){
        const b=scene.current.ball
        if(basketball){
          const previousX=b.x,previousY=b.y
          b.x+=b.vx*dt;b.y+=b.vy*dt;b.vy+=900*dt
          const rimX=w*.77,rimY=h*.29
          if(!scene.current.result&&b.vy>0&&previousY<rimY&&b.y>=rimY){
            const crossingX=previousX+(b.x-previousX)*(rimY-previousY)/(b.y-previousY)
            const offset=Math.abs(crossingX-rimX)
            if(offset<=w*.075){
              const made=offset<=Math.max(10,w*.045)
              scene.current.result=made?'made':'rim'
              if(made)burst(crossingX,rimY+10)
            }
          }
          if(b.x>w+40||b.y>h+30||b.y< -40){
            const result=scene.current.result
            const made=result==='made'
            scene.current.ball=null
            finishShot(made,made?'SWISH! Clean basket.':result==='rim'?'OFF THE RIM! Adjust your line and power.':'MISS! Adjust the arc and power.')
          }
        }else{
          b.x+=b.vx*dt;b.y+=b.vy*dt
          const goalY=h*.22,goalLeft=w*.27,goalRight=w*.73
          scene.current.keeperX+=(scene.current.keeperTarget-scene.current.keeperX)*Math.min(1,dt*4.8)
          const keeperPx=w*scene.current.keeperX
          if(b.y<=goalY+10){
            const saved=Math.abs(b.x-keeperPx)<w*.105
            const goal=b.x>goalLeft&&b.x<goalRight&&!saved
            scene.current.ball=null
            finishShot(goal,goal?'GOAL! You beat the goalkeeper.':saved?'SAVED! The keeper read your shot.':'WIDE! Keep it inside the posts.')
          }
        }
      }
      ctx.save()
      const shake=scene.current.shake;scene.current.shake=Math.max(0,shake-dt*30)
      if(shake>0)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake)
      if(basketball)drawBasketball(ctx,w,h,scene.current)
      else drawPenalty(ctx,w,h,scene.current)
      scene.current.particles=scene.current.particles.filter(p=>p.life>0)
      for(const p of scene.current.particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=360*dt;p.life-=dt;ctx.globalAlpha=clamp(p.life,0,1);ctx.fillStyle='#ffd166';ctx.beginPath();ctx.arc(p.x,p.y,3.5,0,Math.PI*2);ctx.fill()}
      ctx.globalAlpha=1;ctx.restore()
      rafRef.current=requestAnimationFrame(draw)
    }
    rafRef.current=requestAnimationFrame(draw)
    return()=>{cancelAnimationFrame(rafRef.current);observer.disconnect()}
  },[basketball,phase,paused])

  return <section className="ade-sport-game">
    <header className="ade-sport-top"><button onClick={onBack} aria-label="Back to games"><ArrowLeft/></button><div><span>ADEVERSE SPORTS ARENA</span><h1>{title}</h1><small>{basketball?'Arcade basketball · 10-shot challenge':'Football · Five-kick penalty match'}</small></div><button onClick={()=>setSound(v=>!v)} aria-label="Toggle sound">{sound?<Volume2/>:<VolumeX/>}</button><button onClick={()=>setPaused(v=>!v)} aria-label="Pause game">{paused?<Play/>:<Pause/>}</button></header>
    <div className="ade-sport-hud"><div><small>SCORE</small><strong>{score}<i> / {total}</i></strong></div><div><small>ATTEMPT</small><strong>{Math.min(round+1,total)}<i> / {total}</i></strong></div><div><small>PERSONAL BEST</small><strong>{best}<i> / {total}</i></strong></div><span className={phase==='flight'?'live':''}>{phase==='complete'?'FULL TIME':paused?'PAUSED':phase==='flight'?'IN PLAY':'READY'}</span></div>
    <div className="ade-sport-canvas-wrap"><canvas ref={canvasRef} aria-label={basketball?'Interactive basketball court and hoop':'Interactive football goal and goalkeeper'}/>{paused&&<div className="ade-sport-pause"><strong>GAME PAUSED</strong><button onClick={()=>setPaused(false)}><Play size={16}/> Resume</button></div>}{phase==='complete'&&<div className="ade-sport-end"><span>FINAL SCORE</span><strong>{score} / {total}</strong><p>{score===total?'PERFECT PERFORMANCE!':score>=total*.6?'Strong match. Keep sharpening your game.':'The next match is yours to win.'}</p><button onClick={reset}><RotateCcw size={16}/> Play another match</button></div>}</div>
    <div className="ade-sport-controls">
      {basketball?<><label>Shot angle <b>{aim}°</b><input type="range" min="20" max="70" value={aim} onChange={e=>setAim(Number(e.target.value))} disabled={phase==='flight'||phase==='complete'||paused}/></label><label>Shot power <b>{power}%</b><input type="range" min="25" max="100" value={power} onChange={e=>setPower(Number(e.target.value))} disabled={phase==='flight'||phase==='complete'||paused}/></label></>:<><div className="ade-sport-direction"><span>CHOOSE YOUR CORNER</span><div>{['LEFT','CENTRE','RIGHT'].map((v,i)=><button key={v} className={aim===[15,50,85][i]?'selected':''} onClick={()=>setAim([15,50,85][i])} disabled={phase==='flight'||phase==='complete'||paused}>{v}</button>)}</div></div><label>Shot power <b>{power}%</b><input type="range" min="30" max="100" value={power} onChange={e=>setPower(Number(e.target.value))} disabled={phase==='flight'||phase==='complete'||paused}/></label></>}
      <div className="ade-sport-action"><button className="ade-sport-primary" onClick={phase==='result'?nextAttempt:takeShot} disabled={paused||phase==='flight'||phase==='complete'}>{phase==='result'?'NEXT ATTEMPT':basketball?'SHOOT BALL':'TAKE PENALTY'}</button><button className="ade-sport-reset" onClick={reset}><RotateCcw size={16}/> Restart</button></div><p aria-live="polite">{lastResult}</p>
    </div>
  </section>
}

function drawPenalty(ctx:CanvasRenderingContext2D,w:number,h:number,s:Scene){
  const grass=ctx.createLinearGradient(0,0,0,h);grass.addColorStop(0,'#1a7954');grass.addColorStop(1,'#0b4939');ctx.fillStyle=grass;ctx.fillRect(0,0,w,h)
  for(let i=0;i<8;i++){ctx.fillStyle=i%2?'#ffffff08':'#001d1420';ctx.fillRect(0,h*i/8,w,h/8)}
  const left=w*.25,right=w*.75,top=h*.12,bottom=h*.34
  ctx.fillStyle='#eaf6ed';ctx.fillRect(left,top,right-left,7);ctx.fillRect(left,top,7,bottom-top);ctx.fillRect(right-7,top,7,bottom-top)
  ctx.strokeStyle='#ffffff';ctx.lineWidth=2;ctx.strokeRect(w*.16,h*.08,w*.68,h*.37)
  for(let x=left+10;x<right-5;x+=18){ctx.strokeStyle='#ffffff24';ctx.beginPath();ctx.moveTo(x,top+8);ctx.lineTo(x,bottom);ctx.stroke()}
  const kx=w*s.keeperX,ky=h*.27
  ctx.fillStyle='#f4c36a';ctx.beginPath();ctx.arc(kx,ky-19,10,0,Math.PI*2);ctx.fill()
  ctx.strokeStyle='#f4c36a';ctx.lineWidth=11;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(kx,ky-8);ctx.lineTo(kx,ky+22);ctx.moveTo(kx,ky+1);ctx.lineTo(kx-w*.07,ky-5);ctx.moveTo(kx,ky+1);ctx.lineTo(kx+w*.07,ky-5);ctx.moveTo(kx,ky+22);ctx.lineTo(kx-w*.04,ky+43);ctx.moveTo(kx,ky+22);ctx.lineTo(kx+w*.04,ky+43);ctx.stroke()
  ctx.fillStyle='#ffffff';ctx.font='bold 12px system-ui';ctx.textAlign='center';ctx.fillText('GOALKEEPER',kx,ky+61)
  ctx.fillStyle='#ffffff20';ctx.beginPath();ctx.ellipse(w*.5,h*.84,w*.13,12,0,0,Math.PI*2);ctx.fill()
  if(s.ball){ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(s.ball.x,s.ball.y,s.ball.r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#1b2833';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle='#202c38';ctx.beginPath();ctx.arc(s.ball.x,s.ball.y,Math.max(2,s.ball.r*.35),0,Math.PI*2);ctx.fill()}
  else{ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(w*.5,h*.84,Math.max(9,w*.018),0,Math.PI*2);ctx.fill();ctx.strokeStyle='#1b2833';ctx.lineWidth=2;ctx.stroke()}
  ctx.fillStyle='#ffffffaa';ctx.font='11px system-ui';ctx.fillText('PENALTY AREA',w*.5,h*.48)
}

function drawBasketball(ctx:CanvasRenderingContext2D,w:number,h:number,s:Scene){
  const sky=ctx.createLinearGradient(0,0,0,h);sky.addColorStop(0,'#172b4d');sky.addColorStop(1,'#263f65');ctx.fillStyle=sky;ctx.fillRect(0,0,w,h)
  ctx.fillStyle='#c98b50';ctx.fillRect(0,h*.68,w,h*.32)
  ctx.strokeStyle='#fff8';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,h*.68);ctx.lineTo(w,h*.68);ctx.stroke()
  ctx.fillStyle='#f5f5f5';ctx.fillRect(w*.81,h*.12,w*.025,h*.28);ctx.fillRect(w*.77,h*.2,w*.11,h*.018)
  ctx.strokeStyle='#ff7139';ctx.lineWidth=6;ctx.beginPath();ctx.ellipse(w*.77,h*.29,w*.07,7,0,0,Math.PI*2);ctx.stroke()
  ctx.strokeStyle='#ffffff99';ctx.lineWidth=1;for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(w*(.71+i*.03),h*.3);ctx.lineTo(w*(.72+i*.025),h*.43);ctx.stroke()}
  ctx.strokeStyle='#ffffff55';ctx.beginPath();ctx.arc(w*.18,h*.82,w*.19,Math.PI*1.15,Math.PI*1.85);ctx.stroke()
  if(s.ball){ctx.fillStyle='#ed7a26';ctx.beginPath();ctx.arc(s.ball.x,s.ball.y,s.ball.r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#4a2b19';ctx.lineWidth=2;ctx.stroke();ctx.beginPath();ctx.moveTo(s.ball.x-s.ball.r,s.ball.y);ctx.lineTo(s.ball.x+s.ball.r,s.ball.y);ctx.moveTo(s.ball.x,s.ball.y-s.ball.r);ctx.lineTo(s.ball.x,s.ball.y+s.ball.r);ctx.stroke()}
  else{ctx.fillStyle='#ed7a26';ctx.beginPath();ctx.arc(w*.18,h*.82,Math.max(10,w*.022),0,Math.PI*2);ctx.fill();ctx.strokeStyle='#4a2b19';ctx.lineWidth=2;ctx.stroke()}
}
