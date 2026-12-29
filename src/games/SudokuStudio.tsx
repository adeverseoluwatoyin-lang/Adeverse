import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, CheckCircle2, Clock3, Lightbulb, Pencil, RotateCcw, Trophy } from 'lucide-react'

type Difficulty='Easy'|'Medium'|'Hard'
const solution=[
 '534678912','672195348','198342567','859761423','426853791',
 '713924856','961537284','287419635','345286179',
]
const base=[
 '530070000','600195000','098000060','800060003','400803001',
 '700020006','060000280','000419005','000080079',
]
const clone=(rows:number[][])=>rows.map(row=>[...row])
const buildPuzzle=(difficulty:Difficulty)=>{
 const reveal=difficulty==='Easy'?new Set([2,4,8,12,16,20,24,28,32,36,40,44,48,52,56,60,64,68,72,76]):new Set<number>()
 const extra=difficulty==='Hard'?new Set([0,1,4,9,12,19,27,31,36,40,45,55]):new Set<number>()
 const givens=base.map((row,r)=>row.split('').map((v,c)=>{
  const index=r*9+c
  if(v!=='0'&&!extra.has(index))return Number(v)
  if(difficulty==='Easy'&&reveal.has(index))return Number(solution[r][c])
  return 0
 }))
 return givens
}
export default function SudokuStudio({onBack}:{onBack:()=>void}){
 const [difficulty,setDifficulty]=useState<Difficulty>('Medium')
 const [givens,setGivens]=useState<number[][]>(()=>buildPuzzle('Medium'))
 const [board,setBoard]=useState<number[][]>(()=>buildPuzzle('Medium'))
 const [selected,setSelected]=useState<number|null>(null)
 const [notes,setNotes]=useState<Record<number,number[]>>({})
 const [noteMode,setNoteMode]=useState(false)
 const [mistakes,setMistakes]=useState(0)
 const [hints,setHints]=useState(3)
 const [seconds,setSeconds]=useState(0)
 const [started,setStarted]=useState(false)
 const [checked,setChecked]=useState(false)
 const [won,setWon]=useState(false)
 const [message,setMessage]=useState('Choose a square, then enter a number.')
 const [best,setBest]=useState(()=>{try{return Number(localStorage.getItem('adeverse-sudoku-best')||0)}catch{return 0}})
 useEffect(()=>{if(!started||won)return;const timer=window.setInterval(()=>setSeconds(s=>s+1),1000);return()=>window.clearInterval(timer)},[started,won])
 const conflicts=useMemo(()=>{
  const bad=new Set<number>()
  for(let r=0;r<9;r++)for(let c=0;c<9;c++){
   const v=board[r][c];if(!v)continue
   for(let k=0;k<9;k++){if(k!==c&&board[r][k]===v)bad.add(r*9+c);if(k!==r&&board[k][c]===v)bad.add(r*9+c)}
   const br=Math.floor(r/3)*3,bc=Math.floor(c/3)*3
   for(let rr=br;rr<br+3;rr++)for(let cc=bc;cc<bc+3;cc++)if((rr!==r||cc!==c)&&board[rr][cc]===v)bad.add(r*9+c)
  }
  return bad
 },[board])
 const complete=board.every(row=>row.every(Boolean))
 function reset(level:Difficulty){
  const puzzle=buildPuzzle(level);setDifficulty(level);setGivens(clone(puzzle));setBoard(clone(puzzle));setSelected(null);setNotes({});setNoteMode(false);setMistakes(0);setHints(3);setSeconds(0);setStarted(false);setChecked(false);setWon(false);setMessage('New puzzle ready. Fill every row, column and 3×3 box with 1–9.')
 }
 function enter(value:number){
  if(selected===null||won)return
  setStarted(true)
  const r=Math.floor(selected/9),c=selected%9
  if(givens[r][c])return
  if(noteMode){setNotes(old=>{const current=old[selected]||[];return {...old,[selected]:current.includes(value)?current.filter(n=>n!==value):[...current,value].sort()}});return}
  const next=clone(board);next[r][c]=value;setBoard(next);setNotes(old=>{const copy={...old};delete copy[selected];return copy});setChecked(false)
  if(value!==Number(solution[r][c])){setMistakes(n=>n+1);setMessage('That number does not match the solution. Check the row, column and box.')}
  else setMessage('Good placement. Keep building the grid.')
  if(next.every(row=>row.every(Boolean))&&next.every((row,rr)=>row.every((v,cc)=>v===Number(solution[rr][cc])))){
   setWon(true);setMessage('Puzzle solved. Excellent concentration!')
   saveBest()
  }
 }
 function hint(){
  if(selected===null||hints<=0||won)return
  setStarted(true)
  const r=Math.floor(selected/9),c=selected%9
  if(givens[r][c]){setMessage('Choose an empty square for a hint.');return}
  const next=clone(board);next[r][c]=Number(solution[r][c]);setBoard(next);setHints(n=>n-1);setNotes(old=>{const copy={...old};delete copy[selected];return copy});setMessage('A correct number has been revealed.')
  if(next.every((row,rr)=>row.every((v,cc)=>v===Number(solution[rr][cc])))){setWon(true);saveBest();setMessage('Puzzle solved. Excellent concentration!')}
 }
 function check(){
  setChecked(true)
  if(conflicts.size){setMessage('There are duplicate numbers in a row, column or box. Review the highlighted squares.')}
  else if(complete&&board.every((row,r)=>row.every((v,c)=>v===Number(solution[r][c])))){setWon(true);saveBest();setMessage('Puzzle solved. Excellent concentration!')}
  else if(complete)setMessage('The grid is filled, but some values do not match the solution.')
  else setMessage('No visible duplicates. Keep filling the remaining squares.')
 }
 const formatTime=(n:number)=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')
 function saveBest(){setBest(old=>{const value=old?Math.min(old,Math.max(1,seconds)):Math.max(1,seconds);try{localStorage.setItem('adeverse-sudoku-best',String(value))}catch{};return value})}
 return <section className="sudoku-studio">
  <header className="sudoku-head"><button onClick={onBack}><ArrowLeft size={18}/></button><div><span>ADEVERSE · LOGIC PUZZLES</span><h1>Sudoku Studio</h1></div><div className="sudoku-timer"><Clock3 size={15}/>{formatTime(seconds)}</div></header>
  <div className="sudoku-intro"><div><span>FOCUS · LOGIC · PATIENCE</span><h2>Fill the grid. Trust the logic.</h2><p>Every row, column and 3×3 box must contain each number from 1 to 9 exactly once.</p></div><div className="sudoku-best"><Trophy size={17}/><strong>{best?formatTime(best):'—'}</strong><small>BEST TIME</small></div></div>
  <div className="sudoku-levels">{(['Easy','Medium','Hard'] as Difficulty[]).map(level=><button key={level} className={difficulty===level?'active':''} onClick={()=>reset(level)}>{level}</button>)}</div>
  <div className="sudoku-main"><div className="sudoku-grid" role="grid" aria-label="Sudoku puzzle">{board.flatMap((row,r)=>row.map((value,c)=>{const index=r*9+c,selectedValue=selected===index,related=selected!==null&&(Math.floor(selected/9)===r||selected%9===c||(Math.floor(Math.floor(selected/9)/3)===Math.floor(r/3)&&Math.floor((selected%9)/3)===Math.floor(c/3))),same=selected!==null&&value!==0&&value===board[Math.floor(selected/9)][selected%9];return <button key={index} role="gridcell" className={['sudoku-cell',givens[r][c]?'given':'editable',selectedValue?'selected':'',related?'related':'',same?'same':'',checked&&conflicts.has(index)?'conflict':''].filter(Boolean).join(' ')} onClick={()=>{setSelected(index);setStarted(true)}}>{value||<small>{(notes[index]||[]).join(' ')}</small>}</button>}))}</div>
   <aside className="sudoku-panel"><div className="sudoku-stats"><span>MISTAKES <b>{mistakes}</b></span><span>HINTS <b>{hints}</b></span></div><div className="sudoku-numbers">{[1,2,3,4,5,6,7,8,9].map(n=><button key={n} onClick={()=>enter(n)} disabled={won}>{n}</button>)}</div><button className={noteMode?'active':''} onClick={()=>setNoteMode(v=>!v)}><Pencil size={15}/>{noteMode?'Notes on':'Notes off'}</button><button onClick={hint} disabled={hints===0||won}><Lightbulb size={15}/>Reveal selected</button><button onClick={check}><CheckCircle2 size={15}/>Check board</button><button onClick={()=>reset(difficulty)}><RotateCcw size={15}/>Restart puzzle</button></aside>
  </div>
  <div className={'sudoku-message '+(won?'won':'')} role="status">{won?<Trophy size={17}/>:<Lightbulb size={16}/>}<span>{won?'Puzzle completed! '+formatTime(seconds)+' elapsed.':message}</span></div>
  <p className="sudoku-footnote">Select a cell and use the number pad. Notes mode lets you pencil in candidates. Hints are limited to three per puzzle.</p>
 </section>
}
