import { useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, Volume2, VolumeX, MessageCircle, BookOpen, Pause, Play, RotateCcw } from 'lucide-react'

type Player = { name: string; colour: string; start: number; key: string; avatar: string }
const players: Player[] = [
  { name: 'Azure', colour: '#438cf5', start: 27, key: 'azure', avatar: '🧑🏽‍🚀' },
  { name: 'You', colour: '#e94b55', start: 40, key: 'ruby', avatar: '🙂' },
  { name: 'Gold', colour: '#e5b33f', start: 14, key: 'gold', avatar: '🦊' },
  { name: 'Emerald', colour: '#28b985', start: 1, key: 'emerald', avatar: '🧑🏽‍🎤' },
]
const track: [number, number][] = ([
  [6,1],[6,2],[6,3],[6,4],[6,5],[5,6],[4,6],[3,6],[2,6],[1,6],[0,6],[0,7],[0,8],
  [1,8],[2,8],[3,8],[4,8],[5,8],[6,9],[6,10],[6,11],[6,12],[6,13],[6,14],[7,14],
  [8,14],[8,13],[8,12],[8,11],[8,10],[8,9],[9,8],[10,8],[11,8],[12,8],[13,8],
  [14,8],[14,7],[14,6],[13,6],[12,6],[11,6],[10,6],[9,6],[8,5],[8,4],[8,3],
  [8,2],[8,1],[8,0],[7,0],[6,0],
] as [number, number][]).reverse()
const safeSquares = [4,12,17,25,30,38,43,51]
// Home-lane order follows each player's final approach square on the track.
const homeLanes: [number, number][][] = [
  [[7,13],[7,12],[7,11],[7,10],[7,9],[7,8]],
  [[1,7],[2,7],[3,7],[4,7],[5,7],[6,7]],
  [[13,7],[12,7],[11,7],[10,7],[9,7],[8,7]],
  [[7,1],[7,2],[7,3],[7,4],[7,5],[7,6]],
]
const bases: [number, number][][] = [
  [[1.65,10.65],[3.35,10.65],[1.65,12.35],[3.35,12.35]],
  [[1.65,1.65],[3.35,1.65],[1.65,3.35],[3.35,3.35]],
  [[10.65,10.65],[12.35,10.65],[10.65,12.35],[12.35,12.35]],
  [[10.65,1.65],[12.35,1.65],[10.65,3.35],[12.35,3.35]],
]
function tokenPosition(player:number, progress:number, token:number) {
  let point: [number,number]
  if (progress < 0) point = bases[player][token]
  else if (progress >= 57) point = [7.5,7.5]
  else if (progress >= 51) point = homeLanes[player][progress-51]
  else point = track[(players[player].start+progress)%52]
  const [x,y] = point
  const offsets: [number,number][] = [[-5,-5],[5,-5],[-5,5],[5,5]]
  return { cx: x*40+20+offsets[token][0], cy: y*40+20+offsets[token][1] }
}
function legalMoves(row:number[], roll:number) { return row.map((p,i)=>({p,i})).filter(({p})=>p===-1?roll===6:p<57&&p+roll<=57).map(v=>v.i) }

