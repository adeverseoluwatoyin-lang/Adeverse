import { useCallback, useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, Pause, Play, RotateCw, Sparkles, Trophy } from 'lucide-react'

type Piece={name:string;color:string;shape:number[][]}
type Cell=string|null
type Status='ready'|'playing'|'paused'|'over'
const W=10,H=20
const shapes:Piece[]=[
 {name:'I',color:'#38bdf8',shape:[[1,1,1,1]]},
 {name:'O',color:'#facc15',shape:[[1,1],[1,1]]},
 {name:'T',color:'#c084fc',shape:[[0,1,0],[1,1,1]]},
 {name:'S',color:'#4ade80',shape:[[0,1,1],[1,1,0]]},
 {name:'Z',color:'#fb7185',shape:[[1,1,0],[0,1,1]]},
 {name:'J',color:'#60a5fa',shape:[[1,0,0],[1,1,1]]},
 {name:'L',color:'#fb923c',shape:[[0,0,1],[1,1,1]]},
]
const emptyBoard=():Cell[][]=>Array.from({length:H},()=>Array<Cell>(W).fill(null))
const cloneShape=(shape:number[][])=>shape.map(row=>[...row])
const rotateShape=(shape:number[][])=>shape[0].map((_,i)=>shape.map(row=>row[i]).reverse())
const randomPiece=()=>{const p=shapes[Math.floor(Math.random()*shapes.length)];return {...p,shape:cloneShape(p.shape)}}
function fits(board:Cell[][],shape:number[][],x:number,y:number){
 for(let r=0;r<shape.length;r++)for(let c=0;c<shape[r].length;c++)if(shape[r][c]){
  const bx=x+c,by=y+r
  if(bx<0||bx>=W||by>=H||(by>=0&&board[by][bx]))return false
 }
 return true
}

