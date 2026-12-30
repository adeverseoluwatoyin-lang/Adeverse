import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, RotateCcw, Crown, Bot, Users, Lightbulb } from 'lucide-react'
import './chess-master.css'

type Side = 'w' | 'b'
type Kind = 'K' | 'Q' | 'R' | 'B' | 'N' | 'P'
type Piece = { side: Side; kind: Kind }
type CastlingRights = { wk:boolean; wq:boolean; bk:boolean; bq:boolean }
type Move = { from: number; to: number; board: (Piece | null)[]; rookMove?: [number,number]; enPassantCapture?: number; pawnDouble?: boolean }
const initialRights = ():CastlingRights => ({wk:true,wq:true,bk:true,bq:true})
const glyph: Record<Side, Record<Kind, string>> = {
  w: { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙' },
  b: { K: '♚', Q: '♛', R: '♜', B: '♝', N: '♞', P: '♟' },
}
const initialBoard = (): (Piece | null)[] => {
  const row: Kind[] = ['R','N','B','Q','K','B','N','R']
  return [...row.map(kind => ({ side: 'b' as Side, kind })), ...Array.from({length:8},()=>({side:'b' as Side,kind:'P' as Kind})), ...Array.from({length:32},()=>null), ...Array.from({length:8},()=>({side:'w' as Side,kind:'P' as Kind})), ...row.map(kind => ({side:'w' as Side,kind}))]
}
const inside = (r:number,c:number) => r>=0&&r<8&&c>=0&&c<8
function attacks(board:(Piece|null)[], target:number, by:Side) {
  const tr=Math.floor(target/8),tc=target%8
  for(let i=0;i<64;i++){
    const p=board[i];if(!p||p.side!==by)continue
    const r=Math.floor(i/8),c=i%8,dr=tr-r,dc=tc-c
    if(p.kind==='P'&&dr===(by==='w'?-1:1)&&Math.abs(dc)===1)return true
    if(p.kind==='N'&&((Math.abs(dr)===2&&Math.abs(dc)===1)||(Math.abs(dr)===1&&Math.abs(dc)===2)))return true
    if(p.kind==='K'&&Math.max(Math.abs(dr),Math.abs(dc))===1)return true
    if(p.kind==='B'||p.kind==='R'||p.kind==='Q'){
      const diagonal=Math.abs(dr)===Math.abs(dc)&&dr!==0
      const straight=(dr===0)!==(dc===0)
      if((p.kind==='B'&&!diagonal)||(p.kind==='R'&&!straight)||(p.kind==='Q'&&!diagonal&&!straight))continue
      const sr=Math.sign(dr),sc=Math.sign(dc);let rr=r+sr,cc=c+sc,clear=true
      while(rr!==tr||cc!==tc){if(board[rr*8+cc]){clear=false;break}rr+=sr;cc+=sc}
      if(clear)return true
    }
  }
  return false
}
function kingSquare(board:(Piece|null)[],side:Side){return board.findIndex(p=>p?.side===side&&p.kind==='K')}
function inCheck(board:(Piece|null)[],side:Side){const k=kingSquare(board,side);return k>=0&&attacks(board,k,side==='w'?'b':'w')}
function pseudoMoves(board:(Piece|null)[],from:number,rights:CastlingRights,enPassantTarget:number|null):Move[]{
  const p=board[from];if(!p)return []
  const r=Math.floor(from/8),c=from%8,out:Move[]=[]
  const add=(to:number)=>{const target=board[to];if((!target||target.side!==p.side)&&target?.kind!=='K'){const next=[...board];next[to]=next[from];next[from]=null;if(p.kind==='P'&&(Math.floor(to/8)===0||Math.floor(to/8)===7))next[to]={side:p.side,kind:'Q'};out.push({from,to,board:next,...(p.kind==='P'&&Math.abs(Math.floor(to/8)-r)===2?{pawnDouble:true}:{})})}}
  if(p.kind==='P'){
    const d=p.side==='w'?-1:1,nr=r+d
    if(inside(nr,c)&&!board[nr*8+c]){add(nr*8+c);const start=p.side==='w'?6:1;if(r===start&&!board[(r+2*d)*8+c])add((r+2*d)*8+c)}
    for(const dc of [-1,1]){const rr=r+d,cc=c+dc;if(inside(rr,cc)&&board[rr*8+cc]&&board[rr*8+cc]?.side!==p.side)add(rr*8+cc);const ep=rr*8+cc;if(inside(rr,cc)&&enPassantTarget===ep&&!board[ep]){const captured=ep-d*8;if(board[captured]?.kind==='P'&&board[captured]?.side!==p.side){const next=[...board];next[ep]=next[from];next[from]=null;next[captured]=null;out.push({from,to:ep,board:next,enPassantCapture:captured})}}}
  } else if(p.kind==='N'){
    for(const [dr,dc] of [[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]]){const rr=r+dr,cc=c+dc;if(inside(rr,cc))add(rr*8+cc)}
  } else if(p.kind==='K'){
    for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++)if((dr||dc)&&inside(r+dr,c+dc))add((r+dr)*8+c+dc)
    const home=p.side==='w'?7:0,enemy=p.side==='w'?'b':'w',kingSide=p.side==='w'?rights.wk:rights.bk,queenSide=p.side==='w'?rights.wq:rights.bq
    if(r===home&&c===4&&!inCheck(board,p.side)){
      if(kingSide&&!board[home*8+5]&&!board[home*8+6]&&board[home*8+7]?.kind==='R'&&board[home*8+7]?.side===p.side&&!attacks(board,home*8+5,enemy)&&!attacks(board,home*8+6,enemy)){const next=[...board];next[home*8+6]=next[from];next[from]=null;next[home*8+5]=next[home*8+7];next[home*8+7]=null;out.push({from,to:home*8+6,board:next,rookMove:[home*8+7,home*8+5]})}
      if(queenSide&&!board[home*8+1]&&!board[home*8+2]&&!board[home*8+3]&&board[home*8]?.kind==='R'&&board[home*8]?.side===p.side&&!attacks(board,home*8+3,enemy)&&!attacks(board,home*8+2,enemy)){const next=[...board];next[home*8+2]=next[from];next[from]=null;next[home*8+3]=next[home*8];next[home*8]=null;out.push({from,to:home*8+2,board:next,rookMove:[home*8,home*8+3]})}
    }
  } else {
    const dirs:number[][]=[]
    if(p.kind==='B'||p.kind==='Q')dirs.push([-1,-1],[-1,1],[1,-1],[1,1])
    if(p.kind==='R'||p.kind==='Q')dirs.push([-1,0],[1,0],[0,-1],[0,1])
    for(const [dr,dc] of dirs){let rr=r+dr,cc=c+dc;while(inside(rr,cc)){const to=rr*8+cc;if(board[to]){if(board[to]?.side!==p.side)add(to);break}add(to);rr+=dr;cc+=dc}}
  }
  return out
}
function legalMoves(board:(Piece|null)[],side:Side,rights:CastlingRights,enPassantTarget:number|null):Move[]{
  const moves:Move[]=[]
  board.forEach((p,from)=>{if(p?.side===side)for(const move of pseudoMoves(board,from,rights,enPassantTarget))if(!inCheck(move.board,side))moves.push(move)})
  return moves
}
function updatedCastlingRights(rights:CastlingRights,board:(Piece|null)[],move:Move,side:Side):CastlingRights{
  const next={...rights},piece=board[move.from],capturedSquare=move.enPassantCapture??move.to
  if(piece?.kind==='K'){if(side==='w'){next.wk=false;next.wq=false}else{next.bk=false;next.bq=false}}
  if(piece?.kind==='R'){if(move.from===56)next.wq=false;if(move.from===63)next.wk=false;if(move.from===0)next.bq=false;if(move.from===7)next.bk=false}
  if(board[capturedSquare]?.kind==='R'){if(capturedSquare===56)next.wq=false;if(capturedSquare===63)next.wk=false;if(capturedSquare===0)next.bq=false;if(capturedSquare===7)next.bk=false}
  return next
}
function positionKey(board:(Piece|null)[],turn:Side,rights:CastlingRights,ep:number|null){return board.map(p=>p?`${p.side}${p.kind}`:'--').join('')+`|${turn}|${rights.wk?'K':''}${rights.wq?'Q':''}${rights.bk?'k':''}${rights.bq?'q':''}|${ep??'-'}`}
function material(board:(Piece|null)[]){const v:Record<Kind,number>={P:1,N:3,B:3,R:5,Q:9,K:0};return board.reduce((s,p)=>s+(p?(p.side==='w'?1:-1)*v[p.kind]:0),0)}
function insufficientMaterial(board:(Piece|null)[]):boolean{
  const pieces=board.map((piece,square)=>({piece,square})).filter(item=>item.piece&&item.piece.kind!=='K') as {piece:Piece;square:number}[]
  if(pieces.some(({piece})=>['P','R','Q'].includes(piece.kind)))return false
  if(pieces.length<=1)return true
  if(pieces.every(({piece})=>piece.kind==='B')){
    const colours=pieces.map(({square})=>(Math.floor(square/8)+square%8)%2)
    return colours.every(colour=>colour===colours[0])
  }
  return false
}
function searchPosition(board:(Piece|null)[],side:Side,rights:CastlingRights,ep:number|null,depth:number,alpha:number,beta:number):number{
  if(insufficientMaterial(board))return 0
  const moves=legalMoves(board,side,rights,ep)
  if(!moves.length)return inCheck(board,side)?(side==='w'?-10000-depth:10000+depth):0
  if(depth===0)return material(board)
  const ordered=moves.sort((a,b)=>((board[b.to]?10:0)+(b.enPassantCapture!==undefined?10:0))-((board[a.to]?10:0)+(a.enPassantCapture!==undefined?10:0)))
  if(side==='w'){
    let best=-Infinity
    for(const move of ordered){const nextRights=updatedCastlingRights(rights,board,move,side),nextEp=move.pawnDouble?(move.from+move.to)/2:null;best=Math.max(best,searchPosition(move.board,'b',nextRights,nextEp,depth-1,alpha,beta));alpha=Math.max(alpha,best);if(beta<=alpha)break}
    return best
  }
  let best=Infinity
  for(const move of ordered){const nextRights=updatedCastlingRights(rights,board,move,side),nextEp=move.pawnDouble?(move.from+move.to)/2:null;best=Math.min(best,searchPosition(move.board,'w',nextRights,nextEp,depth-1,alpha,beta));beta=Math.min(beta,best);if(beta<=alpha)break}
  return best
}
export default function ChessMaster({onBack}:{onBack:()=>void}){
  const cpuTimer=useRef<number|null>(null)
  const [board,setBoard]=useState<(Piece|null)[]>(initialBoard)
  const [rights,setRights]=useState<CastlingRights>(initialRights)
  const [enPassantTarget,setEnPassantTarget]=useState<number|null>(null)
  const [halfmoveClock,setHalfmoveClock]=useState(0)
  const positionHistoryRef=useRef<string[]>([positionKey(initialBoard(),'w',initialRights(),null)])
  const [turn,setTurn]=useState<Side>('w')
  const [selected,setSelected]=useState<number|null>(null)
  const [lastMove,setLastMove]=useState<[number,number]|null>(null)
  const [mode,setMode]=useState<'cpu'|'local'>('cpu')
  const [difficulty,setDifficulty]=useState<'easy'|'standard'|'challenging'>('standard')
  const [history,setHistory]=useState<string[]>([])
  const [finished,setFinished]=useState(false)
  const [promotion,setPromotion]=useState<Move|null>(null)
  const [notice,setNotice]=useState('Your move. Choose a white piece.')
  const moves=useMemo(()=>selected===null?[]:legalMoves(board,turn,rights,enPassantTarget).filter(m=>m.from===selected),[board,turn,selected,rights,enPassantTarget])
  const allMoves=useMemo(()=>legalMoves(board,turn,rights,enPassantTarget),[board,turn,rights,enPassantTarget])
  const check=inCheck(board,turn)
  const status=finished?(allMoves.length===0?(check?'Checkmate':'Stalemate'):'Game complete'):allMoves.length===0?(check?'Checkmate':'Stalemate'):check?'King in check':turn==='w'?'White to move':'Black to move'
  function canContinue(next:(Piece|null)[],nextTurn:Side,nextRights:CastlingRights,nextEp:number|null,nextHalfmove:number){const key=positionKey(next,nextTurn,nextRights,nextEp),repetitions=positionHistoryRef.current.filter(item=>item===key).length;return legalMoves(next,nextTurn,nextRights,nextEp).length>0&&nextHalfmove<100&&repetitions<3&&!insufficientMaterial(next)}
  function finishOrContinue(next:(Piece|null)[],nextTurn:Side,notation:string,from:number,to:number,nextRights:CastlingRights,nextEp:number|null,resetHalfmove:boolean){
    const nextHalfmove=resetHalfmove?0:halfmoveClock+1;const nextKey=positionKey(next,nextTurn,nextRights,nextEp),nextPositions=[...positionHistoryRef.current,nextKey],repeated=nextPositions.filter(key=>key===nextKey).length>=3;positionHistoryRef.current=nextPositions;const remaining=legalMoves(next,nextTurn,nextRights,nextEp);setHalfmoveClock(nextHalfmove);setBoard(next);setRights(nextRights);setEnPassantTarget(nextEp);setTurn(nextTurn);setSelected(null);setLastMove([from,to]);setHistory(old=>[...old,notation].slice(-40))
    if(remaining.length===0){setFinished(true);setNotice(inCheck(next,nextTurn)?'Checkmate. The king has no legal escape.':'Stalemate. The position is a draw.')}
    else if(nextHalfmove>=100){setFinished(true);setNotice('Draw by the 50-move rule: 100 half-moves without a pawn move or capture.')}else if(repeated){setFinished(true);setNotice('Draw by threefold repetition: the same position has occurred three times.')}else if(insufficientMaterial(next)){setFinished(true);setNotice('Draw by insufficient material: neither side has enough material to checkmate.')}else setNotice(inCheck(next,nextTurn)?(nextTurn==='w'?'White is in check.':'Black is in check.'):(nextTurn==='w'?'White to move.':'Black to move.'))
  }
  function playMove(move:Move){
    const piece=board[move.from];if(!piece)return
    if(piece.kind==='P'&&(move.to<8||move.to>=56)){setPromotion(move);return}
    const target=board[move.to],files='abcdefgh',from=files[move.from%8]+(8-Math.floor(move.from/8)),to=files[move.to%8]+(8-Math.floor(move.to/8))
    const notation=move.rookMove?'O-O'+(move.to%8===2?'-O':''):(piece.kind==='P'?'':piece.kind)+from+((target||move.enPassantCapture!==undefined)?'x':'-')+to
    const nextRights=updatedCastlingRights(rights,board,move,piece.side);const nextEp=move.pawnDouble?(move.from+move.to)/2:null
    finishOrContinue(move.board,turn==='w'?'b':'w',notation,move.from,move.to,nextRights,nextEp,piece.kind==='P'||!!target||move.enPassantCapture!==undefined)
  }
  function choosePromotion(kind:Kind){
    if(!promotion)return
    const piece=board[promotion.from];if(!piece)return
    const next=[...promotion.board];next[promotion.to]={side:piece.side,kind}
    const files='abcdefgh',from=files[promotion.from%8]+(8-Math.floor(promotion.from/8)),to=files[promotion.to%8]+(8-Math.floor(promotion.to/8)),capture=board[promotion.to]?'x':'-'
    finishOrContinue(next,turn==='w'?'b':'w',from+capture+to+'='+kind,promotion.from,promotion.to,{...rights},null,true);setPromotion(null);if(mode==='cpu'&&turn==='w'&&canContinue(next,'b',rights,null,0)){if(cpuTimer.current!==null)window.clearTimeout(cpuTimer.current);cpuTimer.current=window.setTimeout(()=>cpuMove(next,'b',rights,null,0),380)}
  }
  function cpuMove(nextBoard:(Piece|null)[],side:Side,currentRights:CastlingRights,currentEp:number|null,currentHalfmove:number){
    const options=legalMoves(nextBoard,side,currentRights,currentEp)
    if(!options.length)return
    const depth=difficulty==='easy'?1:difficulty==='standard'?2:3
    const ranked=options.map(move=>{const nextRights=updatedCastlingRights(currentRights,nextBoard,move,side),nextEp=move.pawnDouble?(move.from+move.to)/2:null;return {move,score:searchPosition(move.board,side==='w'?'b':'w',nextRights,nextEp,depth-1,-Infinity,Infinity)}})
      .sort((a,b)=>side==='w'?b.score-a.score:a.score-b.score)
    const bestScore=ranked[0].score
    const nearBest=ranked.filter(item=>Math.abs(item.score-bestScore)<=(difficulty==='easy'?2:0))
    const choice=nearBest[Math.floor(Math.random()*nearBest.length)]??ranked[0]
    playMoveForBoard(choice.move,nextBoard,side,currentRights,currentHalfmove)
  }
  function playMoveForBoard(move:Move,current:(Piece|null)[],side:Side,currentRights:CastlingRights,currentHalfmove:number){
    const p=current[move.from];if(!p)return
    const files='abcdefgh',notation=move.rookMove?'O-O'+(move.to%8===2?'-O':''):(p.kind==='P'?'':p.kind)+files[move.from%8]+(8-Math.floor(move.from/8))+((current[move.to]||move.enPassantCapture!==undefined)?'x':'-')+files[move.to%8]+(8-Math.floor(move.to/8))
    const nextRights=updatedCastlingRights(currentRights,current,move,side);const nextEp=move.pawnDouble?(move.from+move.to)/2:null
    const nextTurn:Side=side==='w'?'b':'w',remaining=legalMoves(move.board,nextTurn,nextRights,nextEp)
    const capturedSquare=move.enPassantCapture??move.to;const nextHalfmove=p?.kind==='P'||!!current[capturedSquare]?0:currentHalfmove+1;const nextKey=positionKey(move.board,nextTurn,nextRights,nextEp),nextPositions=[...positionHistoryRef.current,nextKey],repeated=nextPositions.filter(key=>key===nextKey).length>=3;positionHistoryRef.current=nextPositions;setHalfmoveClock(nextHalfmove);setBoard(move.board);setRights(nextRights);setEnPassantTarget(nextEp);setTurn(nextTurn);setSelected(null);setLastMove([move.from,move.to]);setHistory(old=>[...old,notation].slice(-40))
    if(!remaining.length){setFinished(true);setNotice(inCheck(move.board,nextTurn)?'Checkmate. The king has no legal escape.':'Stalemate. The position is a draw.')}
    else if(nextHalfmove>=100){setFinished(true);setNotice('Draw by the 50-move rule: 100 half-moves without a pawn move or capture.')}else if(repeated){setFinished(true);setNotice('Draw by threefold repetition: the same position has occurred three times.')}else if(insufficientMaterial(move.board)){setFinished(true);setNotice('Draw by insufficient material: neither side has enough material to checkmate.')}else setNotice(inCheck(move.board,nextTurn)?(nextTurn==='w'?'White is in check.':'Black is in check.'):(nextTurn==='w'?'White to move.':'Black to move.'))
  }
  useEffect(()=>()=>{if(cpuTimer.current!==null)window.clearTimeout(cpuTimer.current)},[])
  function chooseSquare(index:number){
    if(finished||promotion||(mode==='cpu'&&turn==='b'))return
    if(selected!==null){const move=moves.find(m=>m.to===index);if(move){const movingPiece=board[move.from];playMove(move);if(mode==='cpu'&&!(movingPiece?.kind==='P'&&(move.to<8||move.to>=56))){const resulting=move.board,nextRights=updatedCastlingRights(rights,board,move,'w'),nextEp=move.pawnDouble?(move.from+move.to)/2:null,nextHalfmove=(movingPiece?.kind==='P'||!!board[move.to]||move.enPassantCapture!==undefined)?0:halfmoveClock+1;if(canContinue(resulting,'b',nextRights,nextEp,nextHalfmove)){if(cpuTimer.current!==null)window.clearTimeout(cpuTimer.current);cpuTimer.current=window.setTimeout(()=>cpuMove(resulting,'b',nextRights,nextEp,nextHalfmove),380)}}return}}
    if(board[index]?.side===turn)setSelected(index);else setSelected(null)
  }
  function reset(){if(cpuTimer.current!==null)window.clearTimeout(cpuTimer.current);cpuTimer.current=null;setPromotion(null);setBoard(initialBoard());setRights(initialRights());setEnPassantTarget(null);setHalfmoveClock(0);positionHistoryRef.current=[positionKey(initialBoard(),'w',initialRights(),null)];setTurn('w');setSelected(null);setLastMove(null);setHistory([]);setFinished(false);setNotice('New match. White moves first.')}
  const capturedWhite=initialBoard().filter(p=>p?.side==='w').length-board.filter(p=>p?.side==='w').length
  const capturedBlack=initialBoard().filter(p=>p?.side==='b').length-board.filter(p=>p?.side==='b').length
  return <section className="chess-master">
    <header className="chess-top"><button onClick={onBack}><ArrowLeft size={16}/> Game Library</button><div><span>ADEVERSE · STRATEGY CLASSICS</span><h1>Chess Master</h1><p>Think ahead. Protect your king. Own the board.</p></div><button onClick={reset}><RotateCcw size={16}/> New game</button></header>
    <div className="chess-controls"><label>Game mode<select value={mode} onChange={e=>{setMode(e.target.value as 'cpu'|'local');reset()}}><option value="cpu">Play vs computer</option><option value="local">Two players · local</option></select></label>{mode==='cpu'&&<label>Computer level<select value={difficulty} onChange={e=>setDifficulty(e.target.value as typeof difficulty)}><option value="easy">Easy</option><option value="standard">Standard</option><option value="challenging">Challenging</option></select></label>}<span className={check?'chess-check':''}>{status}</span></div>
    <div className="chess-layout"><div className="chess-board-wrap"><div className="chess-player"><span>♚</span><div><b>Black</b><small>{mode==='cpu'?'ADEVERSE CPU':'Player 2'} · {capturedWhite} captured</small></div></div><div className="chess-board" role="grid" aria-label="Chess board">{board.map((piece,index)=>{const row=Math.floor(index/8),col=index%8,legal=moves.some(m=>m.to===index),last=lastMove?.includes(index);return <button key={index} role="gridcell" aria-label={String.fromCharCode(97+col)+(8-row)+(piece?' '+piece.side+' '+piece.kind:' empty')} className={['chess-square',(row+col)%2===0?'light':'dark',selected===index?'selected':'',legal?'legal':'',last?'last':'',check&&piece?.kind==='K'&&piece.side===turn?'in-check':''].filter(Boolean).join(' ')} onClick={()=>chooseSquare(index)}>{piece&&<span className={piece.side==='w'?'white-piece':'black-piece'}>{glyph[piece.side][piece.kind]}</span>}{legal&&!piece&&<i/>}{legal&&piece&&<em/>}</button>})}</div><div className="chess-player bottom"><span>♔</span><div><b>White</b><small>You · {capturedBlack} captured</small></div></div></div>
      <aside className="chess-side"><article className="chess-status"><Crown size={19}/><b>{status}</b><p>{notice}</p>{mode==='cpu'&&turn==='b'&&!finished&&<small><Bot size={13}/> ADEVERSE is considering its move…</small>}</article><article><h3><Lightbulb size={16}/> How to play</h3><p>Select a piece, then choose a highlighted legal destination. The game prevents moves that leave your own king in check. When a pawn reaches the far edge, choose a queen, rook, bishop or knight.</p><small>Rules include legal movement, check, checkmate, stalemate, castling, en passant, threefold repetition, insufficient material and the 50-move draw rule.</small></article><article className="chess-history"><h3>Move history</h3>{history.length?history.map((move,i)=><span key={i}>{i+1}. {move}</span>):<p>Moves will appear here.</p>}</article><button className="chess-reset" onClick={reset}><RotateCcw size={15}/> Restart match</button></aside></div>
    {promotion&&<div className="chess-promotion-overlay"><div className="chess-promotion-card"><h2>Promote your pawn</h2><p>Choose the piece your pawn becomes.</p><div>{(['Q','R','B','N'] as Kind[]).map(kind=><button key={kind} onClick={()=>choosePromotion(kind)} aria-label={"Promote to "+kind}>{glyph[turn][kind]}<small>{({Q:'Queen',R:'Rook',B:'Bishop',N:'Knight'} as Record<string,string>)[kind]}</small></button>)}</div></div></div>}<footer className="chess-footer"><span><Users size={14}/> {mode==='cpu'?'Solo vs computer':'Local two-player'}</span><span>Local match · Results stay on this device</span></footer>
  </section>
}
