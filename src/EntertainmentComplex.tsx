import { useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import ArcadeExpansion from './ArcadeExpansion'
import SportsArcadeExpansion from './SportsArcadeExpansion'
import GameExperience from './games/GameExperience'
import GamingLounge from './GamingLounge'
import CinemaCentre from './CinemaCentre'
import ComedyArena from './ComedyArena'
import RecreationCentre from './RecreationCentre'
import GameRoadmapCentre from './GameRoadmapCentre'
import CodeAndChillPlayer from './CodeAndChillPlayer'
import DJMixingCentre from './DJMixingCentre'
import RecordingVoiceStudio from './RecordingVoiceStudio'
import MusicCreationStudio from './MusicCreationStudio'
import './dj-mixing-centre.css'
import {makeADEVERSEUtterance} from './lib/adeverse-voice'
import {
  ArrowLeft, AudioLines, Clapperboard, Compass, Gamepad2, Headphones, Layers3,
  Music2, Plus, Search, Sparkles, Trophy, Upload, Video, X,
  Volume2, FolderPlus, WandSparkles, MonitorPlay, Film, Joystick,
} from 'lucide-react'

type MediaItem = { id: string; name: string; url: string; type: 'audio' | 'video'; size: number }
type StoredMediaItem = { id: string; name: string; type: 'audio' | 'video'; size: number; blob: Blob }
const MEDIA_DB_NAME = 'adeverse-entertainment-media'
const MEDIA_STORE_NAME = 'library'
function openEntertainmentMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(MEDIA_DB_NAME, 1)
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(MEDIA_STORE_NAME)) request.result.createObjectStore(MEDIA_STORE_NAME, { keyPath: 'id' }) }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error || new Error('Could not open the media library.'))
  })
}
async function saveEntertainmentMedia(item: StoredMediaItem): Promise<void> {
  const db = await openEntertainmentMediaDb()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(MEDIA_STORE_NAME, 'readwrite')
    transaction.objectStore(MEDIA_STORE_NAME).put(item)
    transaction.oncomplete = () => { db.close(); resolve() }
    transaction.onerror = () => { db.close(); reject(transaction.error || new Error('Could not save this media file.')) }
  })
}
async function loadEntertainmentMedia(): Promise<MediaItem[]> {
  const db = await openEntertainmentMediaDb()
  const records = await new Promise<StoredMediaItem[]>((resolve, reject) => {
    const transaction = db.transaction(MEDIA_STORE_NAME, 'readonly')
    const request = transaction.objectStore(MEDIA_STORE_NAME).getAll()
    request.onsuccess = () => resolve(request.result as StoredMediaItem[])
    request.onerror = () => reject(request.error || new Error('Could not read the media library.'))
    transaction.oncomplete = () => db.close()
  })
  return records.map(item => ({ id: item.id, name: item.name, type: item.type, size: item.size, url: URL.createObjectURL(item.blob) }))
}
async function deleteEntertainmentMedia(id: string): Promise<void> {
  const db = await openEntertainmentMediaDb()
  await new Promise<void>((resolve, reject) => {
    const transaction = db.transaction(MEDIA_STORE_NAME, 'readwrite')
    transaction.objectStore(MEDIA_STORE_NAME).delete(id)
    transaction.oncomplete = () => { db.close(); resolve() }
    transaction.onerror = () => { db.close(); reject(transaction.error || new Error('Could not remove this media file.')) }
  })
}
type GameProject = { id: string; name: string; genre: string; format: '2D' | '3D'; createdAt: string }
type CompetitionMatch = { id: string; playerA: string; playerB: string; winner: string | 'draw' | null; resultId?: string }
type CompetitionRecord = { id?: string; playerA: string; playerB: string; winner: string | 'draw'; tournament: string; playedAt: string }

const categories = [
  'Action','Adventure','Racing','Sports','Simulation','Strategy','Survival','Role-Playing Games (RPG)',
  'Open World','Sandbox','Arcade','Platformer','Fighting','Puzzle','Brain Games','Board Games',
  'Card Games','Word Games','Educational Games','Science Games','Mystery & Detective','Horror & Thriller',
  'Music & Rhythm','Creative Games','Tycoon & Management','Multiplayer','Story-Based Games',
]

const facilities = [
  { id: 'games', label: 'Game Library', icon: Gamepad2, description: 'Explore game genres and discover experiences.' },
  { id: 'roadmap', label: 'Game Foundry', icon: Layers3, description: 'Track the complete game catalogue and production pipeline.' },
  { id: 'creator', label: 'Game Creator Studio', icon: WandSparkles, description: 'Organise original game ideas and development projects.' },
  { id: 'music', label: 'Music Centre', icon: Headphones, description: 'Play your own audio library and build a listening queue.' },
  { id: 'music-production', label: 'Music Creation & Production', icon: Music2, description: 'Compose, arrange, record, edit and produce original music.' },
  { id: 'dj', label: 'DJ Mixing Centre', icon: AudioLines, description: 'Mix two decks, shape the sound and record DJ sessions.' },
  { id: 'recording', label: 'Recording & Voice Studio', icon: Headphones, description: 'Capture vocals, podcasts, voiceovers and interviews.' },
  { id: 'video', label: 'Video Centre', icon: Clapperboard, description: 'Watch gameplay recordings and your personal video collection.' },
  { id: 'cinema', label: 'Cinema Centre', icon: Film, description: 'A home for films, trailers and watchlists.' },
  { id: 'lounge', label: 'Gaming Lounge', icon: Joystick, description: 'Your gaming sessions, highlights and personal collections.' },
  { id: 'competition', label: 'Competition Centre', icon: Trophy, description: 'A future home for challenges, leaderboards and tournaments.' },
  { id: 'comedy', label: 'Comedy Arena', icon: Sparkles, description: 'Comedy, funny stories and light-hearted challenges.' },
  { id: 'recreation', label: 'Recreation Centre', icon: Compass, description: 'Relaxation and social recreation experiences.' },
]