export default function TetrisArena({onBack}:{onBack:()=>void}){
 const [board,setBoard]=useState<Cell[][]>(emptyBoard)
 const [piece,setPiece]=useState<Piece|null>(null)
 const [next,setNext]=useState<Piece>(randomPiece)
 const [position,setPosition]=useState({x:3,y:0})
 const [score,setScore]=useState(0)
 const [lines,setLines]=useState(0)
 const [status,setStatus]=useState<Status>('ready')
 const [best,setBest]=useState(()=>{try{return Number(localStorage.getItem('adeverse-tetris-best')||0)}catch{return 0}})
 const level=Math.floor(lines/10)+1
 const start=useCallback(()=>{
  const fresh=emptyBoard(),first=randomPiece(),upcoming=randomPiece()
  setBoard(fresh);setPiece(first);setNext(upcoming);setPosition({x:Math.floor((W-first.shape[0].length)/2),y:0})
  setScore(0);setLines(0);setStatus('playing')
 },[])
 const finish=useCallback((finalScore:number)=>{
  setStatus('over');setBest(old=>{const value=Math.max(old,finalScore);try{localStorage.setItem('adeverse-tetris-best',String(value))}catch{};return value})
 },[])
 const lock=useCallback(()=>{
  if(!piece)return
  const merged=board.map(row=>[...row])
  piece.shape.forEach((row,r)=>row.forEach((cell,c)=>{if(cell&&position.y+r>=0)merged[position.y+r][position.x+c]=piece.color}))
  const remaining=merged.filter(row=>row.some(cell=>!cell))
  const cleared=H-remaining.length
  const nextBoard=[...Array.from({length:cleared},()=>Array<Cell>(W).fill(null)),...remaining]
  const total=lines+cleared
  const points=[0,100,300,500,800][cleared]||0
  const totalScore=score+points*level
  setBoard(nextBoard);setLines(total);setScore(totalScore)
  const spawn=next,upcoming=randomPiece()
  const spawnX=Math.floor((W-spawn.shape[0].length)/2)
  setNext(upcoming);setPiece(spawn);setPosition({x:spawnX,y:0})
  if(!fits(nextBoard,spawn.shape,spawnX,0))finish(totalScore)
 },[piece,board,position,lines,score,level,next,finish])
 const step=useCallback(()=>{
  if(status!=='playing'||!piece)return
  if(fits(board,piece.shape,position.x,position.y+1))setPosition(p=>({...p,y:p.y+1}))
  else lock()
 },[status,piece,board,position,lock])
 const move=useCallback((dx:number)=>{
  if(status!=='playing'||!piece)return
  if(fits(board,piece.shape,position.x+dx,position.y))setPosition(p=>({...p,x:p.x+dx}))
 },[status,piece,board,position])
 const rotate=useCallback(()=>{
  if(status!=='playing'||!piece)return
  const turned=rotateShape(piece.shape)
  for(const offset of [0,-1,1,-2,2])if(fits(board,turned,position.x+offset,position.y)){setPiece(p=>p?{...p,shape:turned}:p);setPosition(p=>({...p,x:p.x+offset}));return}
 },[status,piece,board,position])
 const hardDrop=useCallback(()=>{
  if(status!=='playing'||!piece)return
  let y=position.y
  while(fits(board,piece.shape,position.x,y+1))y++
  const merged=board.map(row=>[...row])
  piece.shape.forEach((row,r)=>row.forEach((cell,c)=>{if(cell&&y+r>=0)merged[y+r][position.x+c]=piece.color}))
  const remaining=merged.filter(row=>row.some(cell=>!cell)),cleared=H-remaining.length
  const nextBoard=[...Array.from({length:cleared},()=>Array<Cell>(W).fill(null)),...remaining]
  const total=lines+cleared,totalScore=score+([0,100,300,500,800][cleared]||0)*level
  setBoard(nextBoard);setLines(total);setScore(totalScore)
  const spawn=next,upcoming=randomPiece(),spawnX=Math.floor((W-spawn.shape[0].length)/2)
  setNext(upcoming);setPiece(spawn);setPosition({x:spawnX,y:0})
  if(!fits(nextBoard,spawn.shape,spawnX,0))finish(totalScore)
 },[status,piece,position,board,lines,score,level,next,finish])
 useEffect(()=>{if(status!=='playing')return;const timer=window.setInterval(step,Math.max(95,720-(level-1)*55));return()=>window.clearInterval(timer)},[status,step,level])
 useEffect(()=>{
  const onKey=(event:KeyboardEvent)=>{
   if(['ArrowLeft','ArrowRight','ArrowDown','ArrowUp',' '].includes(event.key))event.preventDefault()
   if(event.key==='ArrowLeft')move(-1);else if(event.key==='ArrowRight')move(1);else if(event.key==='ArrowDown')step();else if(event.key==='ArrowUp'||event.key==='x'||event.key==='X')rotate();else if(event.key===' ')hardDrop();else if(event.key==='Escape')setStatus(s=>s==='playing'?'paused':s==='paused'?'playing':s)
  }
  window.addEventListener('keydown',onKey);return()=>window.removeEventListener('keydown',onKey)
 },[move,step,rotate,hardDrop])
 const display=board.map(row=>[...row])
 if(piece)piece.shape.forEach((row,r)=>row.forEach((cell,c)=>{const y=position.y+r,x=position.x+c;if(cell&&y>=0&&y<H&&x>=0&&x<W)display[y][x]=piece.color}))
 return <section className="tetris-arena">
  <header className="tetris-top"><button onClick={onBack} aria-label="Back to Game Library"><ArrowLeft size={18}/></button><div><span>ADEVERSE ARCADE</span><h1>Tetris Arena</h1></div><div className="tetris-best"><Trophy size={16}/><b>{best.toLocaleString()}</b><small>BEST</small></div></header>
  <div className="tetris-layout"><div className="tetris-board-wrap"><div className="tetris-board" role="grid" aria-label="Tetris playfield">{display.flatMap((row,r)=>row.map((cell,col)=><span key={r+'-'+col} role="gridcell" className={cell?'filled':''} style={cell?{'--piece-color':cell} as CSSProperties:undefined}/>))}</div>
   {status!=='playing'&&<div className="tetris-overlay">{status==='ready'?<><Sparkles size={30}/><h2>Ready to stack?</h2><p>Complete lines, build combos and climb the levels.</p><button onClick={start}><Play size={16}/> Start game</button></>:status==='paused'?<><Pause size={30}/><h2>Game paused</h2><button onClick={()=>setStatus('playing')}><Play size={16}/> Resume</button></>:<><Trophy size={30}/><h2>Game over</h2><p>{score.toLocaleString()} points · {lines} lines cleared</p><button onClick={start}>Play again</button></>}</div>}
  </div><aside className="tetris-side"><div><span>SCORE</span><strong>{score.toLocaleString()}</strong></div><div><span>LINES</span><strong>{lines}</strong></div><div><span>LEVEL</span><strong>{level}</strong></div><section><span>NEXT PIECE</span><div className="tetris-next">{next.shape.flatMap((row,r)=>row.map((cell,c)=><i key={r+'-'+c} style={cell?{background:next.color}:undefined}/>))}</div></section><button onClick={()=>setStatus(s=>s==='playing'?'paused':s==='paused'?'playing':s)} disabled={status==='ready'||status==='over'}>{status==='paused'?<Play size={15}/>:<Pause size={15}/>} {status==='paused'?'Resume':'Pause'}</button><button onClick={start}><RotateCw size={15}/> Restart</button><small>← → Move · ↓ Soft drop · ↑ Rotate · Space Hard drop · Esc Pause</small></aside></div>
  <div className="tetris-touch-controls"><button onClick={()=>move(-1)} disabled={status!=='playing'}><ArrowLeft/></button><button onClick={rotate} disabled={status!=='playing'}><RotateCw/></button><button onClick={()=>move(1)} disabled={status!=='playing'}><ArrowRight/></button><button onClick={step} disabled={status!=='playing'}><ArrowDown/></button><button onClick={hardDrop} disabled={status!=='playing'}>DROP</button></div>
  <p className="tetris-tip">One row at a time. Keep the stack low, clear four lines together, and let the pace rise as your level increases.</p>
 </section>
}
