import LudoKingdom from './LudoKingdom'
import WhotArena from './WhotArena'
import TwentyFortyEight from './TwentyFortyEight'
import TetrisArena from './TetrisArena'
import SudokuStudio from './SudokuStudio'
import SpeedTapArena from './SpeedTapArena'
import StarDefender from './StarDefender'
import ChessMaster from './ChessMaster'
import SportsArcadeGames from './SportsArcadeGames'

export default function GameExperience({ name, onBack, onSpeak }: { name:string; onBack:()=>void; onSpeak?:(line:string)=>void }) {
  if (name === 'Ludo Kingdom') return <LudoKingdom onBack={onBack} onSpeak={onSpeak}/>
  if (name === 'Whot') return <WhotArena onBack={onBack} onSpeak={onSpeak}/>
  if (name === '2048') return <TwentyFortyEight onBack={onBack}/>
  if (name === 'Tetris') return <TetrisArena onBack={onBack}/>
  if (name === 'Sudoku') return <SudokuStudio onBack={onBack}/>
  if (name === 'Speed Tap') return <SpeedTapArena onBack={onBack}/>
  if (name === 'Star Defender') return <StarDefender onBack={onBack}/>
  if (name === 'Chess Master') return <ChessMaster onBack={onBack}/>
  if (name === 'Penalty Shootout' || name === 'Football Penalty League' || name === 'Basketball Shootout') return <SportsArcadeGames name={name} onBack={onBack} onSpeak={onSpeak}/>
  return null
}
