import LudoKingdom from './LudoKingdom'
import WhotArena from './WhotArena'
import TwentyFortyEight from './TwentyFortyEight'
import TetrisArena from './TetrisArena'

export default function GameExperience({ name, onBack, onSpeak }: { name:string; onBack:()=>void; onSpeak?:(line:string)=>void }) {
  if (name === 'Ludo Kingdom') return <LudoKingdom onBack={onBack} onSpeak={onSpeak}/>
  if (name === 'Whot') return <WhotArena onBack={onBack} onSpeak={onSpeak}/>
  if (name === '2048') return <TwentyFortyEight onBack={onBack}/>
  if (name === 'Tetris') return <TetrisArena onBack={onBack}/>
  return null
}
