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
].map(([name,genre,style,platform])=>({name,genre,style,status:'Playable now' as const,platform}))
const proposed:Entry[] = [
['Jigsaw Puzzle','Puzzle','Picture assembly'],['Block Breaker','Arcade','Precision brick breaking'],['Coin Quest','Adventure','Collect-and-explore arcade'],['Sky Jumper','Platformer','Precision jumping'],['Neon Dash','Arcade','Endless runner'],
['Royal Chess','Board Games','Classical chess with CPU levels'],['Draughts Arena','Board Games','Full-rule draughts'],['Tactical Empire','Strategy','Turn-based territory strategy'],['Battle of Minds','Strategy','Competitive decision strategy'],['Tower Commander','Strategy','Tower defence'],
['Lost Kingdom','Adventure','Exploration campaign'],['Mystery Island','Adventure','Discovery and survival puzzles'],['The Hidden Temple','Adventure','Puzzle exploration'],['Shadow Mission','Story-Based Games','Narrative stealth missions'],['Quest of Legends','Role-Playing Games (RPG)','Character progression and quests'],['Platform Adventure','Platformer','Level-based platforming'],['Mission-Based Action','Action','Objective-driven combat'],['Open-World Explorer','Open World','Free-roam discovery'],
['Football Manager Challenge','Sports','Team and tactics management'],['Football Career','Sports','Player career simulation'],['Basketball Championship','Sports','Season-based basketball'],['Tennis Clash','Sports','Racket-sport matches'],['Boxing Championship','Fighting','Boxing career and bouts'],['Penalty Challenge','Sports','Precision football challenge'],['Olympic Challenge','Sports','Multi-event athletics'],
['Turbo Racing','Racing','Circuit racing'],['Drift Masters','Racing','Drift scoring'],['Street Racing','Racing','Urban sprint racing'],['Off-Road Challenge','Racing','Terrain driving'],['Motorbike Racing','Racing','Motorcycle competition'],['Formula Championship','Racing','Open-wheel motorsport'],
['Battle Arena','Fighting','Arena combat'],['Combat Legends','Action','Action combat campaign'],['Shadow Fighter','Fighting','One-on-one fighter'],['Survival Arena','Survival','Last-player-standing survival'],['Space Shooter','Action','Arcade space combat'],['Mission Assault','Action','Tactical mission action'],
['City Builder','Simulation','City planning and services'],['Business Tycoon','Tycoon & Management','Business growth simulation'],['Restaurant Manager','Simulation','Hospitality operations'],['Farm Life','Simulation','Farming and resource cycles'],['Life Simulator','Simulation','Everyday life choices'],['Creative Studio','Creative Games','Build and share creations'],
['Rhythm Master','Music & Rhythm','Timing-based music play'],['Music Challenge','Music & Rhythm','Audio recognition quiz'],['Mystery Detective','Mystery & Detective','Clue-based investigations'],['Crime Scene Investigator','Mystery & Detective','Evidence analysis cases'],['Vocabulary Master','Word Games','Vocabulary mastery'],['Number Quest','Educational Games','Progressive mathematics'],['Mind Grid','Brain Games','Grid logic puzzles'],['Sequence Detective','Brain Games','Pattern deduction'],['Brain Vault','Brain Games','Mixed reasoning trials'],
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
