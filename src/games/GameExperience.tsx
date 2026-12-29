import LudoKingdom from './LudoKingdom'
import WhotArena from './WhotArena'
import ChessMaster from './ChessMaster'
import SportsArcadeGames from './SportsArcadeGames'
import TicTacToe from './TicTacToe'
import RacingChampionship from './RacingChampionship'

export default function GameExperience({ name, onBack, onSpeak }: { name:string; onBack:()=>void; onSpeak?:(line:string)=>void }) {
  if (name === 'Ludo Kingdom') return <LudoKingdom onBack={onBack} onSpeak={onSpeak}/>
  if (name === 'Whot') return <WhotArena onBack={onBack} onSpeak={onSpeak}/>
  if (name === 'Chess Master') return <ChessMaster onBack={onBack}/>
  if (name === 'Penalty Shootout' || name === 'Basketball Shootout') return <SportsArcadeGames name={name} onBack={onBack} onSpeak={onSpeak}/>
  if (name === 'Racing Championship') return <RacingChampionship onBack={onBack} onSpeak={onSpeak}/>
  if (name === 'Tic-Tac-Toe') return <TicTacToe onBack={onBack} onSpeak={onSpeak}/>
  return null
}
