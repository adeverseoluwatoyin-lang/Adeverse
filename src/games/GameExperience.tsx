import LudoKingdom from './LudoKingdom'
import WhotArena from './WhotArena'

export default function GameExperience({ name, onBack, onSpeak }: { name:string; onBack:()=>void; onSpeak?:(line:string)=>void }) {
  if (name === 'Ludo Kingdom') return <LudoKingdom onBack={onBack} onSpeak={onSpeak}/>
  if (name === 'Whot') return <WhotArena onBack={onBack} onSpeak={onSpeak}/>
  return null
}
