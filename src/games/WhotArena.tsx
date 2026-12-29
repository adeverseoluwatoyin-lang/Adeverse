import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, Volume2, VolumeX, MessageCircle, Settings, BookOpen, Pause, Play, RotateCcw } from 'lucide-react'

type Shape='Circle'|'Triangle'|'Cross'|'Square'|'Star'
type Card={id:string;shape:Shape|'Whot';number:number}
type WhotState={hands:Card[][];market:Card[];pile:Card[]}
const shapes:Shape[]=['Circle','Triangle','Cross','Square','Star']
const symbols:Record<Shape|'Whot',string>={Circle:'●',Triangle:'▲',Cross:'✚',Square:'■',Star:'★',Whot:'20'}
const shapeColours:Record<Shape|string,string>={Circle:'#e75c62',Triangle:'#e6a93b',Cross:'#2d9c77',Square:'#438cf5',Star:'#9b69d4'}
const suitNumbers:Record<Shape,number[]>={Circle:[1,2,3,4,5,7,8,10,11,12,13,14],Triangle:[1,2,3,4,5,7,8,10,11,12,13,14],Cross:[1,2,3,5,7,10,11,13,14],Square:[1,2,3,5,7,10,11,13,14],Star:[1,2,3,4,5,7,8]}
const names=['You','Amina','Tunde','Zara']
function makeDeck():Card[]{const deck:Card[]=[];shapes.forEach(shape=>suitNumbers[shape].forEach(number=>deck.push({id:shape+'-'+number+'-'+deck.length,shape,number})));for(let i=0;i<5;i++)deck.push({id:'whot-'+i,shape:'Whot',number:20});return deck}
function shuffle<T>(items:T[]):T[]{const copy=[...items];for(let i=copy.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[copy[i],copy[j]]=[copy[j],copy[i]]}return copy}
function deal():WhotState{const deck=shuffle(makeDeck());const hands=[[],[],[],[]] as Card[][];for(let round=0;round<5;round++)for(let player=0;player<4;player++)hands[player].push(deck.pop()!);let first=deck.pop()!;while(first.shape==='Whot'){deck.unshift(first);first=deck.pop()!}return {hands,market:deck,pile:[first]}}
function isLegal(card:Card,top:Card,called:Shape|null,pending:number){if(pending>0)return card.number===pending;if(card.shape==='Whot')return true;if(called)return card.shape===called;return card.shape===top.shape||card.number===top.number}
function actionName(card:Card){return ({1:'HOLD ON',2:'PICK TWO',5:'PICK THREE',8:'SUSPENSION',14:'GENERAL MARKET',20:'WHOT'} as Record<number,string>)[card.number]||''}
function cardLabel(card:Card){return card.shape==='Whot'?'WHOT':card.shape.toUpperCase()+' '+card.number}
function bestShape(hand:Card[]):Shape{return [...shapes].sort((a,b)=>hand.filter(c=>c.shape===b).length-hand.filter(c=>c.shape===a).length)[0]}