export default function EntertainmentComplex({ onClose }: { onClose: () => void }) {
  const [section, setSection] = useState('home')
  const [activeGame,setActiveGame] = useState<string|null>(null)
  const [gameVoiceEnabled, setGameVoiceEnabled] = useState(() => { try { return localStorage.getItem('adeverse-game-voice') === 'on' } catch { return false } })
  const [gameVoiceStatus, setGameVoiceStatus] = useState('Voice commentary is off.')
  const [commentatorStyle, setCommentatorStyle] = useState<'hype' | 'coach' | 'calm'>(() => { try { return (localStorage.getItem('adeverse-commentator-style') as 'hype' | 'coach' | 'calm') || 'hype' } catch { return 'hype' } })
  const speechQueue = useRef<string[]>([])
  const speechBusy = useRef(false)
  const [categoryQuery, setCategoryQuery] = useState('')
  const [media, setMedia] = useState<MediaItem[]>([])
  const [mediaLoading, setMediaLoading] = useState(true)
  const [activeMedia, setActiveMedia] = useState<MediaItem | null>(null)
  const [projects, setProjects] = useState<GameProject[]>(() => {
    try { return JSON.parse(localStorage.getItem('adeverse-game-projects') || '[]') as GameProject[] } catch { return [] }
  })
  const [projectName, setProjectName] = useState('')
  const [projectGenre, setProjectGenre] = useState('Adventure')
  const [projectFormat, setProjectFormat] = useState<'2D' | '3D'>('3D')
  const [message, setMessage] = useState('')
  const [tournamentName,setTournamentName]=useState('ADEVERSE Championship')
  const [activeTournamentName,setActiveTournamentName]=useState(()=>{try{return localStorage.getItem('adeverse-active-tournament-name')||'ADEVERSE Championship'}catch{return 'ADEVERSE Championship'}})
  const [tournamentPlayers,setTournamentPlayers]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem('adeverse-tournament-players')||'["You","Player 2","Player 3","Player 4"]')}catch{return ['You','Player 2','Player 3','Player 4']}})
  const [tournamentMatches,setTournamentMatches]=useState<CompetitionMatch[]>(()=>{try{return JSON.parse(localStorage.getItem('adeverse-tournament-matches')||'[]')}catch{return []}})
  const [competitionHistory,setCompetitionHistory]=useState<CompetitionRecord[]>(()=>{try{return JSON.parse(localStorage.getItem('adeverse-competition-history')||'[]')}catch{return []}})
  const [gameSequence, setGameSequence] = useState<number[]>([])
  const [gameInput, setGameInput] = useState<number[]>([])
  const [gameStatus, setGameStatus] = useState<'idle' | 'showing' | 'playing' | 'over'>('idle')
  const [gameBest, setGameBest] = useState(() => Number(localStorage.getItem('adeverse-pattern-best') || 0))
  const [gameLevel, setGameLevel] = useState(1)
  const [highlightIndex, setHighlightIndex] = useState(-1)
  const [ticBoard, setTicBoard] = useState<Array<'X' | 'O' | ''>>(['','','','','','','','',''])
  const [ticTurn, setTicTurn] = useState<'X' | 'O'>('X')
  const [ticResult, setTicResult] = useState<'X' | 'O' | 'draw' | null>(null)
  const [ticMode,setTicMode]=useState<'local'|'computer'>('local')
  const [ticDifficulty,setTicDifficulty]=useState<'easy'|'medium'|'hard'>('medium')
  const [connectMode,setConnectMode]=useState<'local'|'computer'>('local')
  const [connectDifficulty,setConnectDifficulty]=useState<'easy'|'medium'|'hard'>('medium')
  const [mathA, setMathA] = useState(8)
  const [mathB, setMathB] = useState(7)
  const [mathAnswer, setMathAnswer] = useState('')
  const [mathScore, setMathScore] = useState(0)
  const [mathRound, setMathRound] = useState(0)
  const [mathActive, setMathActive] = useState(false)
  const [mathFeedback, setMathFeedback] = useState('Ready when you are.')
  const grammarQuestions = [
    { prompt: 'Choose the grammatically correct sentence.', options: ['She go to school every day.','She goes to school every day.','She going to school every day.'], answer: 1, note: 'With “she”, the simple present verb takes -s: goes.' },
    { prompt: 'Choose the correct word: “The students _____ studying.”', options: ['is','am','are'], answer: 2, note: '“Students” is plural, so use “are”.' },
    { prompt: 'Which word is an adjective?', options: ['Beautiful','Quickly','Run'], answer: 0, note: 'An adjective describes a noun. Beautiful describes appearance.' },
    { prompt: 'Choose the correct punctuation.', options: ['Where are you.','Where are you?','Where are you,'], answer: 1, note: 'A direct question ends with a question mark.' },
    { prompt: 'Complete: “I have lived here _____ 2020.”', options: ['for','since','during'], answer: 1, note: 'Use “since” with a starting point in time.' }
  ]
  const [grammarIndex, setGrammarIndex] = useState(0)
  const [grammarScore, setGrammarScore] = useState(0)
  const [grammarChoice, setGrammarChoice] = useState<number | null>(null)
  const [grammarDone, setGrammarDone] = useState(false)
  const [bakeryLetters] = useState(['P','L','A','N','E','T'])
  const [bakeryWord, setBakeryWord] = useState('')
  const [bakeryFound, setBakeryFound] = useState<string[]>([])
  const bakeryWords = ['PLAN','PLANE','PLANET','PANEL','PLANT','LATE','LEAN','LANE','NEAT','TALE','TAPE','PEN','PAN','PET','TEN','NET','ANT','TAN','NAP']
  const spellingRounds = [{word:'NECESSARY',clue:'Required or essential; not optional.'},{word:'ENVIRONMENT',clue:'The natural world and surroundings.'},{word:'MICROSCOPE',clue:'An instrument used to view tiny objects.'},{word:'DISCIPLINE',clue:'Training that builds self-control and consistency.'},{word:'KNOWLEDGE',clue:'Facts, information and skills gained through learning.'}]
  const [spellingIndex,setSpellingIndex]=useState(0)
  const [spellingAnswer,setSpellingAnswer]=useState('')
  const [spellingScore,setSpellingScore]=useState(0)
  const [spellingFeedback,setSpellingFeedback]=useState('Read the clue and spell the word.')
  const [spellingDone,setSpellingDone]=useState(false)
  const scrambleRounds=[{word:'PLANET',clue:'A celestial body orbiting a star.'},{word:'GARDEN',clue:'A place where flowers and vegetables grow.'},{word:'BRIDGE',clue:'A structure built to cross an obstacle.'},{word:'STREAM',clue:'A small, flowing body of water.'},{word:'SILENT',clue:'Making little or no sound.'}]
  const [scrambleIndex,setScrambleIndex]=useState(0)
  const [scrambleAnswer,setScrambleAnswer]=useState('')
  const [scrambleScore,setScrambleScore]=useState(0)
  const [scrambleFeedback,setScrambleFeedback]=useState('Rearrange the letters to reveal the word.')
  const [snakeBody,setSnakeBody]=useState([{x:5,y:6},{x:4,y:6},{x:3,y:6}])
  const [snakeFood,setSnakeFood]=useState({x:8,y:6})
  const [snakeDirection,setSnakeDirection]=useState({x:1,y:0})
  const [snakeScore,setSnakeScore]=useState(0)
  const [snakeActive,setSnakeActive]=useState(false)
  const [snakeOver,setSnakeOver]=useState(false)
  const memorySymbols = ['🚀','🌙','🎮','🎧','⚽','🧩','🔥','🌍']
  const [memoryCards,setMemoryCards]=useState(()=>memorySymbols.flatMap((symbol,pair)=>[{id:pair*2,pair,symbol},{id:pair*2+1,pair,symbol}]).sort(()=>Math.random()-.5))
  const [memoryFlips,setMemoryFlips]=useState<number[]>([])
  const [memoryMatched,setMemoryMatched]=useState<number[]>([])
  const [memoryMoves,setMemoryMoves]=useState(0)
  const [connectBoard,setConnectBoard]=useState<Array<'R'|'Y'|''>>(Array(42).fill(''))
  const [connectTurn,setConnectTurn]=useState<'R'|'Y'>('R')
  const [connectWinner,setConnectWinner]=useState<'R'|'Y'|'draw'|null>(null)
  const [penaltyRound,setPenaltyRound]=useState(0)
  const [penaltyScore,setPenaltyScore]=useState(0)
  const [penaltySaves,setPenaltySaves]=useState(0)
  const [penaltyAim,setPenaltyAim]=useState(1)
  const [penaltyKeeper,setPenaltyKeeper]=useState<number|null>(null)
  const [penaltyDone,setPenaltyDone]=useState(false)
  const [checkersBoard,setCheckersBoard]=useState<string[]>(Array.from({length:64},(_,i)=>{const row=Math.floor(i/8),col=i%8;return (row+col)%2===1&&row<3?'B':(row+col)%2===1&&row>4?'R':''}))
  const [checkersTurn,setCheckersTurn]=useState<'R'|'B'>('R')
  const [checkersSelected,setCheckersSelected]=useState<number|null>(null)
  const [checkersWinner,setCheckersWinner]=useState<string|null>(null)
  const [checkersMode,setCheckersMode]=useState<'local'|'computer'>('local')
  const [checkersDifficulty,setCheckersDifficulty]=useState<'easy'|'medium'|'hard'>('medium')
  const [gameFilter,setGameFilter]=useState('All')
  const [favourites,setFavourites]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem('adeverse-game-favourites')||'[]')}catch{return []}})
  const [recentGames,setRecentGames]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem('adeverse-game-recent')||'[]')}catch{return []}})
  const [focusedGame,setFocusedGame]=useState<string|null>(null)
  const [selectedGenre,setSelectedGenre]=useState('All')
  const [brainResults,setBrainResults]=useState<Record<string,{score:number;max:number;completedAt:string}>>(()=>{try{return JSON.parse(localStorage.getItem('adeverse-brain-results')||'{}')}catch{return {}}})
  const [certificateGame,setCertificateGame]=useState<string|null>(null)
  const [actionLane, setActionLane] = useState(1)
  const [actionHazard, setActionHazard] = useState(0)
  const [actionScore, setActionScore] = useState(0)
  const [actionActive, setActionActive] = useState(false)
  const [actionOver, setActionOver] = useState(false)
  const actionLaneRef = useRef(1)
  const actionTimer = useRef<number | null>(null)
  const gameTimer = useRef<number | null>(null)
  const mediaRef = useRef<MediaItem[]>([])
  const audioRef = useRef<HTMLAudioElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)

  useEffect(() => { mediaRef.current = media }, [media])
  useEffect(() => {
    const refreshMediaLibrary = () => {
      loadEntertainmentMedia().then(items => {
        setMedia(old => { old.forEach(item => URL.revokeObjectURL(item.url)); return items })
      }).catch(() => setMessage('The music library could not be refreshed.'))
    }
    window.addEventListener('adeverse-media-library-updated', refreshMediaLibrary)
    return () => window.removeEventListener('adeverse-media-library-updated', refreshMediaLibrary)
  }, [])
  useEffect(() => () => { mediaRef.current.forEach(item => URL.revokeObjectURL(item.url)) }, [])
  useEffect(() => {
    let cancelled = false
    loadEntertainmentMedia().then(items => {
      if (cancelled) items.forEach(item => URL.revokeObjectURL(item.url))
      else { setMedia(items); setMediaLoading(false) }
    }).catch(() => {
      if (!cancelled) { setMediaLoading(false); setMessage('Persistent media storage is unavailable in this browser. Check browser storage permissions.') }
    })
    return () => { cancelled = true }
  }, [])
  function speakGameLine(line: string) {
    if (!gameVoiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const cleanLine = line.trim()
    if (!cleanLine || speechQueue.current.includes(cleanLine)) return
    speechQueue.current.push(cleanLine)
    if (speechQueue.current.length > 6) speechQueue.current.shift()
    if (speechBusy.current) return
    const speakNext = () => {
      const nextLine = speechQueue.current.shift()
      if (!nextLine || !gameVoiceEnabled) { speechBusy.current = false; setGameVoiceStatus('Voice commentator is ready.'); return }
      speechBusy.current = true
      const utterance = makeADEVERSEUtterance(nextLine)
      const styles = {
        hype: { rate: 1.12, pitch: 1.22, volume: 1, label: 'Hype commentator' },
        coach: { rate: 1.02, pitch: 1.04, volume: 0.92, label: 'Classic coach' },
        calm: { rate: 0.9, pitch: 0.92, volume: 0.82, label: 'Calm strategist' },
      }
      const style = styles[commentatorStyle]
      utterance.rate = style.rate; utterance.pitch = style.pitch; utterance.volume = style.volume
      utterance.onstart = () => setGameVoiceStatus(style.label + ' is speaking…')
      utterance.onend = () => { speechBusy.current = false; if (speechQueue.current.length) speakNext(); else setGameVoiceStatus('Voice commentator is ready.') }
      utterance.onerror = () => { speechBusy.current = false; setGameVoiceStatus('Voice playback is unavailable in this browser.'); if (speechQueue.current.length) speakNext() }
      window.speechSynthesis.speak(utterance)
    }
    speakNext()
  }
  function toggleGameVoice() {
    setGameVoiceEnabled(enabled => {
      const next = !enabled
      try { localStorage.setItem('adeverse-game-voice', next ? 'on' : 'off') } catch {}
      if (!next && 'speechSynthesis' in window) { speechQueue.current = []; speechBusy.current = false; window.speechSynthesis.cancel() }
      return next
    })
  }
  useEffect(() => {
    if (!gameVoiceEnabled) { setGameVoiceStatus('Voice commentary is off.'); return }
    if (!('speechSynthesis' in window)) { setGameVoiceStatus('This browser does not support spoken commentary.'); return }
    setGameVoiceStatus('Voice commentator is ready.')
    speakGameLine('Game commentator online. Let us play!')
    return () => { speechQueue.current = []; speechBusy.current = false; window.speechSynthesis.cancel() }
  }, [gameVoiceEnabled])
  useEffect(() => {
    if (gameStatus === 'showing') speakGameLine('Watch the sequence carefully. Memorise the pattern.')
    else if (gameStatus === 'playing') speakGameLine('Your turn. Repeat the pattern.')
    else if (gameStatus === 'over') speakGameLine('Game over. Nice try. Start another round and beat your best.')
  }, [gameStatus])
  useEffect(() => {
    if (ticResult === 'draw') speakGameLine('It is a draw. Well played by both players.')
    else if (ticResult) speakGameLine('Player ' + ticResult + ' wins. Excellent round!')
    else speakGameLine('Player ' + ticTurn + ', your turn.')
  }, [ticTurn, ticResult])
  useEffect(() => {
    if (grammarChoice !== null) speakGameLine(grammarChoice === grammarQuestions[grammarIndex].answer ? 'Correct answer. ' + grammarQuestions[grammarIndex].note : 'Not quite. ' + grammarQuestions[grammarIndex].note)
  }, [grammarChoice])
  useEffect(() => { if (mathFeedback && mathFeedback !== 'Ready when you are.') speakGameLine(mathFeedback) }, [mathFeedback])
  useEffect(() => { if (actionOver) speakGameLine('Run finished. You scored ' + actionScore + '. Give it another try!') }, [actionOver])
  useEffect(() => () => { if (gameTimer.current) window.clearTimeout(gameTimer.current) }, [])
  useEffect(() => {
    if (gameStatus !== 'showing' || gameSequence.length === 0) return
    let position = 0
    setHighlightIndex(gameSequence[0])
    gameTimer.current = window.setInterval(() => {
      position += 1
      if (position >= gameSequence.length) {
        if (gameTimer.current) window.clearInterval(gameTimer.current)
        setHighlightIndex(-1)
        setGameStatus('playing')
      } else setHighlightIndex(gameSequence[position])
    }, Math.max(420, 720 - gameLevel * 12))
    return () => { if (gameTimer.current) window.clearInterval(gameTimer.current) }
  }, [gameStatus, gameLevel, gameSequence])
  useEffect(() => () => mediaRef.current.forEach(item => URL.revokeObjectURL(item.url)), [])
  useEffect(() => { try { localStorage.setItem('adeverse-game-projects', JSON.stringify(projects)) } catch { setMessage('Project list could not be saved on this device.') } }, [projects])
  useEffect(()=>{try{localStorage.setItem('adeverse-tournament-players',JSON.stringify(tournamentPlayers));localStorage.setItem('adeverse-tournament-matches',JSON.stringify(tournamentMatches));localStorage.setItem('adeverse-competition-history',JSON.stringify(competitionHistory));localStorage.setItem('adeverse-active-tournament-name',activeTournamentName)}catch{setMessage('Competition records could not be saved on this device.')}},[tournamentPlayers,tournamentMatches,competitionHistory,activeTournamentName])

  const filteredCategories = useMemo(() => categories.filter(item => item.toLowerCase().includes(categoryQuery.toLowerCase())), [categoryQuery])
  const playableGames = ['Ludo Kingdom','Penalty Shootout','Basketball Shootout','Racing Championship','Chess Master','Whot','Tic-Tac-Toe']
  const gameGenres:Record<string,string> = {'Ludo Kingdom':'Board Games','Penalty Shootout':'Sports','Basketball Shootout':'Sports','Racing Championship':'Racing','Chess Master':'Board Games','Whot':'Card Games','Tic-Tac-Toe':'Board Games'}
  const libraryGenres=['All','Action','Arcade','Board Games','Card Games','Puzzle','Brain Games','Word Games','Educational Games','Sports','Racing']
  const visibleGames = playableGames.filter(name=>(gameFilter==='All'||(gameFilter==='Favourites'&&favourites.includes(name)))&&(selectedGenre==='All'||gameGenres[name]===selectedGenre)&&[name,gameGenres[name]||''].join(' ').toLowerCase().includes(categoryQuery.toLowerCase()))
  const gameIcons:Record<string,string> = {'Ludo Kingdom':'🎲','Penalty Shootout':'⚽','Basketball Shootout':'🏀','Racing Championship':'🏎️','Chess Master':'♟️','Whot':'🃏','Tic-Tac-Toe':'⭕'}
  const launchGame = (name:string) => {
    if (!playableGames.includes(name)) return
    setRecentGames(old=>{const next=[name,...old.filter(item=>item!==name)].slice(0,8);try{localStorage.setItem('adeverse-game-recent',JSON.stringify(next))}catch{};return next})
    setFocusedGame(null)
    setActiveGame(name)
  }
  function recordBrainResult(name:string,score:number,max:number){const result={score,max,completedAt:new Date().toISOString()};setBrainResults(old=>{const previous=old[name];const next={...old,[name]:!previous||score/max>=previous.score/previous.max?result:previous};localStorage.setItem('adeverse-brain-results',JSON.stringify(next));return next})}
  const certifiedGames=Object.entries(brainResults).filter(([name,result])=>['Pattern Rush','Number Sprint','Grammar Quest','Word Bakery','Spelling Showdown','Word Scramble','Memory Match','Snake Classic'].includes(name)&&result.max>0&&result.score/result.max>=0.7)
  function startTournament(){
    const players=tournamentPlayers.map(name=>name.trim()).filter(Boolean)
    if(players.length<2||players.length>8||new Set(players.map(name=>name.toLowerCase())).size!==players.length){setMessage('Enter 2–8 unique player names before starting.');return}
    const matches:CompetitionMatch[]=[]
    for(let i=0;i<players.length;i++)for(let j=i+1;j<players.length;j++)matches.push({id:`match-${Date.now()}-${i}-${j}`,playerA:players[i],playerB:players[j],winner:null})
    setTournamentPlayers(players);setTournamentMatches(matches);setActiveTournamentName(tournamentName.trim()||'ADEVERSE Championship');setMessage(`${tournamentName.trim()||'ADEVERSE Championship'} started: ${matches.length} round-robin matches scheduled.`)
  }
  function recordTournamentResult(matchId:string,winner:string|'draw'){
    const match=tournamentMatches.find(item=>item.id===matchId)
    if(!match||match.winner)return
    const resultId=`${matchId}-${Date.now()}`
    const updated=tournamentMatches.map(item=>item.id===matchId?{...item,winner,resultId}:item)
    setTournamentMatches(updated)
    setCompetitionHistory(old=>[{id:resultId,playerA:match.playerA,playerB:match.playerB,winner,tournament:activeTournamentName,playedAt:new Date().toISOString()},...old].slice(0,250))
    speakGameLine(winner==='draw'?'The match ends in a draw.':winner+' wins the match!')
  }
  function undoTournamentResult(matchId:string){
    const match=tournamentMatches.find(item=>item.id===matchId)
    if(!match?.winner||!match.resultId)return
    if(!window.confirm('Undo this result? The standings and career record will be recalculated.'))return
    setTournamentMatches(old=>old.map(item=>item.id===matchId?{...item,winner:null,resultId:undefined}:item))
    setCompetitionHistory(old=>old.filter(record=>record.id!==match.resultId))
    setMessage('Match result reversed. Standings have been updated.')
  }
  function exportCompetitionHistory(){
    if(!competitionHistory.length){setMessage('There are no competition results to export yet.');return}
    const quote=(value:string)=>'"'+String(value).replace(/"/g,'""')+'"'
    const rows=[['Tournament','Player A','Player B','Result','Played At'],...competitionHistory.map(record=>[record.tournament,record.playerA,record.playerB,record.winner==='draw'?'Draw':record.winner,new Date(record.playedAt).toLocaleString()])]
    const csv=rows.map(row=>row.map(quote).join(',')).join('\r\n')
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    const link=document.createElement('a');link.href=url;link.download='adeverse-competition-history.csv';link.click();URL.revokeObjectURL(url)
  }
  function clearCompetitionHistory(){
    if(!competitionHistory.length)return
    if(!window.confirm('Clear all saved career match records on this device? This cannot be undone.'))return
    setCompetitionHistory([]);setMessage('Career match history cleared.')
  }
  const tournamentStandings=tournamentPlayers.map(player=>{
    const played=tournamentMatches.filter(match=>match.winner&&[match.playerA,match.playerB].includes(player))
    const wins=played.filter(match=>match.winner===player).length
    const draws=played.filter(match=>match.winner==='draw').length
    const losses=played.length-wins-draws
    return {player,played:played.length,wins,draws,losses,points:wins*3+draws}
  }).sort((a,b)=>b.points-a.points||b.wins-a.wins||a.losses-b.losses)
  const tournamentComplete=tournamentMatches.length>0&&tournamentMatches.every(match=>match.winner!==null)
  const careerStats=competitionHistory.reduce((stats,record)=>{
    for(const player of [record.playerA,record.playerB]){
      const row=stats[player]||{played:0,wins:0,draws:0,losses:0}
      row.played++;if(record.winner==='draw')row.draws++;else if(record.winner===player)row.wins++;else row.losses++
      stats[player]=row
    }
    return stats
  },{} as Record<string,{played:number;wins:number;draws:number;losses:number}>)
  const competitionBadges=[
    {name:'First Whistle',detail:'Record your first tournament result.',earned:competitionHistory.length>=1,icon:'🏁'},
    {name:'Hat-Trick',detail:'Earn three wins in your competition career.',earned:Object.values(careerStats).some(stats=>stats.wins>=3),icon:'🎩'},
    {name:'Season Veteran',detail:'Complete ten tournament matches.',earned:competitionHistory.length>=10,icon:'🏅'},
    {name:'Perfect Campaign',detail:'Complete a round-robin tournament with every match won and no draws or losses.',earned:tournamentComplete&&tournamentStandings.some(player=>player.played===tournamentPlayers.length-1&&player.wins===tournamentPlayers.length-1&&player.draws===0&&player.losses===0),icon:'👑'}
  ]
  function toggleFavourite(name:string){setFavourites(old=>{const next=old.includes(name)?old.filter(item=>item!==name):[...old,name];localStorage.setItem('adeverse-game-favourites',JSON.stringify(next));return next})}
  function resetCheckers(){setCheckersBoard(Array.from({length:64},(_,i)=>{const row=Math.floor(i/8),col=i%8;return (row+col)%2===1&&row<3?'B':(row+col)%2===1&&row>4?'R':''}));setCheckersTurn('R');setCheckersSelected(null);setCheckersWinner(null)}
  function getCheckerMoves(board:string[],side:'R'|'B'){
    const moves:{from:number;to:number;capture:boolean;promotes:boolean;board:string[]}[]=[]
    board.forEach((token,from)=>{if(!token||token[0]!==side)return;const row=Math.floor(from/8),col=from%8,king=token.endsWith('K'),forward=side==='R'?-1:1
      for(const dr of (king?[-1,1]:[forward]))for(const dc of [-1,1]){
        const r=row+dr,c=col+dc;if(r<0||r>7||c<0||c>7)continue;const to=r*8+c
        if(!board[to]){const next=[...board];next[to]=(!king&&((side==='R'&&r===0)||(side==='B'&&r===7)))?side+'K':token;next[from]='';moves.push({from,to,capture:false,promotes:next[to].endsWith('K')&&!king,board:next})}
        else if(board[to][0]!==side){const jr=row+dr*2,jc=col+dc*2;if(jr<0||jr>7||jc<0||jc>7)continue;const jump=jr*8+jc;if(board[jump])continue;const next=[...board];next[jump]=(!king&&((side==='R'&&jr===0)||(side==='B'&&jr===7)))?side+'K':token;next[from]='';next[to]='';moves.push({from,to:jump,capture:true,promotes:next[jump].endsWith('K')&&!king,board:next})}
      }
    })
    return moves
  }
  function applyCheckerMove(from:number,target:number){
    const piece=checkersBoard[from],fr=Math.floor(from/8),fc=from%8,tr=Math.floor(target/8),tc=target%8,dr=tr-fr,dc=tc-fc,king=piece.endsWith('K'),forward=checkersTurn==='R'?-1:1
    if(!piece||checkersBoard[target]||Math.abs(dc)!==Math.abs(dr)||!(Math.abs(dr)===1||Math.abs(dr)===2)||(!king&&Math.sign(dr)!==forward))return
    const next=[...checkersBoard]
    if(Math.abs(dr)===2){const mid=((fr+tr)/2)*8+(fc+tc)/2;if(!next[mid]||next[mid][0]===checkersTurn)return;next[mid]=''}
    next[target]=(!king&&((checkersTurn==='R'&&tr===0)||(checkersTurn==='B'&&tr===7)))?checkersTurn+'K':piece;next[from]='';setCheckersBoard(next);setCheckersSelected(null)
    const opponent=checkersTurn==='R'?'B':'R'
    if(!next.some(value=>value&&value[0]===opponent)){setCheckersWinner(checkersTurn==='R'?'Red':'Black');speakGameLine((checkersTurn==='R'?'Red':'Black')+' wins the Checkers match!')}
    else {setCheckersTurn(opponent);speakGameLine(checkersTurn==='R'?'Red moves.':'Black moves.')}
  }
  function moveChecker(target:number){
    if(checkersWinner||(checkersMode==='computer'&&checkersTurn==='B'))return
    const piece=checkersBoard[target]
    if(checkersSelected===null){if(piece&&piece[0]===checkersTurn)setCheckersSelected(target);return}
    if(piece&&piece[0]===checkersTurn){setCheckersSelected(target);return}
    applyCheckerMove(checkersSelected,target)
  }
  function chooseCheckerMove(board:string[]){
    const moves=getCheckerMoves(board,'B');if(!moves.length)return null
    if(checkersDifficulty==='easy')return moves[Math.floor(Math.random()*moves.length)]
    const captures=moves.filter(move=>move.capture),pool=captures.length?captures:moves
    if(checkersDifficulty==='medium')return pool[Math.floor(Math.random()*pool.length)]
    return [...pool].sort((a,b)=>{
      const score=(m:typeof pool[number])=>(m.capture?12:0)+(m.promotes?10:0)-Math.abs((m.to%8)-3.5)*0.2+Math.floor(m.to/8)*0.35
      return score(b)-score(a)
    })[0]
  }
  useEffect(()=>{
    if(checkersMode!=='computer'||checkersTurn!=='B'||checkersWinner)return
    const timer=window.setTimeout(()=>{
      const move=chooseCheckerMove(checkersBoard)
      if(!move){setCheckersWinner('Red');speakGameLine('The computer has no legal moves. Red wins!');return}
      setCheckersBoard(move.board);setCheckersSelected(null)
      if(!move.board.some(value=>value&&value[0]==='R')){setCheckersWinner('Black');speakGameLine('Computer wins the Checkers match!')}
      else {setCheckersTurn('R');speakGameLine(move.capture?'Computer captures a piece. Your turn!':move.promotes?'Computer crowns a king. Your turn!':'Computer has moved. Your turn!')}
    },550)
    return()=>window.clearTimeout(timer)
  },[checkersMode,checkersTurn,checkersBoard,checkersWinner,checkersDifficulty])
  const audioItems = media.filter(item => item.type === 'audio')
  const videoItems = media.filter(item => item.type === 'video')

  async function addMedia(event: ChangeEvent<HTMLInputElement>, type: 'audio' | 'video') {
    const input = event.target
    const files = Array.from(input.files || [])
    const audioExtensions = /\.(mp3|m4a|aac|wav|ogg|oga|flac|opus|weba)$/i
    const videoExtensions = /\.(mp4|m4v|webm|ogv|mov|3gp|mkv)$/i
    const isSupported = (file: File) => type === 'audio'
      ? file.type.startsWith('audio/') || audioExtensions.test(file.name)
      : file.type.startsWith('video/') || videoExtensions.test(file.name)
    const accepted = files.filter(file => isSupported(file) && file.size > 0)
    const skipped = files.length - accepted.length
    const savedIds: string[] = []
    try {
      for (const file of accepted) {
        const id = crypto.randomUUID()
        await saveEntertainmentMedia({ id, name: file.name, type, size: file.size, blob: file })
        savedIds.push(id)
      }
      const added = accepted.map((file, index) => ({
        id: savedIds[index], name: file.name, type, size: file.size, url: URL.createObjectURL(file),
      }))
      if (added.length) {
        setMedia(old => [...old, ...added])
        setActiveMedia(current => current || added[0])
        setMessage(added.length + ' ' + type + ' file(s) saved. ' + (skipped ? skipped + ' unsupported or empty file(s) skipped. ' : '') + 'Stored locally on this device.')
      } else if (files.length) {
        setMessage('No supported, non-empty ' + type + ' files were selected.')
      } else setMessage('')
    } catch {
      await Promise.all(savedIds.map(id => deleteEntertainmentMedia(id).catch(() => undefined)))
      setMessage('Import could not be completed. Any files saved in this batch were rolled back. Check available device storage and try fewer or smaller files.')
    } finally { input.value = '' }
  }

  async function removeMedia(id: string) {
    const item = media.find(entry => entry.id === id)
    try {
      await deleteEntertainmentMedia(id)
      if (item) URL.revokeObjectURL(item.url)
      setMedia(old => old.filter(entry => entry.id !== id))
      if (activeMedia?.id === id) setActiveMedia(null)
      setMessage('Media removed from your local library.')
    } catch { setMessage('This media file could not be removed. Please try again.') }
  }

  function createProject(event: FormEvent) {
    event.preventDefault()
    const name = projectName.trim()
    if (!name) return
    setProjects(old => [{ id: crypto.randomUUID(), name, genre: projectGenre, format: projectFormat, createdAt: new Date().toISOString() }, ...old])
    setProjectName('')
    setMessage('Project workspace created on this device. Unity project files and builds are not generated by this web workspace yet.')
  }

  const openSection = (id: string) => { setSection(id); setActiveGame(null); setFocusedGame(null); setMessage('') }
  const ticLines = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]
  function getTicWinner(board:Array<'X'|'O'|''>):'X'|'O'|null {
    const line=ticLines.find(([a,b,c])=>!!board[a]&&board[a]===board[b]&&board[a]===board[c])
    return line ? board[line[0]] as 'X'|'O' : null
  }
  function minimaxTic(board:Array<'X'|'O'|''>,player:'X'|'O',depth:number):number {
    const winner=getTicWinner(board)
    if(winner==='O') return 10-depth
    if(winner==='X') return depth-10
    if(board.every(Boolean)) return 0
    const scores:number[]=[]
    board.forEach((cell,index)=>{if(!cell){const next=[...board];next[index]=player;scores.push(minimaxTic(next,player==='O'?'X':'O',depth+1))}})
    return player==='O'?Math.max(...scores):Math.min(...scores)
  }
  function chooseTicMove(board:Array<'X'|'O'|''>) {
    const moves=board.map((cell,index)=>cell? -1:index).filter(index=>index>=0)
    if(!moves.length)return -1
    if(ticDifficulty==='easy') return moves[Math.floor(Math.random()*moves.length)]
    if(ticDifficulty==='medium') {
      for(const mark of ['O','X'] as const) for(const index of moves){const next=[...board];next[index]=mark;if(getTicWinner(next)===mark)return index}
      return moves[Math.floor(Math.random()*moves.length)]
    }
    return moves.map(index=>{const next=[...board];next[index]='O';return {index,score:minimaxTic(next,'X',1)}}).sort((a,b)=>b.score-a.score)[0].index
  }
  function playTicTacToe(index: number) {
    if (ticBoard[index] || ticResult || (ticMode==='computer'&&ticTurn==='O')) return
    const next=[...ticBoard];next[index]=ticTurn;setTicBoard(next)
    const winner=getTicWinner(next)
    if(winner){setTicResult(winner);if(winner==='X')recordBrainResult('Tic-Tac-Toe',1,1);speakGameLine(winner==='X'?'You win! Excellent strategy.':'The computer wins this round. Try again!')}
    else if(next.every(Boolean)){setTicResult('draw');speakGameLine('A draw. That was a close match.')}
    else setTicTurn(ticTurn==='X'?'O':'X')
  }
  useEffect(()=>{
    if(ticMode!=='computer'||ticTurn!=='O'||ticResult)return
    const timer=window.setTimeout(()=>{
      const index=chooseTicMove(ticBoard)
      if(index<0)return
      const next=[...ticBoard];next[index]='O';setTicBoard(next)
      const winner=getTicWinner(next)
      if(winner){setTicResult(winner);speakGameLine('Computer wins. Good game!')}
      else if(next.every(Boolean)){setTicResult('draw');speakGameLine('The match ends in a draw.')}
      else setTicTurn('X')
    },450)
    return()=>window.clearTimeout(timer)
  },[ticMode,ticTurn,ticBoard,ticResult,ticDifficulty])
  function resetTicTacToe() {setTicBoard(['','','','','','','','','']);setTicTurn('X');setTicResult(null)}

  function startNumberSprint() {
    setMathScore(0)
    setMathRound(1)
    setMathA(Math.floor(Math.random() * 12) + 2)
    setMathB(Math.floor(Math.random() * 9) + 2)
    setMathAnswer('')
    setMathFeedback('Solve 10 questions. Every correct answer earns one point.')
    setMathActive(true)
  }
  function submitNumberSprint(event: FormEvent) {
    event.preventDefault()
    if (!mathActive || mathAnswer.trim() === '') return
    const correct = Number(mathAnswer) === mathA * mathB
    const score = mathScore + (correct ? 1 : 0)
    setMathScore(score)
    if (mathRound >= 10) {
      setMathActive(false)
      setMathFeedback(`Challenge complete — ${score}/10 correct answers.`)
      recordBrainResult('Number Sprint',score,10)
    } else {
      setMathRound(round => round + 1)
      setMathA(Math.floor(Math.random() * 12) + 2)
      setMathB(Math.floor(Math.random() * 9) + 2)
      setMathFeedback(correct ? 'Correct! Keep the momentum.' : `Not quite — the answer was ${mathA * mathB}. Next one!`)
    }
    setMathAnswer('')
  }
  function chooseGrammarAnswer(index: number) {
    if (grammarChoice !== null || grammarDone) return
    setGrammarChoice(index)
    if (index === grammarQuestions[grammarIndex].answer) setGrammarScore(score => score + 1)
  }
  function nextGrammarQuestion() {
    if (grammarIndex >= grammarQuestions.length - 1) { setGrammarDone(true); recordBrainResult('Grammar Quest',grammarScore,grammarQuestions.length) }
    else { setGrammarIndex(index => index + 1); setGrammarChoice(null) }
  }
  function resetGrammarGame() {
    setGrammarIndex(0); setGrammarScore(0); setGrammarChoice(null); setGrammarDone(false)
  }
  function submitBakeryWord() {
    const word = bakeryWord.toUpperCase().trim()
    if (word.length < 3 || bakeryFound.includes(word)) return
    if (bakeryWords.includes(word)) { const next=[...bakeryFound,word]; setBakeryFound(next); speakGameLine('Nice find! You discovered ' + word + '.'); if(next.length===bakeryWords.length){recordBrainResult('Word Bakery',bakeryWords.length,bakeryWords.length);speakGameLine('All words found. Brilliant vocabulary work!')} } else speakGameLine('That word is not on the list. Try another combination.')
    setBakeryWord('')
  }
  function submitSpellingRound() {
    if (!spellingAnswer.trim() || spellingDone) return
    const correct=spellingAnswer.trim().toUpperCase()===spellingRounds[spellingIndex].word
    if(correct) { setSpellingScore(score=>score+1); speakGameLine('Correct spelling. Excellent work!') } else speakGameLine('Not quite. The correct spelling is ' + spellingRounds[spellingIndex].word + '.')
    setSpellingFeedback(correct?'Correct spelling!':`Correct answer: ${spellingRounds[spellingIndex].word}`)
    if(spellingIndex===spellingRounds.length-1) { setSpellingDone(true); recordBrainResult('Spelling Showdown',spellingScore+(correct?1:0),spellingRounds.length) }
    else setSpellingIndex(index=>index+1)
    setSpellingAnswer('')
  }
  function resetSpellingGame() { setSpellingIndex(0);setSpellingAnswer('');setSpellingScore(0);setSpellingDone(false);setSpellingFeedback('Read the clue and spell the word.') }
  function submitScramble() {
    const correct=scrambleAnswer.trim().toUpperCase()===scrambleRounds[scrambleIndex].word
    if(!correct){setScrambleFeedback('Not quite. Rearrange the letters and try again.');speakGameLine('Not quite. Give those letters another look.');return}
    speakGameLine('Word solved! Great thinking.');
    const score=scrambleScore+1;setScrambleScore(score);setScrambleFeedback('Correct! Great word solving.')
    if(scrambleIndex<scrambleRounds.length-1){setScrambleIndex(index=>index+1);setScrambleAnswer('')}
    else { setScrambleFeedback(`Puzzle set complete — ${score}/${scrambleRounds.length}!`); recordBrainResult('Word Scramble',score,scrambleRounds.length); speakGameLine('Puzzle set complete. You solved all five words!') }
  }
  function resetScrambleGame(){setScrambleIndex(0);setScrambleAnswer('');setScrambleScore(0);setScrambleFeedback('Rearrange the letters to reveal the word.')}
  function startSnakeGame() {
    setSnakeBody([{x:5,y:6},{x:4,y:6},{x:3,y:6}]);setSnakeFood({x:8,y:6})
    setSnakeDirection({x:1,y:0});setSnakeScore(0);setSnakeOver(false);setSnakeActive(true)
  }
  function steerSnake(x:number,y:number) {
    if (x===-snakeDirection.x && y===-snakeDirection.y) return
    setSnakeDirection({x,y})
  }
  useEffect(() => {
    if(!snakeActive) return
    const timer=window.setTimeout(()=>{
      const head={x:snakeBody[0].x+snakeDirection.x,y:snakeBody[0].y+snakeDirection.y}
      const eating=head.x===snakeFood.x && head.y===snakeFood.y
      const bodyToCheck=eating?snakeBody:snakeBody.slice(0,-1)
      if(head.x<0||head.x>=12||head.y<0||head.y>=12||bodyToCheck.some(part=>part.x===head.x&&part.y===head.y)){
        recordBrainResult('Snake Classic',snakeScore,10); speakGameLine('Snake run over. You collected ' + snakeScore + ' food items.'); setSnakeActive(false);setSnakeOver(true);return
      }
      const next=[head,...snakeBody]
      if(eating){
        speakGameLine('Food collected! Keep growing.');
        setSnakeScore(score=>score+1)
        let food={x:Math.floor(Math.random()*12),y:Math.floor(Math.random()*12)}
        while(next.some(part=>part.x===food.x&&part.y===food.y)) food={x:Math.floor(Math.random()*12),y:Math.floor(Math.random()*12)}
        setSnakeFood(food)
      } else next.pop()
      setSnakeBody(next)
    },180)
    return ()=>window.clearTimeout(timer)
  },[snakeActive,snakeBody,snakeDirection,snakeFood])

  useEffect(()=>{if(memoryMatched.length===16)recordBrainResult('Memory Match',8,8)},[memoryMatched.length])
  function flipMemoryCard(id:number) {
    if(memoryFlips.length===2 || memoryFlips.includes(id) || memoryMatched.includes(id)) return
    const next=[...memoryFlips,id]
    setMemoryFlips(next)
    if(next.length===2) setMemoryMoves(moves=>moves+1)
  }
  function resetMemoryGame() {
    setMemoryCards(memorySymbols.flatMap((symbol,pair)=>[{id:pair*2,pair,symbol},{id:pair*2+1,pair,symbol}]).sort(()=>Math.random()-.5))
    setMemoryFlips([]);setMemoryMatched([]);setMemoryMoves(0)
  }
  useEffect(()=>{
    if(memoryFlips.length!==2) return
    const first=memoryCards.find(card=>card.id===memoryFlips[0])
    const second=memoryCards.find(card=>card.id===memoryFlips[1])
    const matched=!!first && !!second && first.pair===second.pair
    const timer=window.setTimeout(()=>{
      if(matched) { setMemoryMatched(old=>[...old,...memoryFlips]); speakGameLine('Match found! Your memory is on fire.') }
      else speakGameLine('No match this time. Remember those positions.');
      setMemoryFlips([])
    },matched?450:850)
    return ()=>window.clearTimeout(timer)
  },[memoryFlips,memoryCards])
  function getConnectOutcome(board:Array<'R'|'Y'|''>,row:number,col:number,disc:'R'|'Y') {
    const directions=[[0,1],[1,0],[1,1],[1,-1]]
    return directions.some(([dr,dc])=>{let count=1;for(const sign of [-1,1]){let r=row+dr*sign,c=col+dc*sign;while(r>=0&&r<6&&c>=0&&c<7&&board[r*7+c]===disc){count++;r+=dr*sign;c+=dc*sign}}return count>=4})
  }
  function simulateConnectDrop(board:Array<'R'|'Y'|''>,column:number,disc:'R'|'Y') {
    const next=[...board];let row=-1
    for(let r=5;r>=0;r--)if(!next[r*7+column]){row=r;break}
    if(row<0)return null
    next[row*7+column]=disc
    return {board:next,row,win:getConnectOutcome(next,row,column,disc)}
  }
  function evaluateConnectBoard(board:Array<'R'|'Y'|''>) {
    const windows:number[][]=[]
    for(let r=0;r<6;r++)for(let c=0;c<7;c++){
      if(c<=3)windows.push([0,1,2,3].map(k=>r*7+c+k))
      if(r<=2)windows.push([0,1,2,3].map(k=>(r+k)*7+c))
      if(r<=2&&c<=3)windows.push([0,1,2,3].map(k=>(r+k)*7+c+k))
      if(r<=2&&c>=3)windows.push([0,1,2,3].map(k=>(r+k)*7+c-k))
    }
    let score=0
    windows.forEach(window=>{
      const yellow=window.filter(index=>board[index]==='Y').length
      const red=window.filter(index=>board[index]==='R').length
      if(yellow&&red)return
      if(yellow===4)score+=100000
      else if(yellow===3)score+=90
      else if(yellow===2)score+=12
      if(red===4)score-=100000
      else if(red===3)score-=110
      else if(red===2)score-=10
    })
    for(let row=0;row<6;row++)if(board[row*7+3]==='Y')score+=4
    return score
  }
  function connectSearch(board:Array<'R'|'Y'|''>,depth:number,alpha:number,beta:number,maximizing:boolean):number{
    const score=evaluateConnectBoard(board)
    if(depth===0||Math.abs(score)>=100000||board.every(Boolean))return score
    const options=[3,2,4,1,5,0,6].filter(col=>!!simulateConnectDrop(board,col,maximizing?'Y':'R'))
    if(maximizing){
      let value=-Infinity
      for(const col of options){const move=simulateConnectDrop(board,col,'Y');if(!move)continue;value=Math.max(value,move.win?100000+depth:connectSearch(move.board,depth-1,alpha,beta,false));alpha=Math.max(alpha,value);if(alpha>=beta)break}
      return value
    }
    let value=Infinity
    for(const col of options){const move=simulateConnectDrop(board,col,'R');if(!move)continue;value=Math.min(value,move.win?-100000-depth:connectSearch(move.board,depth-1,alpha,beta,true));beta=Math.min(beta,value);if(alpha>=beta)break}
    return value
  }
  function chooseConnectMove(board:Array<'R'|'Y'|''>) {
    const valid=[3,2,4,1,5,0,6].filter(col=>!!simulateConnectDrop(board,col,'Y'))
    if(!valid.length)return -1
    if(connectDifficulty==='hard'){
      let best=valid[0],bestScore=-Infinity
      for(const col of valid){const move=simulateConnectDrop(board,col,'Y');if(!move)continue;const score=move.win?100000:connectSearch(move.board,4,-Infinity,Infinity,false);if(score>bestScore){bestScore=score;best=col}}
      return best
    }
    if(connectDifficulty==='medium') {
      const winning=valid.find(col=>simulateConnectDrop(board,col,'Y')?.win)
      if(winning!==undefined)return winning
      const blocking=valid.find(col=>simulateConnectDrop(board,col,'R')?.win)
      if(blocking!==undefined)return blocking
    }
    return valid[Math.floor(Math.random()*valid.length)]
  }
  function dropConnectDisc(column:number) {
    if(connectWinner||(connectMode==='computer'&&connectTurn==='Y'))return
    const move=simulateConnectDrop(connectBoard,column,connectTurn)
    if(!move)return
    setConnectBoard(move.board)
    if(move.win){setConnectWinner(connectTurn);if(connectTurn==='R')speakGameLine('Four in a row! You win!');}
    else if(move.board.every(Boolean))setConnectWinner('draw')
    else setConnectTurn(connectTurn==='R'?'Y':'R')
  }
  useEffect(()=>{
    if(connectMode!=='computer'||connectTurn!=='Y'||connectWinner)return
    const timer=window.setTimeout(()=>{
      const column=chooseConnectMove(connectBoard)
      if(column<0)return
      const move=simulateConnectDrop(connectBoard,column,'Y')
      if(!move)return
      setConnectBoard(move.board)
      if(move.win){setConnectWinner('Y');speakGameLine('Connect four! Computer takes the win.')}
      else if(move.board.every(Boolean))setConnectWinner('draw')
      else setConnectTurn('R')
    },500)
    return()=>window.clearTimeout(timer)
  },[connectMode,connectTurn,connectBoard,connectWinner,connectDifficulty])

  function resetConnectFour(){setConnectBoard(Array(42).fill(''));setConnectTurn('R');setConnectWinner(null)}
  function takePenalty(){
    if(penaltyDone||penaltyKeeper!==null) return
    const keeper=Math.floor(Math.random()*3)
    setPenaltyKeeper(keeper)
    if(keeper===penaltyAim) { setPenaltySaves(value=>value+1); speakGameLine('Saved by the keeper! What a stop.') }
    else { setPenaltyScore(value=>value+1); speakGameLine('Goal! What a finish.') }
    window.setTimeout(()=>{
      setPenaltyKeeper(null)
      setPenaltyRound(round=>{if(round>=4){setPenaltyDone(true);speakGameLine('Shootout complete. Final score: ' + penaltyScore + ' goals and ' + penaltySaves + ' saves.');return round+1}return round+1})
      setPenaltyAim(Math.floor(Math.random()*3))
    },900)
  }
  function resetPenalty(){setPenaltyRound(0);setPenaltyScore(0);setPenaltySaves(0);setPenaltyAim(1);setPenaltyKeeper(null);setPenaltyDone(false)}
  function startActionDash() {
    setActionLane(1); actionLaneRef.current = 1
    setActionHazard(Math.floor(Math.random() * 3))
    setActionScore(0); setActionOver(false); setActionActive(true)
  }
  function moveActionLane(lane: number) {
    if (!actionActive) return
    actionLaneRef.current = lane
    setActionLane(lane)
  }
  useEffect(() => {
    if (!actionActive) return
    actionTimer.current = window.setInterval(() => {
      const nextHazard = Math.floor(Math.random() * 3)
      setActionHazard(nextHazard)
      if (nextHazard === actionLaneRef.current) {
        setActionActive(false); setActionOver(true)
      } else setActionScore(score => score + 1)
    }, 850)
    return () => { if (actionTimer.current) window.clearInterval(actionTimer.current) }
  }, [actionActive])
  function startPatternGame() {
    setGameSequence([Math.floor(Math.random() * 16)]); setGameInput([]); setGameLevel(1); setGameStatus('showing')
  }
  function tapPatternCell(index: number) {
    if (gameStatus !== 'playing') return
    const next = [...gameInput, index]
    setGameInput(next)
    if (gameSequence[next.length - 1] !== index) { recordBrainResult('Pattern Rush',Math.max(0,gameSequence.length-1),Math.max(1,gameSequence.length)); setGameStatus('over'); return }
    if (next.length === gameSequence.length) {
      const score = gameSequence.length
      if (score > gameBest) { setGameBest(score); localStorage.setItem('adeverse-pattern-best', String(score)) }
      setGameInput([]); setGameSequence(old => [...old, Math.floor(Math.random() * 16)])
      setGameLevel(old => old + 1); setGameStatus('showing')
    }
  }

  return <div className="entertainment-overlay" role="dialog" aria-modal="true" aria-label="Entertainment and Recreation">
    <section className="entertainment-shell">
      <header className="entertainment-header">
        <button className="ent-back" onClick={onClose} aria-label="Back to ADEVERSE"><ArrowLeft size={18}/></button>
        <div className="ent-brand"><span className="ent-brand-icon"><Gamepad2 size={20}/></span><div><strong>ENTERTAINMENT & RECREATION</strong><small>PLAY · CREATE · DISCOVER · UNWIND</small></div></div>
        <button className="ent-close" onClick={onClose} aria-label="Close"><X size={19}/></button>
      </header>
      <div className="ent-body">
        <aside className="ent-sidebar">
          <span className="ent-side-label">YOUR ENTERTAINMENT</span>
          <button className={!activeGame && section==='home'?'selected':''} onClick={()=>openSection('home')}><Compass size={17}/>Overview</button>
          {facilities.map(item => <button key={item.id} className={!activeGame && section===item.id?'selected':''} onClick={()=>openSection(item.id)}><item.icon size={17}/>{item.label}</button>)}
          <div className="ent-side-note"><Sparkles size={15}/><span>Unity is ADEVERSE's official interactive game engine.</span></div>
        </aside>
        <main className="ent-main">\n          <style>{'.ent-playable-card,.ent-brain-awards,.ent-section-title,.ent-quick-games,.ent-expanded-games,.ent-category-grid{display:none!important}'}</style>
          <div className="ent-game-voice" role="region" aria-label="Game voice commentator">
            <div><span className="ent-voice-pulse">●</span><strong>Game Voice Commentator</strong><small>{gameVoiceStatus} · Spoken game tips and reactions</small></div>
            <button type="button" className={gameVoiceEnabled ? 'active' : ''} onClick={toggleGameVoice}>{gameVoiceEnabled ? '🔊 Voice on' : '🔇 Turn voice on'}</button>
            {gameVoiceEnabled && <><label className="ent-voice-style">Style <select value={commentatorStyle} onChange={event => { const value = event.target.value as 'hype' | 'coach' | 'calm'; setCommentatorStyle(value); try { localStorage.setItem('adeverse-commentator-style', value) } catch {} }}><option value="hype">Hype commentator</option><option value="coach">Classic coach</option><option value="calm">Calm strategist</option></select></label><button type="button" className="ent-voice-test" onClick={() => speakGameLine('Welcome to the ADEVERSE game arena. I will cheer you on and react as you play.')}>Test voice</button></>}
          </div>
          {activeGame && <GameExperience name={activeGame} onBack={()=>setActiveGame(null)} onSpeak={speakGameLine}/>}
          {!activeGame && section==='home' && <>
            <div className="ent-hero"><div className="ent-hero-copy"><span className="ent-kicker">YOUR WORLD OF PLAY</span><h1>Make room for<br/><em>the fun stuff.</em></h1><p>Discover games, enjoy your music and videos, and bring your own game ideas to life.</p><button onClick={()=>openSection('games')}>Explore the Game Library <ArrowLeft size={15}/></button></div><div className="ent-hero-art"><div className="ent-orbit ent-orbit-one"/><div className="ent-orbit ent-orbit-two"/><div className="ent-orbit-core"><Gamepad2 size={55}/></div><span className="ent-float ent-float-a"><Music2/></span><span className="ent-float ent-float-b"><Video/></span><span className="ent-float ent-float-c"><Trophy/></span></div></div>
            <div className="ent-section-title"><div><span>EXPLORE</span><h2>Your entertainment spaces</h2></div><small>10 SPACES</small></div>
            <div className="ent-facility-grid">{facilities.map(item=><button key={item.id} className="ent-facility-card" onClick={()=>openSection(item.id)}><span><item.icon size={20}/></span><strong>{item.label}</strong><p>{item.description}</p><b>Open space ↗</b></button>)}</div>
            <div className="ent-engine-note"><Gamepad2 size={20}/><div><strong>Built for games. Designed for creators.</strong><p>Game creation is organised here; Unity remains the native engine for building and exporting interactive games.</p></div></div>
          </>}
          {!activeGame && section==='roadmap' && <GameRoadmapCentre/>}
          {!activeGame && section==='games' && <div className={'ent-library-view '+(focusedGame?'is-focused':'')} data-focused-game={focusedGame||''}>{focusedGame&&<div className="ent-focused-toolbar"><button onClick={()=>setFocusedGame(null)}><ArrowLeft size={17}/> All games</button><span>GAME SESSION · {focusedGame.toUpperCase()}</span><button onClick={()=>toggleFavourite(focusedGame)}>{favourites.includes(focusedGame)?'★ Saved':'☆ Save game'}</button></div>}<div className="ent-page-heading"><span>DISCOVER & PLAY</span><h1>{focusedGame||'Game Library'}</h1><p>{focusedGame?'Your selected game is isolated in its own play space. Use All games to return to the launcher.':'Jump straight into a game. Use categories, search, favourites or your recent games — no long catalogue hunt.'}</p></div><label className="ent-search"><Search size={17}/><input value={categoryQuery} onChange={e=>setCategoryQuery(e.target.value)} placeholder="Search games and categories..."/></label>{!focusedGame&&<><div className="ent-library-tools"><div>{['All','Favourites'].map(filter=><button key={filter} className={gameFilter===filter?'active':''} onClick={()=>setGameFilter(filter)}>{filter}</button>)}</div><span>{visibleGames.length} titles · {favourites.length} favourites</span></div><div className="ent-genre-shortcuts">{libraryGenres.map(genre=><button key={genre} className={selectedGenre===genre?'active':''} onClick={()=>setSelectedGenre(genre)}>{genre}</button>)}</div>{recentGames.length>0&&<section className="ent-recent-games"><div><span>YOUR LAST SESSIONS</span><strong>Recently played</strong></div><div>{recentGames.slice(0,5).map(name=><button key={name} onClick={()=>launchGame(name)}>{gameIcons[name]||'🎮'} {name}</button>)}</div></section>}</>}<div className="ent-game-catalogue" aria-label="Quick launch games">{(focusedGame?playableGames.filter(name=>name===focusedGame):visibleGames).map(name=><article key={name} className="ent-game-launcher"><button className="ent-game-launch" onClick={()=>launchGame(name)} aria-label={`Open ${name}`}><span className="ent-game-launch-icon">{gameIcons[name]||'🎮'}</span><strong>{name}</strong><small>OPEN GAME</small></button><button className="ent-game-favourite" onClick={()=>toggleFavourite(name)} aria-label={favourites.includes(name)?'Remove favourite':'Add favourite'}>{favourites.includes(name)?'★':'☆'}</button></article>)}</div><section className="ent-playable-card" data-game-card="Pattern Rush" data-focused-game-card={focusedGame==='Pattern Rush'}><div><span className="ent-kicker">PLAY NOW · FIRST ARCADE RELEASE</span><h2>Pattern Rush</h2><details className="ent-how-to"><summary>How to play</summary><p>Press Start. Watch the tiles light up, then tap them in the exact same order. Each successful round adds another tile. One wrong tap ends the run.</p></details><p>Watch the sequence, then repeat it. Each round adds one more tile. How far can your memory take you?</p><div className="ent-game-stats"><span>LEVEL <b>{gameLevel}</b></span><span>PERSONAL BEST <b>{gameBest} levels</b></span><span>STATUS <b>{gameStatus==='showing'?'WATCH':gameStatus==='playing'?'YOUR TURN':gameStatus==='over'?'GAME OVER':'READY'}</b></span></div></div><div className="ent-pattern-board">{Array.from({length:16},(_,index)=><button key={index} disabled={gameStatus!=='playing'} className={gameStatus==='showing' && highlightIndex===index?'lit':''} onClick={()=>tapPatternCell(index)} aria-label="Pattern tile"/>)}</div><div className="ent-game-controls"><button className="ent-primary" onClick={startPatternGame}>{gameStatus==='idle'?'Start game':gameStatus==='over'?'Play again':'Restart game'}</button><span>{gameStatus==='showing'?'Memorise the highlighted tile…':gameStatus==='playing'?'Repeat the sequence in order.':gameStatus==='over'?'You reached level '+Math.max(1,gameLevel-1)+'. Every completed sequence unlocks the next level.':'A quick brain-training arcade game.'}</span></div></section>
            <section className="ent-brain-awards"><div className="ent-brain-awards-head"><div><span className="ent-kicker">THINK · LEARN · ACHIEVE</span><h2>Brain Challenge Achievements</h2><p>Complete eligible learning and memory games. Earn a certificate when your best recorded result reaches 70% or higher.</p></div><div className="ent-brain-awards-count"><strong>{certifiedGames.length}</strong><span>CERTIFICATES</span></div></div><div className="ent-brain-progress">{['Pattern Rush','Number Sprint','Grammar Quest','Word Bakery','Spelling Showdown','Word Scramble','Memory Match','Snake Classic'].map(name=>{const result=brainResults[name];const passed=!!result&&result.max>0&&result.score/result.max>=0.7;return <article key={name}><span className={passed?'earned':'pending'}>{passed?'✓':'○'}</span><div><strong>{name}</strong><small>{result?'Best result: '+result.score+'/'+result.max+' · '+Math.round(result.score/result.max*100)+'%':'Not completed yet'}</small></div>{passed&&<button onClick={()=>setCertificateGame(name)}>View certificate</button>}</article>})}</div>{certificateGame&&<div className="ent-certificate-print"><div className="ent-certificate-frame"><span>ADEVERSE · ENTERTAINMENT & RECREATION</span><h1>Certificate of Achievement</h1><p>This certifies that the player has successfully completed the</p><h2>{certificateGame}</h2><p>Brain Challenge</p><strong>{brainResults[certificateGame]?.score} / {brainResults[certificateGame]?.max} · {Math.round((brainResults[certificateGame]?.score||0)/(brainResults[certificateGame]?.max||1)*100)}%</strong><small>Personal achievement record · {new Date(brainResults[certificateGame]?.completedAt||Date.now()).toLocaleDateString()}</small><button onClick={()=>window.print()}>Print / Save as PDF</button><button onClick={()=>setCertificateGame(null)}>Close</button></div></div>}</section><div className="ent-section-title"><div><span>MORE GAMES · PLAY NOW</span><h2>Quick-play arcade</h2></div><small>26 PLAYABLE TITLES</small></div>
            <div className="ent-quick-games"><article className="ent-quick-game" data-game-card="Tic-Tac-Toe" data-focused-game-card={focusedGame==='Tic-Tac-Toe'}>
              <div className="ent-quick-game-top"><span className="ent-quick-icon">✕</span><span>STRATEGY · 2 PLAYERS</span></div>
              <h3>Tic-Tac-Toe</h3><div className="ent-ai-controls"><label>Mode <select value={ticMode} onChange={event=>{setTicMode(event.target.value as 'local'|'computer');resetTicTacToe()}}><option value="local">2 players</option><option value="computer">Play vs computer</option></select></label>{ticMode==='computer'&&<label>Difficulty <select value={ticDifficulty} onChange={event=>setTicDifficulty(event.target.value as 'easy'|'medium'|'hard')}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>}</div><details className="ent-how-to"><summary>How to play</summary><p>Choose two-player mode or challenge the computer. Player X starts. Tap empty squares and make a line of three marks horizontally, vertically or diagonally.</p></details><p>A classic strategy duel. Take turns, line up three marks and claim the board.</p>
              <div className="ent-tic-board">{ticBoard.map((mark,index)=><button key={index} onClick={()=>playTicTacToe(index)} disabled={!!mark || !!ticResult} aria-label={`Square ${index+1}: ${mark || 'empty'}`}>{mark}</button>)}</div>
              <div className="ent-quick-game-footer"><strong>{ticResult ? ticResult==='draw' ? 'It is a draw!' : `${ticResult} wins the round!` : ticMode==='computer'&&ticTurn==='O'?'Computer is thinking…':ticMode==='computer'?'Your turn (X)':`Player ${ticTurn} — your turn`}</strong><button onClick={resetTicTacToe}>New round</button></div>
            </article>
            <article className="ent-quick-game ent-number-game" data-game-card="Number Sprint" data-focused-game-card={focusedGame==='Number Sprint'}>
              <div className="ent-quick-game-top"><span className="ent-quick-icon">×</span><span>ARITHMETIC · SOLO CHALLENGE</span></div>
              <h3>Number Sprint</h3><details className="ent-how-to"><summary>How to play</summary><p>Tap Start, solve each multiplication question and enter your answer. Complete all 10 questions; each correct answer earns one point.</p></details><p>Ten multiplication questions. Work through them and see how sharp your mental maths is.</p>
              <div className="ent-number-question"><span>QUESTION {mathActive ? mathRound : mathRound || 0} / 10</span><strong>{mathActive ? `${mathA} × ${mathB}` : 'Ready?'}</strong><small>Score: {mathScore}/10</small></div>
              <form className="ent-number-form" onSubmit={submitNumberSprint}><input aria-label="Your answer" type="number" inputMode="numeric" value={mathAnswer} onChange={e=>setMathAnswer(e.target.value)} placeholder="Your answer" disabled={!mathActive} /><button className="ent-primary" type="submit" disabled={!mathActive || !mathAnswer.trim()}>Submit</button><button type="button" onClick={startNumberSprint}> {mathActive ? 'Restart' : 'Start'} </button></form>
              <div className="ent-quick-game-footer"><strong>{mathFeedback}</strong></div>
            </article></div>
            <div className="ent-section-title"><div><span>LEARN · CREATE · REACT</span><h2>New game worlds</h2></div><small>LEARNING & ARCADE</small></div>
            <div className="ent-expanded-games">
              <article className="ent-quick-game ent-grammar-game" data-game-card="Grammar Quest" data-focused-game-card={focusedGame==='Grammar Quest'}>
                <div className="ent-quick-game-top"><span className="ent-quick-icon">Aa</span><span>LANGUAGE · LEARNING GAME</span></div>
                <h3>Grammar Quest</h3><details className="ent-how-to"><summary>How to play</summary><p>Read each question and tap the option you believe is correct. Read the explanation, then tap Next question until the mission ends.</p></details><p>Build stronger English through quick grammar missions, sentence choices and instant explanations.</p>
                {grammarDone ? <div className="ent-game-complete"><strong>Mission complete!</strong><span>Your score: {grammarScore}/{grammarQuestions.length}</span><button onClick={resetGrammarGame}>Play again</button></div> : <>
                  <div className="ent-grammar-progress">MISSION {grammarIndex+1} OF {grammarQuestions.length} · SCORE {grammarScore}</div>
                  <strong className="ent-grammar-prompt">{grammarQuestions[grammarIndex].prompt}</strong>
                  <div className="ent-grammar-options">{grammarQuestions[grammarIndex].options.map((option,index)=><button key={option} className={grammarChoice===index ? (index===grammarQuestions[grammarIndex].answer?'correct':'incorrect') : ''} disabled={grammarChoice!==null} onClick={()=>chooseGrammarAnswer(index)}>{option}</button>)}</div>
                  {grammarChoice!==null && <div className="ent-grammar-feedback"><strong>{grammarChoice===grammarQuestions[grammarIndex].answer?'Correct!':'Not quite.'}</strong> {grammarQuestions[grammarIndex].note}<button onClick={nextGrammarQuestion}>{grammarIndex===grammarQuestions.length-1?'See results':'Next question'}</button></div>}
                </>}
              </article>
              <article className="ent-quick-game ent-bakery-game" data-game-card="Word Bakery" data-focused-game-card={focusedGame==='Word Bakery'}>
                <div className="ent-quick-game-top"><span className="ent-quick-icon">🍪</span><span>WORD PUZZLE · WORD BAKERY</span></div>
                <h3>Word Bakery</h3><details className="ent-how-to"><summary>How to play</summary><p>Tap letter tiles to build a word, or type it in the box. Use each letter only once per word. Submit words of at least three letters and find as many valid words as possible.</p></details><p>Connect the letter tiles to bake hidden words. Find as many words as you can from the six letters.</p>
                <div className="ent-bakery-counter"><strong>{bakeryFound.length}</strong><span>WORDS BAKED</span><small>{bakeryWords.length} possible words</small></div>
                <div className="ent-bakery-letters">{bakeryLetters.map((letter,index)=><button key={index} onClick={()=>setBakeryWord(word=>word+letter)}>{letter}</button>)}</div>
                <div className="ent-bakery-entry"><input value={bakeryWord} onChange={e=>setBakeryWord(e.target.value.toUpperCase().replace(/[^A-Z]/g,''))} onKeyDown={e=>{if(e.key==='Enter')submitBakeryWord()}} placeholder="Type a word..." aria-label="Word Bakery answer"/><button onClick={submitBakeryWord}>Bake word</button><button onClick={()=>setBakeryWord('')}>Clear</button></div>
                <div className="ent-bakery-found">{bakeryFound.length ? bakeryFound.map(word=><span key={word}>{word}</span>) : 'Your baked words will appear here.'}</div>
                <small className="ent-bakery-hint">Hint: use each available letter no more than once per word. {bakeryFound.includes('PLANET')?'You found the full word!':''}</small>
              </article>
              <article className="ent-quick-game ent-action-game" data-game-card="Neon Lane Dash" data-focused-game-card={focusedGame==='Neon Lane Dash'}>
                <div className="ent-quick-game-top"><span className="ent-quick-icon">⚡</span><span>ARCADE ACTION · REFLEX</span></div>
                <h3>Neon Lane Dash</h3><details className="ent-how-to"><summary>How to play</summary><p>Tap Start run. Move between the three lanes using the controls or tap a lane. Avoid incoming hazards; every safe pass increases your score.</p></details><p>Dodge incoming hazards by switching lanes. Survive as long as possible and chase your high score.</p>
                <div className="ent-action-hud"><span>SCORE <strong>{actionScore}</strong></span><span>{actionOver?'CRASHED':actionActive?'RUNNING':'READY'}</span></div>
                <div className="ent-action-track">{[0,1,2].map(lane=><button key={lane} className={`ent-action-lane ${actionLane===lane?'player':''} ${actionHazard===lane && actionActive?'hazard':''}`} onClick={()=>moveActionLane(lane)} aria-label={`Move to lane ${lane+1}`}>{actionHazard===lane && actionActive?'▲':actionLane===lane?'◆':''}</button>)}</div>
                <div className="ent-action-controls"><button onClick={()=>moveActionLane(Math.max(0,actionLane-1))} disabled={!actionActive}>← Left</button><button onClick={startActionDash}>{actionOver?'Run again':'Start run'}</button><button onClick={()=>moveActionLane(Math.min(2,actionLane+1))} disabled={!actionActive}>Right →</button></div>
                <small className="ent-action-hint">{actionOver?'You hit a hazard. Try changing lanes sooner.':actionActive?'Use the lane buttons or tap a lane to dodge.':'Tap Start run, then dodge the warning tiles.'}</small>
              </article>
            </div>
            <div className="ent-section-title"><div><span>CLASSIC COMPETITION</span><h2>Strategy & sports challenges</h2></div><small>STRATEGY & SPORTS</small></div>
            <div className="ent-expanded-games">
              <article className="ent-quick-game ent-checkers-game" data-game-card="Checkers" data-focused-game-card={focusedGame==='Checkers'}><div className="ent-quick-game-top"><span className="ent-quick-icon">♟</span><span>BOARD STRATEGY · LOCAL OR CPU</span></div><h3>Checkers</h3><div className="ent-ai-controls"><label>Mode <select value={checkersMode} onChange={event=>{setCheckersMode(event.target.value as 'local'|'computer');resetCheckers()}}><option value="local">2 players</option><option value="computer">Play vs computer</option></select></label>{checkersMode==='computer'&&<label>Difficulty <select value={checkersDifficulty} onChange={event=>setCheckersDifficulty(event.target.value as 'easy'|'medium'|'hard')}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>}</div><details className="ent-how-to"><summary>How to play</summary><p>Choose two-player mode or play solo against the computer. Red moves first. Tap a Red piece, then a legal diagonal square. Jump over an opponent to capture it; reach the far edge to become a king. In CPU mode, you control Red and the computer controls Black. Easy chooses a random move; Medium prefers captures; Hard prioritises captures, king promotion and positional progress. This simplified version does not yet enforce mandatory or chained captures.</p></details><p>Capture opposing pieces, protect your pieces and crown kings. {checkersMode==='computer'?'You play Red against the computer.':'Local two-player match.'}</p><div className="ent-connect-status">{checkersWinner ? checkersWinner+' wins!' : checkersMode==='computer'&&checkersTurn==='B'?'Computer is thinking…':checkersMode==='computer'?'Your turn (Red)':(checkersTurn==='R'?'Red':'Black')+' player turn'}</div><div className="ent-checkers-board">{checkersBoard.map((piece,index)=><button key={index} className={((Math.floor(index/8)+index%8)%2?'dark':'light')+(checkersSelected===index?' selected':'')} onClick={()=>moveChecker(index)} disabled={!!checkersWinner||(checkersMode==='computer'&&checkersTurn==='B')}>{piece?<span className={'checker-piece '+(piece[0]==='R'?'red':'black')}>{piece.endsWith('K')?'♛':''}</span>:null}</button>)}</div><button className="ent-primary" onClick={resetCheckers}>New match</button></article>
              <article className="ent-quick-game ent-connect-game" data-game-card="Connect Four" data-focused-game-card={focusedGame==='Connect Four'}><div className="ent-quick-game-top"><span className="ent-quick-icon">🔴</span><span>BOARD STRATEGY · LOCAL OR CPU</span></div><h3>Connect Four</h3><div className="ent-ai-controls"><label>Mode <select value={connectMode} onChange={event=>{setConnectMode(event.target.value as 'local'|'computer');resetConnectFour()}}><option value="local">2 players</option><option value="computer">Play vs computer</option></select></label>{connectMode==='computer'&&<label>Difficulty <select value={connectDifficulty} onChange={event=>setConnectDifficulty(event.target.value as 'easy'|'medium'|'hard')}><option value="easy">Easy</option><option value="medium">Medium</option><option value="hard">Hard</option></select></label>}</div><details className="ent-how-to"><summary>How to play</summary><p>Choose local two-player mode or play against the computer. Tap a column arrow to drop a disc. Connect four horizontally, vertically or diagonally. Easy plays casually; Medium takes immediate wins and blocks; Hard searches four moves ahead with minimax and alpha-beta pruning.</p></details><p>Drop discs into the columns. Connect four horizontally, vertically or diagonally before your opponent.</p><div className="ent-connect-status">{connectWinner?(connectWinner==='draw'?'Board full — draw!':`${connectWinner==='R'?'Red':'Yellow'} wins!`):connectMode==='computer'&&connectTurn==='Y'?'Computer is thinking…':connectMode==='computer'?'Your turn (Red)':`${connectTurn==='R'?'Red':'Yellow'} player's turn`}</div><div className="ent-connect-board">{Array.from({length:7},(_,col)=><button key={col} className="ent-connect-drop" onClick={()=>dropConnectDisc(col)} disabled={!!connectWinner||(connectMode==='computer'&&connectTurn==='Y')||connectBoard[col]!==''&&connectBoard[col+7]!==''&&connectBoard[col+14]!==''&&connectBoard[col+21]!==''&&connectBoard[col+28]!==''&&connectBoard[col+35]!==''}>↓</button>)}{connectBoard.map((disc,index)=><span key={index} className={`ent-connect-cell ${disc==='R'?'red':disc==='Y'?'yellow':''}`}/>)}</div><button className="ent-primary" onClick={resetConnectFour}>New match</button></article>
              <article className="ent-quick-game ent-penalty-game" data-game-card="Penalty Shootout" data-focused-game-card={focusedGame==='Penalty Shootout'}><div className="ent-quick-game-top"><span className="ent-quick-icon">⚽</span><span>SPORTS · PENALTY SHOOTOUT</span></div><h3>Penalty Shootout</h3><details className="ent-how-to"><summary>How to play</summary><p>Choose LEFT, CENTRE or RIGHT to aim, then tap TAKE THE SHOT. The goalkeeper chooses a direction too. Score as many goals as possible across five attempts.</p></details><p>Choose a corner and take five shots. The goalkeeper will try to read your direction.</p><div className="ent-penalty-score"><span>GOALS <strong>{penaltyScore}</strong></span><span>SAVES <strong>{penaltySaves}</strong></span><span>SHOT <strong>{Math.min(penaltyRound+1,5)}/5</strong></span></div>{penaltyDone?<div className="ent-game-complete"><strong>Shootout complete!</strong><span>You scored {penaltyScore} of 5 penalties.</span><button onClick={resetPenalty}>Play again</button></div>:<><div className="ent-penalty-goal">{['LEFT','CENTRE','RIGHT'].map((spot,index)=><button key={spot} className={`${penaltyAim===index?'aimed':''} ${penaltyKeeper===index?'keeper':''}`} onClick={()=>setPenaltyAim(index)} disabled={penaltyKeeper!==null}>{penaltyKeeper===index?'🧤':penaltyKeeper!==null&&penaltyAim===index?'⚽':'◎'}<small>{spot}</small></button>)}</div><button className="ent-primary" onClick={takePenalty} disabled={penaltyKeeper!==null}>{penaltyKeeper===null?'TAKE THE SHOT':'SHOT TAKEN'}</button><small className="ent-action-hint">{penaltyKeeper===null?'Aim left, centre or right, then shoot.':'The goalkeeper made a move!'}</small></>}</article>
            </div>
            <div className="ent-section-title"><div><span>WORD, SPELLING & VOCABULARY CHALLENGES</span><h2>Train your language skills</h2></div><small>WORD CHALLENGES</small></div>
            <div className="ent-expanded-games">
              <article className="ent-quick-game" data-game-card="Spelling Showdown" data-focused-game-card={focusedGame==='Spelling Showdown'}>
                <div className="ent-quick-game-top"><span className="ent-quick-icon">✍️</span><span>EDUCATION · SPELLING</span></div><h3>Spelling Showdown</h3><details className="ent-how-to"><summary>How to play</summary><p>Read the definition clue, type the word it describes, and tap Check. Complete all five rounds to finish the challenge.</p></details><p>Five spelling rounds. Read the clue and enter the correctly spelled word.</p>
                {spellingDone?<div className="ent-game-complete"><strong>Challenge complete!</strong><span>Final score: {spellingScore}/{spellingRounds.length}</span><button onClick={resetSpellingGame}>Play again</button></div>:<>
                  <div className="ent-grammar-progress">ROUND {spellingIndex+1} OF {spellingRounds.length} · SCORE {spellingScore}</div><strong className="ent-grammar-prompt">{spellingRounds[spellingIndex].clue}</strong>
                  <form className="ent-number-form" onSubmit={event=>{event.preventDefault();submitSpellingRound()}}><input value={spellingAnswer} onChange={event=>setSpellingAnswer(event.target.value)} placeholder="Spell the word..." aria-label="Spelling answer"/><button className="ent-primary" type="submit">Check</button></form><div className="ent-grammar-feedback">{spellingFeedback}</div>
                </>}
              </article>
              <article className="ent-quick-game" data-game-card="Word Scramble" data-focused-game-card={focusedGame==='Word Scramble'}>
                <div className="ent-quick-game-top"><span className="ent-quick-icon">🔤</span><span>WORD PUZZLE · BRAIN TRAINING</span></div><h3>Word Scramble</h3><details className="ent-how-to"><summary>How to play</summary><p>Use the clue and mixed-up letters to work out the word. Enter the correct spelling and tap Submit. Complete all five puzzles.</p></details><p>Rearrange the mixed-up letters and uncover the word that matches the clue.</p>
                <div className="ent-scramble-letters">{scrambleRounds[scrambleIndex].word.split('').reverse().join('')}</div><div className="ent-grammar-progress">PUZZLE {scrambleIndex+1} OF {scrambleRounds.length} · SCORE {scrambleScore}</div>
                <strong className="ent-grammar-prompt">{scrambleRounds[scrambleIndex].clue}</strong>
                <form className="ent-number-form" onSubmit={event=>{event.preventDefault();submitScramble()}}><input value={scrambleAnswer} onChange={event=>setScrambleAnswer(event.target.value.toUpperCase().replace(/[^A-Z]/g,''))} placeholder="Your word..." aria-label="Scrambled word answer"/><button className="ent-primary" type="submit">Submit</button><button type="button" onClick={resetScrambleGame}>Reset</button></form><div className="ent-grammar-feedback">{scrambleFeedback}</div>
              </article>
            </div>
              <article className="ent-quick-game ent-memory-game" data-game-card="Memory Match" data-focused-game-card={focusedGame==='Memory Match'}>
                <div className="ent-quick-game-top"><span className="ent-quick-icon">🧠</span><span>MEMORY · CONCENTRATION</span></div>
                <h3>Memory Match</h3><details className="ent-how-to"><summary>How to play</summary><p>Tap two hidden cards to reveal their symbols. Matching pairs stay open; otherwise remember their positions and try again. Find all eight pairs in as few moves as possible.</p></details><p>Turn over two tiles at a time, remember their positions and find all eight matching pairs.</p>
                <div className="ent-memory-hud"><span>MOVES <strong>{memoryMoves}</strong></span><span>PAIRS <strong>{memoryMatched.length/2}/8</strong></span></div>
                <div className="ent-memory-grid">{memoryCards.map(card=>{const revealed=memoryFlips.includes(card.id)||memoryMatched.includes(card.id);return <button key={card.id} className={revealed?'revealed':''} onClick={()=>flipMemoryCard(card.id)} disabled={revealed||memoryFlips.length===2} aria-label={revealed?card.symbol:'Hidden memory tile'}>{revealed?card.symbol:'?'}</button>})}</div>
                {memoryMatched.length===16?<div className="ent-grammar-feedback"><strong>All pairs found!</strong> You completed the board in {memoryMoves} moves.</div>:<small className="ent-action-hint">Find every pair using as few moves as possible.</small>}
                <button className="ent-primary" onClick={resetMemoryGame}>Shuffle &amp; restart</button>
              </article>
              <article className="ent-quick-game ent-snake-game" data-game-card="Snake Classic" data-focused-game-card={focusedGame==='Snake Classic'}>
                <div className="ent-quick-game-top"><span className="ent-quick-icon">🐍</span><span>ARCADE CLASSIC · SURVIVAL</span></div>
                <h3>Snake Classic</h3><details className="ent-how-to"><summary>How to play</summary><p>Tap Start Snake, then use the arrow controls to steer. Eat the food to grow and score. Avoid the walls and your own tail. The game ends when the snake crashes.</p></details><p>Guide the snake, collect glowing food and avoid the walls and your own tail. Each snack makes you longer.</p>
                <div className="ent-snake-hud"><span>SCORE <strong>{snakeScore}</strong></span><span>{snakeOver?'GAME OVER':snakeActive?'IN MOTION':'READY'}</span></div>
                <div className="ent-snake-board" role="img" aria-label="Snake game board">{Array.from({length:144},(_,i)=>{const x=i%12,y=Math.floor(i/12);const part=snakeBody.findIndex(cell=>cell.x===x&&cell.y===y);return <span key={i} className={part===0?'snake-head':part>0?'snake-tail':snakeFood.x===x&&snakeFood.y===y?'snake-food':''}/>})}</div>
                <div className="ent-snake-controls"><button onClick={()=>steerSnake(0,-1)} disabled={!snakeActive}>↑</button><div><button onClick={()=>steerSnake(-1,0)} disabled={!snakeActive}>←</button><button onClick={()=>steerSnake(0,1)} disabled={!snakeActive}>↓</button><button onClick={()=>steerSnake(1,0)} disabled={!snakeActive}>→</button></div></div>
                <button className="ent-primary" onClick={startSnakeGame}>{snakeOver?'Play again':snakeActive?'Restart game':'Start Snake'}</button>
                <small className="ent-action-hint">Use the directional controls. Avoid reversing directly into your tail.</small>
              </article>
            <ArcadeExpansion onSpeak={speakGameLine} focusedGame={focusedGame} />
            <SportsArcadeExpansion focusedGame={focusedGame} />
            <div className="ent-section-title"><div><span>27 GENRES</span><h2>Explore the library</h2></div><small>{filteredCategories.length} CATEGORIES</small></div><div className="ent-category-grid">{filteredCategories.map((name,index)=><article className="ent-category-card" key={name}><span className="ent-category-number">{String(index+1).padStart(2,'0')}</span><div className="ent-category-icon"><Gamepad2 size={19}/></div><strong>{name}</strong><small>Category · Library space</small><span className="ent-coming">MORE TITLES IN DEVELOPMENT</span></article>)}</div>{filteredCategories.length===0&&<p className="ent-empty">No categories match that search.</p>}{focusedGame&&<div className="ent-focused-footer"><button onClick={()=>setFocusedGame(null)}><ArrowLeft size={17}/> Return to Game Library</button><span>Scores and progress remain local to this device where supported.</span></div>}</div>}
          {!activeGame && section==='creator' && <><div className="ent-page-heading"><span>MAKE YOUR OWN EXPERIENCE</span><h1>Game Creator Studio</h1><p>Start a game concept, organise its genre and choose a 2D or 3D direction. Native scene editing and builds will run through Unity tooling.</p></div><div className="ent-creator-layout"><form className="ent-create-form" onSubmit={createProject}><div className="ent-form-title"><FolderPlus size={20}/><strong>New game project</strong></div><label>Project name<input required value={projectName} onChange={e=>setProjectName(e.target.value)} placeholder="e.g. Kingdoms of Iwo"/></label><label>Primary genre<select value={projectGenre} onChange={e=>setProjectGenre(e.target.value)}>{categories.map(item=><option key={item}>{item}</option>)}</select></label><div className="ent-format-choice"><button type="button" className={projectFormat==='2D'?'chosen':''} onClick={()=>setProjectFormat('2D')}>2D Project</button><button type="button" className={projectFormat==='3D'?'chosen':''} onClick={()=>setProjectFormat('3D')}>3D Project</button></div><button className="ent-primary" type="submit"><Plus size={16}/>Create project workspace</button><small>Projects are currently saved in this browser on this device.</small></form><div className="ent-creator-roadmap"><h3>Creator toolchain</h3>{['Game concept & design brief','World and level planning','Character and NPC design','Gameplay rules and progression','Visual scripting & C# planning','Audio, animation and effects','Testing, versioning and publishing'].map((item,index)=><div key={item}><span>{String(index+1).padStart(2,'0')}</span>{item}<small>PLANNED</small></div>)}<p>Unity integration is a separate implementation milestone. This workspace does not claim to edit Unity scenes or compile game builds yet.</p></div></div><div className="ent-section-title"><div><span>YOUR WORK</span><h2>Game projects</h2></div><small>{projects.length} PROJECTS</small></div>{projects.length===0?<p className="ent-empty">Your game projects will appear here after you create one.</p>:<div className="ent-project-grid">{projects.map(project=><article key={project.id} className="ent-project-card"><span>{project.format}</span><strong>{project.name}</strong><small>{project.genre} · Created {new Date(project.createdAt).toLocaleDateString()}</small><button onClick={()=>setMessage('Project details and Unity file synchronisation are part of the next Creator Studio milestone.')}>Open project</button></article>)}</div>}</>}
          {!activeGame && section==='music-production' && <MusicCreationStudio onClose={()=>openSection('home')} />}
          {!activeGame && section==='dj' && <DJMixingCentre onClose={()=>openSection('home')} />}
          {!activeGame && section==='recording' && <RecordingVoiceStudio onClose={()=>openSection('home')} />}
          {(section==='music'||section==='video') && <><div className="ent-page-heading"><span>YOUR PERSONAL MEDIA LIBRARY</span><h1>{!activeGame && section==='music'?'Music Centre':'Video Centre'}</h1><p>{!activeGame && section==='music'?'Listen to your music and soundtracks while exploring supported gameplay experiences.':'Keep personal videos, gameplay recordings, trailers, tutorials and entertainment clips together. Files are stored locally in this browser for return visits.'}</p></div>{!activeGame && section==='music' && <CodeAndChillPlayer />}<div className="ent-media-toolbar"><label className="ent-upload"><Upload size={16}/>Add {!activeGame && section==='music'?'music':'videos'}<input hidden type="file" accept={!activeGame && section==='music'?'audio/*':'video/*'} multiple onChange={event=>addMedia(event,section==='music'?'audio':'video')}/></label><span>{media.filter(item => item.type === (section === 'music' ? 'audio' : 'video')).length} files · {(media.filter(item => item.type === (section === 'music' ? 'audio' : 'video')).reduce((sum, item) => sum + item.size, 0) / 1024 / 1024).toFixed(1)} MB · Saved on this device</span></div><div className="ent-media-layout"><div className="ent-media-list"><h3>{!activeGame && section==='music'?'Your tracks':'Your videos'}</h3>{mediaLoading?<div className="ent-empty">Restoring your saved media library…</div>:(section==='music'?audioItems:videoItems).length===0?<div className="ent-empty">No {!activeGame && section==='music'?'music':'videos'} added yet. Use the button above to choose files from your device.</div>:(section==='music'?audioItems:videoItems).map(item=><div className={activeMedia?.id===item.id?'ent-media-row active':'ent-media-row'} key={item.id}><button className="ent-media-select" onClick={()=>setActiveMedia(item)}>{!activeGame && section==='music'?<Music2 size={17}/>:<Video size={17}/>}<span><strong>{item.name}</strong><small>{(item.size/1024/1024).toFixed(1)} MB</small></span></button><button className="ent-media-remove" onClick={()=>removeMedia(item.id)} aria-label="Remove media"><X size={15}/></button></div>)}</div><div className="ent-player-card">{activeMedia?.type===(section==='music'?'audio':'video')?<><div className="ent-player-art">{!activeGame && section==='music'?<AudioLines size={48}/>:<MonitorPlay size={48}/>}</div><strong>{activeMedia.name}</strong>{!activeGame && section==='music'?<audio ref={audioRef} key={activeMedia.id} src={activeMedia.url} controls autoPlay/>:<video ref={videoRef} key={activeMedia.id} src={activeMedia.url} controls playsInline/>}<small>Playback is local to this device. Background playback during a separate game depends on the game/browser audio behaviour.</small></>:<div className="ent-player-empty"><Volume2 size={35}/><strong>Select a {!activeGame && section==='music'?'track':'video'}</strong><span>Your player will appear here.</span></div>}</div></div></>}
          {!activeGame && section==='cinema' && <CinemaCentre onOpenVideo={()=>openSection('video')}/>}
          {!activeGame && section==='lounge' && <GamingLounge games={playableGames} onLaunch={launchGame}/>}
          {!activeGame && section==='competition' && <div className="ent-competition">
            <div className="ent-competition-hero"><div><span>PLAY FAIR · COMPETE · IMPROVE</span><h1>Competition Centre</h1><p>Run local round-robin championships, record match outcomes and build a real device-local competition history.</p></div><Trophy size={48}/></div>
            <section className="ent-competition-panel"><div className="ent-competition-heading"><div><span>TOURNAMENT CONTROL</span><h2>Create a championship</h2></div><small>2–8 PLAYERS</small></div>
              <label className="ent-comp-field">Tournament name<input value={tournamentName} onChange={event=>setTournamentName(event.target.value)} maxLength={48}/></label>
              <div className="ent-comp-player-grid">{tournamentPlayers.map((player,index)=><label key={index} className="ent-comp-field">Player {index+1}<input value={player} onChange={event=>setTournamentPlayers(old=>old.map((name,i)=>i===index?event.target.value:name))} maxLength={24}/></label>)}</div>
              <div className="ent-comp-actions"><button onClick={()=>setTournamentPlayers(old=>old.length<8?[...old,'Player '+(old.length+1)]:old)} disabled={tournamentPlayers.length>=8}>＋ Add player</button><button onClick={()=>setTournamentPlayers(old=>old.length>2?old.slice(0,-1):old)} disabled={tournamentPlayers.length<=2}>− Remove player</button><button className="ent-comp-primary" onClick={startTournament}>Generate round-robin fixtures</button></div>
              <p className="ent-comp-note">Every player meets every other player once. Win = 3 points · Draw = 1 point · Loss = 0 points. Starting a new tournament replaces the active fixture list; completed results remain in your history.</p>
            </section>
            {tournamentMatches.length>0&&<section className="ent-competition-panel"><div className="ent-competition-heading"><div><span>ACTIVE EVENT</span><h2>{activeTournamentName}</h2></div><strong>{tournamentMatches.filter(match=>match.winner).length}/{tournamentMatches.length} played</strong></div>
              <div className="ent-comp-standings"><h3>Live standings</h3><div className="ent-comp-table-wrap"><table><thead><tr><th>Player</th><th>MP</th><th>W</th><th>D</th><th>L</th><th>Pts</th></tr></thead><tbody>{tournamentStandings.map((row,index)=><tr key={row.player}><td>{index===0?'🏆 ':''}{row.player}</td><td>{row.played}</td><td>{row.wins}</td><td>{row.draws}</td><td>{row.losses}</td><td><b>{row.points}</b></td></tr>)}</tbody></table></div></div>
              <div className="ent-comp-fixtures">{tournamentMatches.map((match,index)=><article key={match.id} className={match.winner?'played':''}><span>Match {index+1}</span><strong>{match.playerA} <i>vs</i> {match.playerB}</strong>{match.winner?<div><b>{match.winner==='draw'?'Draw':match.winner+' won'}</b>{match.resultId&&<button type="button" onClick={()=>undoTournamentResult(match.id)}>Undo result</button>}</div>:<div><button onClick={()=>recordTournamentResult(match.id,match.playerA)}>{match.playerA} won</button><button onClick={()=>recordTournamentResult(match.id,'draw')}>Draw</button><button onClick={()=>recordTournamentResult(match.id,match.playerB)}>{match.playerB} won</button></div>}</article>)}</div>
              {tournamentComplete&&<div className="ent-comp-champion"><span>CHAMPIONSHIP COMPLETE</span><h3>🏆 {tournamentStandings[0]?.player} leads the table</h3><p>{tournamentStandings[0]?.points} points · {tournamentStandings[0]?.wins} wins</p></div>}
            </section>}
            <section className="ent-competition-panel"><div className="ent-competition-heading"><div><span>CAREER RECORDS</span><h2>Player statistics</h2></div><div><small>{competitionHistory.length} MATCHES RECORDED</small><button type="button" onClick={exportCompetitionHistory}>Export CSV</button><button type="button" onClick={clearCompetitionHistory} disabled={!competitionHistory.length}>Clear history</button></div></div>
              {Object.keys(careerStats).length? <div className="ent-comp-table-wrap"><table><thead><tr><th>Player</th><th>Played</th><th>Wins</th><th>Draws</th><th>Losses</th><th>Win rate</th></tr></thead><tbody>{Object.entries(careerStats).sort((a,b)=>b[1].wins-a[1].wins).map(([player,stats])=><tr key={player}><td>{player}</td><td>{stats.played}</td><td>{stats.wins}</td><td>{stats.draws}</td><td>{stats.losses}</td><td>{Math.round(stats.wins/stats.played*100)}%</td></tr>)}</tbody></table></div>:<p className="ent-comp-empty">No match results yet. Start a tournament and record the first result to build your statistics.</p>}
            </section>
            <section className="ent-competition-panel"><div className="ent-competition-heading"><div><span>RECENT RESULTS</span><h2>Match history</h2></div><small>NEWEST FIRST</small></div>{competitionHistory.length?<div className="ent-comp-fixtures">{competitionHistory.slice(0,12).map((record,index)=><article key={record.id||record.playedAt+'-'+index}><span>{record.tournament} · {new Date(record.playedAt).toLocaleDateString()}</span><strong>{record.playerA} <i>vs</i> {record.playerB}</strong><b>{record.winner==='draw'?'Draw':record.winner+' won'}</b></article>)}</div>:<p className="ent-comp-empty">Recorded results will appear here.</p>}</section>
            <section className="ent-competition-panel"><div className="ent-competition-heading"><div><span>RECOGNITION</span><h2>Competitive badges</h2></div><small>{competitionBadges.filter(badge=>badge.earned).length}/{competitionBadges.length} EARNED</small></div><div className="ent-comp-badges">{competitionBadges.map(badge=><article key={badge.name} className={badge.earned?'earned':''}><span>{badge.icon}</span><div><strong>{badge.name}</strong><small>{badge.detail}</small></div><b>{badge.earned?'EARNED':'LOCKED'}</b></article>)}</div></section>
            <p className="ent-comp-disclaimer">Competition records are stored in this browser on this device. They are not online rankings, verified esports results or cross-device records.</p>
          </div>}
          {!activeGame && section==='comedy' && <ComedyArena/>}
          {!activeGame && section==='recreation' && <RecreationCentre/>}
          {message && <div className="ent-message" role="status">{message}<button onClick={()=>setMessage('')} aria-label="Dismiss"><X size={14}/></button></div>}
        </main>
      </div>
    </section>
  </div>
}