export default function LudoKingdom({ onBack, onSpeak }: { onBack:()=>void; onSpeak?:(line:string)=>void }) {
  const [mode,setMode] = useState<'cpu'|'local'>('cpu')
  const cpuTimer = useRef<number | null>(null)
  const cpuMoveTimer = useRef<number | null>(null)
  const diceAnimationTimer = useRef<number | null>(null)
  const [tokens,setTokens] = useState<number[][]>([[-1,-1,-1,-1],[-1,-1,-1,-1],[-1,-1,-1,-1],[-1,-1,-1,-1]])
  const [turn,setTurn] = useState(1)
  const [die,setDie] = useState<number|null>(null)
  const [remainingDice,setRemainingDice] = useState<number[]>([])
  const [selectedDieIndex,setSelectedDieIndex] = useState<number|null>(null)
  const [diceMode,setDiceMode] = useState<'single'|'double'>('single')
  const [diceValues,setDiceValues] = useState<number[]>([])
  const [bonusTurnEarned,setBonusTurnEarned] = useState(false)
  const [diceRolling,setDiceRolling] = useState(false)
  const [winner,setWinner] = useState<number|null>(null)
  const [message,setMessage] = useState('Tap the die to roll. A six brings a token out of base.')
  const [paused,setPaused] = useState(false)
  const [rules,setRules] = useState(()=>{try{return localStorage.getItem('adeverse-ludo-tutorial-seen')!=='1'}catch{return true}})
  const [chat,setChat] = useState(false)
  const [sound,setSound] = useState(true)
  const [reaction,setReaction] = useState('')
  const possible = useMemo(()=>die===null?[]:legalMoves(tokens[turn],die),[die,tokens,turn])
  const homeCounts = tokens.map(row=>row.filter(v=>v===57).length)

  function closeRules() { setRules(false); try{localStorage.setItem('adeverse-ludo-tutorial-seen','1')}catch{} }
  function fx(frequency=520) {
    if(!sound) return
    try { const Ctx = window.AudioContext || (window as any).webkitAudioContext; const ctx = new Ctx(); const osc=ctx.createOscillator(); const gain=ctx.createGain(); osc.frequency.value=frequency; gain.gain.value=.035; osc.connect(gain);gain.connect(ctx.destination);osc.start();gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.09);osc.stop(ctx.currentTime+.1);osc.onended=()=>ctx.close() } catch {}
  }
  function animateDice(duration:number) { if(diceAnimationTimer.current!==null)window.clearTimeout(diceAnimationTimer.current);setDiceRolling(true);diceAnimationTimer.current=window.setTimeout(()=>{setDiceRolling(false);diceAnimationTimer.current=null},duration) }
  function reset() { if(cpuTimer.current!==null)window.clearTimeout(cpuTimer.current);if(cpuMoveTimer.current!==null)window.clearTimeout(cpuMoveTimer.current);if(diceAnimationTimer.current!==null)window.clearTimeout(diceAnimationTimer.current);setDiceRolling(false);setTokens([[-1,-1,-1,-1],[-1,-1,-1,-1],[-1,-1,-1,-1],[-1,-1,-1,-1]]);setTurn(1);setDie(null);setRemainingDice([]);setSelectedDieIndex(null);setDiceValues([]);setBonusTurnEarned(false);setWinner(null);setMessage('New match. Tap the die to roll.');setPaused(false);onSpeak?.('A new Ludo Kingdom match begins!') }
  function roll() {
    if(paused||winner!==null||die!==null||(mode==='cpu'&&turn!==1)) return
    const values=Array.from({length:diceMode==='double'?2:1},()=>Math.floor(Math.random()*6)+1)
    setDiceValues(values);setRemainingDice(values);setSelectedDieIndex(null);setDie(null);setBonusTurnEarned(values.some(value=>value===6));animateDice(720)
    fx(340+values.reduce((sum,n)=>sum+n,0)*20)
    setMessage('You rolled '+values.join(' + ')+' = '+values.reduce((sum,n)=>sum+n,0)+'. Tap a die to select it, then tap one of your glowing tokens to move.')
  }
  function moveToken(player:number,index:number,value:number,usedIndexOverride:number|null=selectedDieIndex) {
    const next=tokens.map(row=>[...row])
    const current=next[player][index]
    const destination=current===-1?0:current+value
    next[player][index]=destination
    let captured=false
    if(destination<51) {
      const absolute=(players[player].start+destination)%52
      if(!safeSquares.includes(absolute)) next.forEach((row,other)=>{ if(other!==player) row.forEach((progress,tokenIndex)=>{ if(progress>=0&&progress<51&&(players[other].start+progress)%52===absolute){next[other][tokenIndex]=-1;captured=true} }) })
    }
    setTokens(next);fx(captured?180:720)
    const rolledSix=usedIndexOverride===-2?remainingDice.some(v=>v===6):value===6
    if(rolledSix||captured)setBonusTurnEarned(true)
    if(next[player].every(v=>v===57)){setWinner(player);setDie(null);setRemainingDice([]);setDiceValues([]);setSelectedDieIndex(null);setMessage(players[player].name+' wins the kingdom! All four tokens reached home.');onSpeak?.(players[player].name+' wins Ludo Kingdom!');return}
    const usedIndex=usedIndexOverride
    const remaining=usedIndex===null?[]:usedIndex===-2?[]:remainingDice.filter((_,i)=>i!==usedIndex)
    if(usedIndex!==null&&remaining.length){setRemainingDice(remaining);setDiceValues(remaining);setDie(null);setSelectedDieIndex(null);setMessage('Move completed. Choose your remaining die ('+remaining.join(' or ')+') for another legal move.');return}
    setDie(null);setRemainingDice([]);setDiceValues([]);setSelectedDieIndex(null)
    const bonus=rolledSix||captured||bonusTurnEarned
    setBonusTurnEarned(false)
    const nextTurn=bonus?player:(player+1)%4
    setTurn(nextTurn)
    setMessage(captured?'Capture! A rival token returns to base. '+(bonus?'Bonus turn!':'Next player: '+players[nextTurn].name):bonus?'Six! You earned another turn.':'Next turn: '+players[nextTurn].name)
  }
  function selectDie(index:number) { if(paused||winner!==null||mode==='cpu'||!remainingDice.length)return;const value=remainingDice[index];if(value===undefined)return;setSelectedDieIndex(index);setDie(value);setMessage('Selected '+value+'. Tap one of the highlighted tokens.') }
  function useDiceTotal() { if(paused||winner!==null||mode==='cpu'||remainingDice.length<2)return;const total=remainingDice.reduce((a,b)=>a+b,0);if(!legalMoves(tokens[turn],total).length){setMessage('The combined total has no legal move. Choose one die at a time instead.');return}setSelectedDieIndex(-2);setDie(total);setMessage('Combined move selected: '+remainingDice.join(' + ')+' = '+total+'. Tap a highlighted token to move.') }
  function chooseToken(index:number) { if(die===null||!possible.includes(index)||paused||(mode==='cpu'&&turn!==1))return;moveToken(turn,index,die) }
  function passTurn() { if(winner!==null)return;if(die!==null&&possible.length)return;if(remainingDice.some(value=>legalMoves(tokens[turn],value).length>0)){setMessage('You still have a legal move. Select a die before passing.');return}if(remainingDice.length){const bonus=bonusTurnEarned;setDie(null);setRemainingDice([]);setDiceValues([]);setSelectedDieIndex(null);setBonusTurnEarned(false);if(!bonus)setTurn(v=>(v+1)%4);setMessage(bonus?'Bonus turn earned earlier! Roll again.':'No legal move remains. Turn passed.')} }

  useEffect(()=>()=>{if(cpuTimer.current!==null)window.clearTimeout(cpuTimer.current);if(cpuMoveTimer.current!==null)window.clearTimeout(cpuMoveTimer.current);if(diceAnimationTimer.current!==null)window.clearTimeout(diceAnimationTimer.current)},[])

  useEffect(()=>{
    if(mode!=='cpu'||turn===1||die!==null||winner!==null||paused)return
    const timer=window.setTimeout(()=>{
      if(remainingDice.length===0){
        const values=Array.from({length:diceMode==='double'?2:1},()=>Math.floor(Math.random()*6)+1)
        setDiceValues(values);setRemainingDice(values);setBonusTurnEarned(values.some(value=>value===6));animateDice(650)
        setMessage(players[turn].name+' rolled '+values.join(' + ')+' = '+values.reduce((a,b)=>a+b,0)+'. Playing each die separately.')
        return
      }
      const dieIndex=0
      const value=remainingDice[dieIndex]
      const options=legalMoves(tokens[turn],value)
      if(!options.length){
        const rest=remainingDice.slice(1)
        if(rest.length){setRemainingDice(rest);setDiceValues(rest);setMessage(players[turn].name+' cannot use '+value+'. Trying the remaining die.');return}
        setRemainingDice([]);setDiceValues([]);setSelectedDieIndex(null);setDie(null);const bonus=bonusTurnEarned;setBonusTurnEarned(false);if(!bonus)setTurn(v=>(v+1)%4);setMessage(bonus?players[turn].name+' earned a bonus turn earlier. Rolling again.':players[turn].name+' has no legal moves. Your turn is coming.');return
      }
      const selected=[...options].sort((a,b)=>{
        const score=(i:number)=>{
          const progress=tokens[turn][i],destination=progress===-1?0:progress+value
          if(destination===57)return 150
          let result=progress===-1?24:destination
          if(destination<51){
            const absolute=(players[turn].start+destination)%52
            if(safeSquares.includes(absolute))result+=9
            else if(tokens.some((row,opponent)=>opponent!==turn&&row.some(rival=>rival>=0&&rival<51&&(players[opponent].start+rival)%52===absolute)))result+=45
          }
          return result
        }
        return score(b)-score(a)
      })[0]
      setSelectedDieIndex(dieIndex);setDie(value)
      cpuMoveTimer.current=window.setTimeout(()=>moveToken(turn,selected,value,dieIndex),450)
    },remainingDice.length?500:750)
    cpuTimer.current=timer
    return ()=>window.clearTimeout(timer)
  },[mode,turn,die,winner,paused,tokens,diceMode,remainingDice])

  return <section className="ent-dedicated-game ludo-experience">
    <header className="game-topbar"><button className="game-icon-button" onClick={onBack} aria-label="Back to game library"><ArrowLeft/></button><div className="game-top-title"><span>BOARD CLASSIC · ADEVERSE ARENA</span><strong>Ludo Kingdom</strong><small>{mode==='cpu'?'You vs 3 CPU rivals':'Local pass-and-play'} · Classic Ludo</small></div><div className="ludo-dice-mode" role="group" aria-label="Dice mode"><button className={diceMode==='double'?'active':''} onClick={()=>{setDiceMode('double');setDie(null);setRemainingDice([]);setSelectedDieIndex(null);setDiceValues([]);setBonusTurnEarned(false)}}>DOUBLE DICE</button><button className={diceMode==='single'?'active':''} onClick={()=>{setDiceMode('single');setDie(null);setRemainingDice([]);setSelectedDieIndex(null);setDiceValues([]);setBonusTurnEarned(false)}}>SINGLE DICE</button></div><div className="game-top-actions"><button className="game-icon-button" onClick={()=>setRules(true)} aria-label="Rules"><BookOpen/></button><button className="game-icon-button" onClick={()=>setChat(v=>!v)} aria-label="Quick reactions"><MessageCircle/></button><button className="game-icon-button" onClick={()=>setSound(v=>!v)} aria-label="Toggle sound">{sound?<Volume2/>:<VolumeX/>}</button><button className="game-icon-button" onClick={()=>{if(cpuMoveTimer.current!==null){window.clearTimeout(cpuMoveTimer.current);cpuMoveTimer.current=null;setDie(null);setSelectedDieIndex(null)}setPaused(v=>!v)}} aria-label="Pause">{paused?<Play/>:<Pause/>}</button></div></header>
    <div className="game-score-strip"><span className="game-live-dot"/> <b>{winner!==null?'MATCH COMPLETE':paused?'PAUSED':'LIVE MATCH'}</b><span>ROUND {Math.max(1,Math.floor(tokens.flat().filter(v=>v>=0).length/2)+1)}</span><span className="game-turn-label" style={{'--turn-colour':players[turn].colour} as any}>{players[turn].name.toUpperCase()}'S TURN</span></div>
    <div className="ludo-stage">
      <div className="ludo-player-pod pod-green" style={{'--pod-colour':players[3].colour} as any}><span className="ludo-avatar">{players[3].avatar}</span><span><b>{players[3].name}</b><small>{4-homeCounts[3]} tokens out</small></span><i>{homeCounts[3]}/4</i></div>
      <div className="ludo-player-pod pod-yellow" style={{'--pod-colour':players[2].colour} as any}><span className="ludo-avatar">{players[2].avatar}</span><span><b>{players[2].name}</b><small>{4-homeCounts[2]} tokens out</small></span><i>{homeCounts[2]}/4</i></div>
      <div className="ludo-board-wrap">
        <svg className="ludo-board" viewBox="0 0 600 600" role="img" aria-label="Interactive four-colour Ludo board">
          <rect width="600" height="600" rx="20" fill="#f4f0e7"/>
          
          {[[0,0],[360,0],[0,360],[360,360]].map(([x,y],i)=>{const colour=players[[1,3,0,2][i]].colour;const l=i===0?[[0,0,240,40],[0,0,40,240]]:i===1?[[0,0,240,40],[200,0,40,240]]:i===2?[[0,200,240,40],[0,0,40,240]]:[[0,200,240,40],[200,0,40,240]];return <g key={i}><rect x={x} y={y} width="240" height="240" fill="#fff" stroke="#111" strokeWidth="1"/>{l.map(([dx,dy,w,h],j)=><rect key={j} x={x+dx} y={y+dy} width={w} height={h} fill={colour} stroke="#111" strokeWidth="1"/>)}<rect x={x+40} y={y+40} width="160" height="160" fill="#fff" stroke="#111" strokeWidth="2"/>{[[80,80],[160,80],[80,160],[160,160]].map(([dx,dy],j)=><g key={j}><circle cx={x+dx} cy={y+dy+4} r="23" fill="#34291f" opacity=".22"/><circle cx={x+dx} cy={y+dy} r="22" fill={colour} stroke="#111" strokeWidth="2"/></g>)}</g>})}
          {track.map(([x,y],i)=><g key={i}><rect x={x*40} y={y*40} width="40" height="40" fill={safeSquares.includes(i)?'#e7e1d4':'#fff'} stroke="#d7d1c4" strokeWidth="2"/>{safeSquares.includes(i)&&<text x={x*40+20} y={y*40+27} textAnchor="middle" fontSize="19" fill="#8b826e">✦</text>}</g>)}
          {/* Each player's coloured launch square is where a token enters after rolling six. */}
          {players.map((player)=>{const [sx,sy]=track[player.start];return <g key={'start-'+player.key}><rect x={sx*40+2} y={sy*40+2} width="36" height="36" rx="3" fill={player.colour} stroke="#111" strokeWidth="2"/><circle cx={sx*40+20} cy={sy*40+20} r="7" fill="#fff" stroke="#111" strokeWidth="1.5"/></g>})}
          {homeLanes.map((lane,i)=>lane.map(([x,y],j)=><rect key={i+'-'+j} x={x*40} y={y*40} width="40" height="40" fill={players[i].colour} opacity=".78" stroke="#fff" strokeWidth="2"/>))}
          {/* Home-entry arrows: centred in the four white entry squares. */}
          <g fill="none" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round">
            <path d="M300 7 V29 M290 20 L300 30 L310 20" stroke="#25a875"/>
            <path d="M7 300 H29 M20 290 L30 300 L20 310" stroke="#e94b55"/>
            <path d="M593 300 H571 M580 290 L570 300 L580 310" stroke="#e5b33f"/>
            <path d="M300 593 V571 M290 580 L300 570 L310 580" stroke="#438cf5"/>
          </g>
          {/* Clockwise track guides: top → right → bottom → left. */}
          <g fill="none" stroke="#111" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
            <path d="M250 20 H270 M263 13 L270 20 L263 27"/>
            <path d="M580 250 V270 M573 263 L580 270 L587 263"/>
            <path d="M350 580 H330 M337 573 L330 580 L337 587"/>
            <path d="M20 350 V330 M13 337 L20 330 L27 337"/>
          </g>
          {/* Four diagonal markers immediately outside the central square. */}
          <g fill="none" stroke="#111" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M226 226 L214 214 M214 222 L214 214 L222 214"/>
            <path d="M374 254 L386 266 M378 266 L386 266 L386 258"/>
            <path d="M234 366 L222 378 M222 370 L222 378 L230 378"/>
            <path d="M374 374 L362 386 M362 378 L362 386 L370 386"/>
          </g>
          <path d="M300 240 L360 300 L300 360 L240 300 Z" fill="#fff" stroke="#d7d1c4" strokeWidth="2"/>
          <path d="M300 240 L360 300 L300 300 Z" fill={players[3].colour}/><path d="M240 300 L300 360 L300 300 Z" fill={players[1].colour}/><path d="M360 300 L300 240 L300 300 Z" fill={players[2].colour}/><path d="M300 360 L240 300 L300 300 Z" fill={players[0].colour}/>
          {tokens.map((row,player)=>row.map((progress,index)=>{const {cx,cy}=tokenPosition(player,progress,index);const active=player===turn&&die!==null&&possible.includes(index)&&(mode!=='cpu'||turn===1);return <g key={player+'-'+index} className={active?'ludo-token-ready':'ludo-token'} onClick={()=>chooseToken(index)} onKeyDown={event=>{if(active&&(event.key==='Enter'||event.key===' ')){event.preventDefault();chooseToken(index)}}} role="button" tabIndex={active?0:-1} aria-disabled={!active} aria-label={active?'Move '+players[player].name+' token '+(index+1)+' by '+die+' spaces':players[player].name+' token '+(index+1)}><circle className="ludo-token-hitarea" cx={cx} cy={cy} r="25"/><circle className="ludo-token-shadow" cx={cx} cy={cy+4} r="16"/><circle cx={cx} cy={cy} r="16" fill={players[player].colour} stroke="#fff" strokeWidth="4"/><circle cx={cx-4} cy={cy-4} r="4" fill="#fff" opacity=".72"/>{active&&<><circle cx={cx} cy={cy} r="22" fill="none" stroke={players[player].colour} strokeWidth="3"/><circle cx={cx} cy={cy} r="26" fill="none" stroke="#fff2b6" strokeWidth="2" strokeDasharray="3 4"/></>}</g>}))}
        </svg>
        <div className={'ludo-centre-dice '+(diceRolling?'rolling':'')} aria-label="Tap a die to roll" aria-live="polite">{(diceValues.length?diceValues:Array.from({length:diceMode==='double'?2:1},()=>0)).map((v,i)=><button type="button" key={i} className={'ludo-die-face '+(selectedDieIndex===i?'selected':'')+' '+(!remainingDice.length?'ready-to-roll':'')} onClick={()=>remainingDice.length?selectDie(i):roll()} disabled={paused||winner!==null||diceRolling||(mode==='cpu'&&turn!==1)} aria-label={remainingDice.length?'Select die showing '+v:'Tap to roll '+(diceMode==='double'?'both dice':'the die')}>{v||'⚄'}</button>)}</div>
      </div>
      <div className="ludo-player-pod pod-blue" style={{'--pod-colour':players[0].colour} as any}><span className="ludo-avatar">{players[0].avatar}</span><span><b>{players[0].name}</b><small>{4-homeCounts[0]} tokens out</small></span><i>{homeCounts[0]}/4</i></div>
      <div className="ludo-player-pod pod-red" style={{'--pod-colour':players[1].colour} as any}><span className="ludo-avatar">{players[1].avatar}</span><span><b>{players[1].name}</b><small>{4-homeCounts[1]} tokens out</small></span><i>{homeCounts[1]}/4</i></div>
    </div>
    <div className="ludo-action-tray"><div className="ludo-turn-copy"><span>YOUR MOVE</span><strong>{mode==='cpu'&&turn!==1?'Opponent thinking…':winner!==null?'Champion crowned':players[turn].name+' to play'}</strong><small>{message}</small><small className="ludo-dice-instruction">{mode==='cpu'&&turn!==1?'The computer is playing.':die===null?'Tap the die on the board to roll.':'Tap one of the glowing tokens on the board to move.'}</small></div><div className="ludo-dice-actions">{remainingDice.length>0&&die===null&&!remainingDice.some(value=>legalMoves(tokens[turn],value).length>0)&&<button className="game-secondary-button" onClick={passTurn} disabled={paused||winner!==null}>PASS TURN</button>}{die!==null&&possible.length===0&&mode==='local'&&<button className="game-secondary-button" onClick={()=>{const rest=remainingDice.filter((_,i)=>i!==selectedDieIndex);setDie(null);setSelectedDieIndex(null);if(rest.length){setRemainingDice(rest);setDiceValues(rest)}else{setRemainingDice([]);setDiceValues([]);const bonus=bonusTurnEarned;setBonusTurnEarned(false);if(!bonus)setTurn(v=>(v+1)%4)}setMessage(bonusTurnEarned?'No legal move on the remaining die. Your earned bonus turn is preserved.':'No legal token move for that die.')}}>Skip unusable die</button>}{remainingDice.length>1&&mode==='local'&&<button className="game-secondary-button" onClick={useDiceTotal} disabled={die!==null||!legalMoves(tokens[turn],remainingDice.reduce((a,b)=>a+b,0)).length}>Use total ({remainingDice.reduce((a,b)=>a+b,0)})</button>}</div><button className="game-secondary-button" onClick={reset}><RotateCcw size={16}/> New game</button></div>
    <div className="ludo-mode-row"><button className={mode==='cpu'?'selected':''} onClick={()=>{setMode('cpu');reset()}}>🤖 Computer rivals</button><button className={mode==='local'?'selected':''} onClick={()=>{setMode('local');reset()}}>👥 Pass & play</button><span>CPU opponents are simulated locally. Online matchmaking is not connected yet.</span></div>
    {chat&&<div className="game-reaction-tray">{['👏','😂','😮','🔥','😎','💀'].map(e=><button key={e} onClick={()=>{setReaction(e);setChat(false);window.setTimeout(()=>setReaction(''),1600)}}>{e}</button>)}</div>}
    {reaction&&<div className="game-reaction-pop">{reaction}</div>}
    {paused&&<div className="game-overlay"><div><span>GAME PAUSED</span><h2>Take a breath.</h2><p>Your match is safely paused on this device.</p><button className="game-primary-button" onClick={()=>setPaused(false)}><Play size={16}/> Resume match</button></div></div>}
    {rules&&<div className="game-overlay"><div className="game-rules-card"><button className="game-overlay-close" onClick={closeRules}>×</button><span>CLASSIC LUDO</span><h2>How to play</h2><ul><li>Roll a six to move a token out of base.</li><li>Tap a highlighted token to move it along the track.</li><li>Capture rival tokens on unprotected squares to send them home.</li><li>A six or a capture earns another turn.</li><li>Reach the centre with all four tokens to win.</li></ul><button className="game-primary-button" onClick={closeRules}>Got it</button></div></div>}
  </section>
}
