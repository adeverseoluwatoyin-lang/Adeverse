import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { ArrowLeft, RotateCcw } from 'lucide-react'

type Mark='X'|'O'|''
const wins=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
function winner(board:Mark[]){for(const line of wins){const [a,b,c]=line;if(board[a]&&board[a]===board[b]&&board[a]===board[c])return board[a]}return board.every(Boolean)?'draw':null}
function bestMove(board:Mark[],turn:Mark):number{
 let best=-Infinity,choice=-1
 for(let i=0;i<9;i++)if(!board[i]){const next=[...board];next[i]=turn;const score=minimax(next,'O');if(score>best){best=score;choice=i}}
 return choice
}
function minimax(board:Mark[],turn:Mark):number{
 const result=winner(board);if(result==='O')return 10;if(result==='X')return -10;if(result==='draw')return 0
 const scores:number[]=[]
 for(let i=0;i<9;i++)if(!board[i]){const next=[...board];next[i]=turn;scores.push(minimax(next,turn==='O'?'X':'O'))}
 return turn==='O'?Math.max(...scores):Math.min(...scores)
}
export default function TicTacToe({onBack,onSpeak}:{onBack:()=>void;onSpeak?:(line:string)=>void}){
 const [board,setBoard]=useState<Mark[]>(Array(9).fill(''));const [turn,setTurn]=useState<Mark>('X');const [mode,setMode]=useState<'cpu'|'local'>('cpu');const [score,setScore]=useState({X:0,O:0,draw:0})
 const result=useMemo(()=>winner(board),[board]);const [busy,setBusy]=useState(false);const cpuTimer=useRef<number|null>(null)
 useEffect(()=>()=>{if(cpuTimer.current!==null)window.clearTimeout(cpuTimer.current)},[])
 function play(index:number){if(board[index]||result||busy)return;const next=[...board];next[index]=turn;const outcome=winner(next);setBoard(next);if(outcome){setScore(s=>({...s,[outcome]:s[outcome]+1}));onSpeak?.(outcome==='draw'?'A draw. Good game.':outcome+' wins the round.');return}const other=turn==='X'?'O':'X';setTurn(other);if(mode==='cpu'&&other==='O'){setBusy(true);cpuTimer.current=window.setTimeout(()=>{cpuTimer.current=null;setBoard(current=>{const move=bestMove(current,'O');if(move<0)return current;const updated=[...current];updated[move]='O';const won=winner(updated);if(won)setScore(s=>({...s,[won]:s[won]+1}));return updated});setTurn('X');setBusy(false)},380)}}
 function reset(){if(cpuTimer.current!==null){window.clearTimeout(cpuTimer.current);cpuTimer.current=null}setBoard(Array(9).fill(''));setTurn('X');setBusy(false)}
 return <main style={{maxWidth:680,margin:'0 auto',padding:'20px',color:'var(--text-primary,#f5f7fa)'}}><button onClick={onBack} style={btn}><ArrowLeft size={17}/> Back to games</button><header style={{textAlign:'center',padding:'18px 0'}}><small style={{letterSpacing:3,opacity:.7}}>ADEVERSE CLASSIC</small><h1 style={{fontSize:34,margin:'8px 0'}}>Tic-Tac-Toe</h1><p>Three in a row. One clean win.</p></header><div style={{display:'flex',gap:8,justifyContent:'center',marginBottom:16}}><button style={mode==='cpu'?active:btn} onClick={()=>{setMode('cpu');reset()}}>Play vs computer</button><button style={mode==='local'?active:btn} onClick={()=>{setMode('local');reset()}}>Two players</button></div><div style={{display:'flex',justifyContent:'space-around',margin:'12px 0 20px',textAlign:'center'}}><div><b>{score.X}</b><small style={sub}>PLAYER X</small></div><div><b>{score.draw}</b><small style={sub}>DRAWS</small></div><div><b>{score.O}</b><small style={sub}>{mode==='cpu'?'CPU O':'PLAYER O'}</small></div></div><div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:9,maxWidth:390,margin:'auto'}}>{board.map((cell,i)=><button key={i} aria-label={'Square '+(i+1)+' '+(cell||'empty')} onClick={()=>play(i)} style={{aspectRatio:'1',fontSize:48,fontWeight:800,borderRadius:18,border:'1px solid #526477',background:cell?'#193d50':'#102535',color:cell==='X'?'#63d6ff':'#f4c76b'}}>{cell}</button>)}</div><p aria-live="polite" style={{textAlign:'center',fontSize:19,fontWeight:700,margin:22}}>{result?(result==='draw'?'It is a draw!':result+' wins!'):(busy?'Computer is thinking…':'Player '+turn+' to move')}</p><div style={{display:'flex',justifyContent:'center',gap:10}}><button style={active} onClick={reset}><RotateCcw size={16}/> New round</button><button style={btn} onClick={()=>setScore({X:0,O:0,draw:0})}>Reset scores</button></div></main>
}
const btn:CSSProperties={display:'inline-flex',alignItems:'center',gap:7,padding:'11px 15px',borderRadius:12,border:'1px solid #526477',background:'#172c3d',color:'white',cursor:'pointer'}
const active:CSSProperties={...btn,background:'#126b89',borderColor:'#38bde9'}
const sub:CSSProperties={display:'block',fontSize:10,letterSpacing:1,opacity:.65,marginTop:4}