export default function WhotArena({onBack,onSpeak}:{onBack:()=>void;onSpeak?:(line:string)=>void}){
  const [game,setGame]=useState<WhotState>(()=>deal())
  const [turn,setTurn]=useState(0)
  const [calledShape,setCalledShape]=useState<Shape|null>(null)
  const [pendingPick,setPendingPick]=useState<{amount:number;number:number}>({amount:0,number:0})
  const [winner,setWinner]=useState<number|null>(null)
  const [selected,setSelected]=useState<string|null>(null)
  const [shapePicker,setShapePicker]=useState(false)
  const [lastCardCalled,setLastCardCalled]=useState(false)
  const [message,setMessage]=useState('Match the shape or number. First to clear their hand wins.')
  const [paused,setPaused]=useState(false)
  const [rules,setRules]=useState(false)
  const [chat,setChat]=useState(false)
  const [sound,setSound]=useState(true)
  const [reaction,setReaction]=useState('')
  const top=game.pile[game.pile.length-1]
  const playable=useMemo(()=>game.hands[0].filter(card=>isLegal(card,top,calledShape,pendingPick.number)),[game,top,calledShape,pendingPick])
  const activeCards=game.hands[0]
  const selectedCard=activeCards.find(c=>c.id===selected)||null
  function fx(freq=600){if(!sound)return;try{const Ctx=window.AudioContext||(window as any).webkitAudioContext;const ctx=new Ctx();const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.value=freq;g.gain.value=.03;o.connect(g);g.connect(ctx.destination);o.start();g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.1);o.stop(ctx.currentTime+.11);o.onended=()=>ctx.close()}catch{}}
  function restart(){setGame(deal());setTurn(0);setCalledShape(null);setPendingPick({amount:0,number:0});setWinner(null);setSelected(null);setShapePicker(false);setLastCardCalled(false);setMessage('New deal. You lead the table.');setPaused(false);onSpeak?.('New Whot deal. Good luck!')}
  function replenish(market:Card[],pile:Card[]):{market:Card[];pile:Card[]}{if(market.length)return {market,pile};if(pile.length<=1)return {market,pile};const keep=pile[pile.length-1];return {market:shuffle(pile.slice(0,-1)),pile:[keep]}}
  function drawFor(player:number,count:number,advance=true){let market=[...game.market],pile=[...game.pile],hands=game.hands.map(h=>[...h]);for(let i=0;i<count;i++){const fresh=replenish(market,pile);market=fresh.market;pile=fresh.pile;if(!market.length)break;hands[player].push(market.pop()!)}setGame({hands,market,pile});setSelected(null);setLastCardCalled(false);if(advance)setTurn((player+1)%4);setMessage(names[player]+' picked '+count+' card'+(count===1?'':'s')+'.');fx(280)}
  function commitPlay(player:number,cardId:string,shape?:Shape){const card=game.hands[player].find(c=>c.id===cardId);if(!card)return;const hands=game.hands.map(h=>h.filter(c=>c.id!==cardId));const pile=[...game.pile,card];let market=[...game.market];let next=(player+1)%4;let called=calledShape;let pending={...pendingPick};let text=names[player]+' played '+cardLabel(card)+'.'
    if(card.shape==='Whot'){called=shape||bestShape(hands[player]);text+=' Shape called: '+called+'.';}
    if(card.number===1){next=player;text+=' Hold on — play again.'}
    if(card.number===2||card.number===5){pending={amount:(pending.number===card.number?pending.amount:0)+(card.number===2?2:3),number:card.number};text+=' '+(pending.amount)+' cards are now at stake.'}
    else if(pending.amount>0)pending={amount:0,number:0}
    if(card.number===8){next=(player+2)%4;text+=' Suspension — the next player is skipped.'}
    if(card.number===14){for(let p=0;p<4;p++)if(p!==player){const fresh=replenish(market,pile);market=fresh.market;pile=fresh.pile;if(market.length)hands[p].push(market.pop()!)}next=player;text+=' General Market — every rival draws one.'}
    setGame({hands,market,pile});setCalledShape(called);setPendingPick(pending);setSelected(null);setShapePicker(false);setLastCardCalled(false);fx(card.number===20?900:card.number===2||card.number===5?260:720)
    if(!hands[player].length){setWinner(player);setMessage(names[player]+' checks up and wins!');onSpeak?.(names[player]+' wins the Whot table!');return}
    if(player===0&&hands[player].length===1)text+=' Last card on the table!'
    setTurn(next);setMessage(text)
  }
  function chooseCard(card:Card){if(turn!==0||winner!==null||paused)return;if(!isLegal(card,top,calledShape,pendingPick.number)){setMessage('That card cannot follow the current call.');return}setSelected(card.id);if(card.shape==='Whot'){setShapePicker(true);return}if(activeCards.length===2&&!lastCardCalled){setMessage('You are down to two cards. Call LAST CARD before playing.');return}commitPlay(0,card.id)}
  function chooseShape(shape:Shape){setCalledShape(shape);setShapePicker(false);if(selected&&activeCards.length===2&&!lastCardCalled){setMessage('Shape called: '+shape+'. Tap LAST CARD to confirm your play.');return}if(selected)commitPlay(0,selected,shape)}
  function callLastCard(){if(!selected)return;setLastCardCalled(true);const card=selectedCard;if(card?.shape==='Whot'){setShapePicker(true);return}commitPlay(0,selected)}
  function takeMarket(){if(turn!==0||winner!==null||paused)return;if(pendingPick.amount>0){drawFor(0,pendingPick.amount,true);setPendingPick({amount:0,number:0});setMessage('You picked up '+pendingPick.amount+' cards. Turn passed.');return}drawFor(0,1,true)}
  function botTurn(){const hand=game.hands[turn];const legal=hand.filter(c=>isLegal(c,top,calledShape,pendingPick.number));if(legal.length){const chosen=[...legal].sort((a,b)=>{const rank=(c:Card)=>c.shape==='Whot'?1:c.number===2||c.number===5?2:c.number===14?3:0;return rank(b)-rank(a)})[0];const shape=chosen.shape==='Whot'?bestShape(hand.filter(c=>c.id!==chosen.id)):undefined;const hands=game.hands.map(h=>h.filter(c=>c.id!==chosen.id));const pile=[...game.pile,chosen];let next=(turn+1)%4,called=calledShape,pending={...pendingPick},market=[...game.market];let text=names[turn]+' played '+cardLabel(chosen)+'.';if(chosen.shape==='Whot'){called=shape||'Circle';text+=' Called '+called+'.'}if(chosen.number===1)next=turn;if(chosen.number===2||chosen.number===5)pending={amount:(pending.number===chosen.number?pending.amount:0)+(chosen.number===2?2:3),number:chosen.number};else if(pending.amount)pending={amount:0,number:0};if(chosen.number===8)next=(turn+2)%4;if(chosen.number===14){for(let p=0;p<4;p++)if(p!==turn){const fresh=replenish(market,pile);market=fresh.market; if(market.length)hands[p].push(market.pop()!)}next=turn}setGame({hands,market,pile});setCalledShape(called);setPendingPick(pending);setTurn(next);setMessage(text);if(!hands[turn].length){setWinner(turn);setMessage(names[turn]+' wins the match!')}}else{let market=[...game.market],pile=[...game.pile],hands=game.hands.map(h=>[...h]);const count=pendingPick.amount||1;for(let i=0;i<count;i++){const fresh=replenish(market,pile);market=fresh.market;pile=fresh.pile;if(market.length)hands[turn].push(market.pop()!)}setGame({hands,market,pile});setPendingPick({amount:0,number:0});setTurn((turn+1)%4);setMessage(names[turn]+' went to the market.')}
  }
  useEffect(()=>{if(turn===0||winner!==null||paused)return;const timer=window.setTimeout(botTurn,900);return()=>window.clearTimeout(timer)},[turn,winner,paused,game,calledShape,pendingPick])
  const opponents=[1,2,3]
  return <section className="ent-dedicated-game whot-experience">
    <header className="game-topbar"><button className="game-icon-button" onClick={onBack} aria-label="Back to library"><ArrowLeft/></button><div className="game-top-title"><span>NAIJA CARD CLASSIC · ADEVERSE ARENA</span><strong>Whot Arena</strong><small>4-seat table · Nigerian house rules</small></div><div className="game-top-actions"><button className="game-icon-button" onClick={()=>setRules(true)} aria-label="Rules"><BookOpen/></button><button className="game-icon-button" onClick={()=>setChat(v=>!v)} aria-label="Reactions"><MessageCircle/></button><button className="game-icon-button" onClick={()=>setSound(v=>!v)} aria-label="Sound">{sound?<Volume2/>:<VolumeX/>}</button><button className="game-icon-button" onClick={()=>setPaused(v=>!v)} aria-label="Pause">{paused?<Play/>:<Pause/>}</button></div></header>
    <div className="game-score-strip"><span className="game-live-dot"/><b>{winner!==null?'TABLE COMPLETE':paused?'PAUSED':'TABLE LIVE'}</b><span>DEAL 01</span><span className="game-turn-label">{winner!==null?names[winner]+' WINS':names[turn].toUpperCase()+' TO PLAY'}</span></div>
    <div className="whot-table">
      <div className="whot-opponents">{opponents.map(p=><div className={'whot-opponent '+(turn===p?'opponent-active':'')} key={p}><div className="whot-opponent-avatar">{['','👩🏽‍🦱','🧑🏾‍🦱','👩🏾'][p]}</div><div className="whot-opponent-info"><b>{names[p]}</b><small>{turn===p?'Playing now':'Computer rival'}</small></div><span className={game.hands[p].length===1?'whot-count last-card-count':'whot-count'}>{game.hands[p].length}</span><div className="whot-mini-fan">{game.hands[p].slice(0,Math.min(4,game.hands[p].length)).map((c,i)=><i key={i}/>)}</div></div>)}</div>
      <div className="whot-center-stage"><div className="whot-pile-block"><span>MARKET</span><button className="whot-deck" onClick={takeMarket} disabled={turn!==0||winner!==null||paused} aria-label="Draw from market"><i/><i/><b>WHOT</b><small>{game.market.length} LEFT</small></button>{pendingPick.amount>0&&<em className="whot-pick-badge">+{pendingPick.amount}</em>}</div><div className="whot-call-area"><span>CALL PILE</span><div className="whot-call-card" style={{'--card-colour':shapeColours[top.shape]||'#333'} as React.CSSProperties}><small>{top.shape==='Whot'?'WILD CARD':top.shape.toUpperCase()}</small><strong>{symbols[top.shape]}</strong><b>{top.number}</b><em>{actionName(top)||'MATCH SHAPE OR NUMBER'}</em></div>{calledShape&&<div className="whot-called-shape"><small>SHAPE CALLED</small><strong style={{color:shapeColours[calledShape]}}>{symbols[calledShape]}</strong><b>{calledShape}</b></div>}</div></div>
      <div className="whot-status-line" aria-live="polite">{pendingPick.amount>0?'PICK-UP CHALLENGE: '+pendingPick.amount+' CARDS':message}</div>
    </div>
    <div className="whot-hand-zone"><div className="whot-hand-heading"><div><span>YOUR HAND</span><strong>{activeCards.length} CARDS</strong></div><small>{playable.length} playable · tap a raised card</small></div><div className="whot-hand">{activeCards.map((card,index)=>{const can=playable.some(c=>c.id===card.id);const angle=(index-(activeCards.length-1)/2)*3;return <button key={card.id} className={'whot-card '+(can?'is-playable':'is-muted')+(selected===card.id?' is-selected':'')} style={{'--card-colour':shapeColours[card.shape]||'#343434','--card-angle':angle+'deg','--card-index':index,'--card-count':activeCards.length} as React.CSSProperties} onClick={()=>chooseCard(card)} disabled={!can||turn!==0||winner!==null||paused}><small>{card.shape==='Whot'?'WILD':card.shape.toUpperCase()}</small><strong>{symbols[card.shape]}</strong><b>{card.number}</b><em>{actionName(card)||'WHOT'}</em></button>})}</div><div className="whot-action-row">{activeCards.length===2&&selected&&<button className="whot-last-call" onClick={callLastCard}>📣 LAST CARD!</button>}<button className="game-secondary-button" onClick={takeMarket} disabled={turn!==0||winner!==null||paused}>Draw from market</button><button className="game-secondary-button" onClick={restart}><RotateCcw size={15}/> New deal</button></div></div>
    <div className="whot-footnote">CPU rivals play locally on this device. Online tables and matchmaking are not connected yet.</div>
    {chat&&<div className="game-reaction-tray">{['👏','😂','😮','🔥','😎','💀'].map(e=><button key={e} onClick={()=>{setReaction(e);setChat(false);window.setTimeout(()=>setReaction(''),1500)}}>{e}</button>)}</div>}{reaction&&<div className="game-reaction-pop">{reaction}</div>}
    {shapePicker&&<div className="game-overlay"><div className="whot-shape-wheel"><span>WHOT 20</span><h2>Call a shape</h2><p>Choose the shape the next player must follow.</p><div>{shapes.map(shape=><button key={shape} style={{'--shape-colour':shapeColours[shape]} as React.CSSProperties} onClick={()=>chooseShape(shape)}><strong>{symbols[shape]}</strong><small>{shape}</small></button>)}</div></div></div>}
    {paused&&<div className="game-overlay"><div><span>TABLE PAUSED</span><h2>Take your time.</h2><button className="game-primary-button" onClick={()=>setPaused(false)}><Play size={16}/> Resume</button></div></div>}
    {rules&&<div className="game-overlay"><div className="game-rules-card"><button className="game-overlay-close" onClick={()=>setRules(false)}>×</button><span>NAIJA WHOT</span><h2>Table rules</h2><ul><li>Play a card matching the call card by shape or number, or play a Whot 20.</li><li>1 = Hold On; 2 = Pick Two; 5 = Pick Three; 8 = Suspension; 14 = General Market.</li><li>Pick Two and Pick Three can be stacked with the same number.</li><li>Whot 20 lets you call Circle, Triangle, Cross, Square or Star.</li><li>Call LAST CARD when you have two cards and are about to play one.</li><li>House rules vary; this table uses the actions shown above.</li></ul><button className="game-primary-button" onClick={()=>setRules(false)}>Back to table</button></div></div>}
    {winner!==null&&<div className="game-overlay"><div><span>CHECK UP!</span><h2>{names[winner]} wins.</h2><p>The table has a new champion.</p><button className="game-primary-button" onClick={restart}><RotateCcw size={16}/> Deal again</button></div></div>}
  </section>
}
