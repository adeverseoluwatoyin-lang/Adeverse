import { useMemo, useState } from 'react'
import { Search, Gamepad2, CheckCircle2, Clock3, Layers3, Sparkles } from 'lucide-react'

type Entry = { name:string; genre:string; style:string; status:'Playable now'|'Planned'; platform:string }
const live:Entry[] = [
['Pattern Rush','Brain Training','Sequence memory','Browser'],
['Tic-Tac-Toe','Board Games','Local multiplayer / CPU','Browser'],
['Number Sprint','Educational Games','Timed mathematics','Browser'],
['Grammar Quest','Educational Games','Grammar missions','Browser'],
['Word Bakery','Word Games','Letter-tile word puzzle','Browser'],
['Neon Lane Dash','Arcade','Three-lane reflex runner','Browser'],
['Spelling Showdown','Word Games','Spelling challenge','Browser'],
['Word Scramble','Word Games','Vocabulary rearrangement','Browser'],
['Snake Classic','Arcade','Grid survival','Browser'],
['Memory Match','Brain Training','Pair matching','Browser'],
['Connect Four','Board Games','Tactical connection','Browser'],
['Penalty Shootout','Sports','Football accuracy','Browser'],
['Checkers','Board Games','Draughts strategy','Browser'],
['Pong Arena','Arcade','Paddle sports','Browser'],
['Breakout Blitz','Arcade','Brick breaker','Browser'],
['Ludo Kingdom','Board Games','Race / pass-and-play','Browser'],
['Racing Championship','Racing','Lane-dodging race','Browser'],
['Basketball Shootout','Sports','Timed shot accuracy','Browser'],
['Football Penalty League','Sports','Five-kick challenge','Browser'],
['Whot','Card Games','Nigerian shedding card game','Browser'],
['2048','Puzzle','Swipe-based number merging','Browser'],
['Tetris','Puzzle','Falling-block line-clearing arcade','Browser'],
['Sudoku','Brain Games','Nine-by-nine number-placement logic','Browser'],
['Speed Tap','Arcade','Five-round reaction-time challenge','Browser'],
['Star Defender','Action','Wave-based space shooter','Browser'],
['Chess Master','Board Games','Legal-move chess with check, checkmate and CPU opponent','Browser'],
].map(([name,genre,style,platform])=>({name,genre,style,status:'Playable now' as const,platform}))
const proposed:Entry[] = [
['Coin Quest','Adventure','Exploration, collectibles and level challenges'],
['Tactical Empire','Strategy','Turn-based territory and resource strategy'],
['Quest of Legends','Role-Playing Games (RPG)','Character progression, quests and story choices'],
['City Builder','Simulation','Build and manage a growing city'],
['Survival Arena','Survival','Resource management and survival challenges'],
['Rhythm Master','Music & Rhythm','Timing-based music and rhythm play'],
['Mystery Detective','Mystery & Detective','Clue-based investigations and case solving'],
['Shadow Fighter','Fighting','One-on-one combat and skill-based battles'],
['Sky Jumper','Platformer','Precision jumps, hazards and level progression'],
].map(([name,genre,style])=>({name,genre,style,status:'Planned' as const,platform:'Browser / Unity candidate'}))

export default function GameRoadmapCentre(){
 const [query,setQuery]=useState(''),[filter,setFilter]=useState('All'),[genre,setGenre]=useState('All')
 const entries=useMemo(()=>[...live,...proposed],[])
 const genres=useMemo(()=>['All',...Array.from(new Set(entries.map(x=>x.genre))).sort()], [entries])
 const shown=entries.filter(x=>(filter==='All'||x.status===filter)&&(genre==='All'||x.genre===genre)&&[x.name,x.genre,x.style].join(' ').toLowerCase().includes(query.toLowerCase()))
 const available=live.length,planned=proposed.length
 return <section className="game-roadmap">
  <header className="game-roadmap-hero"><div><span className="game-roadmap-eyebrow">ADEVERSE · ENTERTAINMENT & RECREATION</span><h1>The Game Foundry</h1><p>A living production register for every game in the ADEVERSE vision. Play what is ready; track what is next.</p></div><div className="game-roadmap-mark"><Gamepad2 size={42}/><b>{entries.length}</b><small>GAME CONCEPTS</small></div></header>
  <div className="game-roadmap-stats"><article><CheckCircle2/><strong>{available}</strong><span>Playable titles</span></article><article><Clock3/><strong>{planned}</strong><span>Planned titles</span></article><article><Layers3/><strong>{genres.length-1}</strong><span>Genres represented</span></article><article><Sparkles/><strong>Unity</strong><span>Native 2D/3D engine</span></article></div>
  <div className="game-roadmap-controls"><label><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Find a game, genre or gameplay style"/></label><div className="game-roadmap-filters">{['All','Playable now','Planned'].map(x=><button key={x} className={filter===x?'active':''} onClick={()=>setFilter(x)}>{x}</button>)}</div><select value={genre} onChange={e=>setGenre(e.target.value)} aria-label="Filter by genre">{genres.map(x=><option key={x}>{x}</option>)}</select></div>
  <div className="game-roadmap-result"><strong>{shown.length} titles</strong><span>Playable means a browser game is already present in the current catalogue; planned means not yet implemented.</span></div>
  <div className="game-roadmap-grid">{shown.map((item,i)=><article key={item.name} className={item.status==='Playable now'?'is-live':''}><div className="game-roadmap-card-top"><span>{item.status==='Playable now'?'READY':'IN THE PIPELINE'}</span><b>{String(i+1).padStart(2,'0')}</b></div><h3>{item.name}</h3><p>{item.style}</p><footer><span>{item.genre}</span><em className={item.status==='Playable now'?'live':''}>{item.status}</em></footer></article>)}</div>
  <p className="game-roadmap-footnote">Development honesty: the planned catalogue is a production backlog, not a claim that these games are already playable. Browser games will be used where they fit; larger 2D/3D productions will use Unity. Online multiplayer, cloud saves and public rankings will only be marked ready after their services are built and tested.</p>
 </section>
}
