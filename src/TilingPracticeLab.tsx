import { useMemo, useState } from 'react'
import type { CSSProperties } from 'react'
import { AlertTriangle, CheckCircle2, Hammer, Layers3, Ruler, ShieldCheck, Timer, Waves, Wrench } from 'lucide-react'

type Stage='Set out'|'Prepare'|'Mix mortar'|'Spread mortar'|'Cut & fit'|'Lay tiles'|'Bed & level'|'Grout'|'Clean & inspect'
type Cell={id:number;prepared:boolean;mortar:boolean;laid:boolean;cut:boolean;broken:boolean;grouted:boolean;clean:boolean;spacers:boolean;impact:number}
const stages:Stage[]=['Set out','Prepare','Mix mortar','Spread mortar','Cut & fit','Lay tiles','Bed & level','Grout','Clean & inspect']
const patterns=['Straight grid','Brick bond','Herringbone','Diagonal','Basket weave','Chevron']
const materials=['Porcelain','Ceramic','Natural marble','Granite','Travertine','Quarry','Glass mosaic']
const sizes=['30 × 30 cm','30 × 60 cm','40 × 40 cm','45 × 45 cm','60 × 60 cm','60 × 120 cm','80 × 80 cm']
const initial=()=>Array.from({length:48},(_,id)=>({id,prepared:false,mortar:false,laid:false,cut:false,broken:false,grouted:false,clean:false,spacers:false,impact:0}))
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n))
export default function TilingPracticeLab(){
 const [stage,setStage]=useState<Stage>('Set out')
 const [pattern,setPattern]=useState('Herringbone')
 const [material,setMaterial]=useState('Porcelain')
 const [size,setSize]=useState('60 × 60 cm')
 const [finish,setFinish]=useState('Matt')
 const [grout,setGrout]=useState('#aaa49a')
 const [cells,setCells]=useState<Cell[]>(initial)
 const [selected,setSelected]=useState<number[]>([])
 const [mixRatio,setMixRatio]=useState(5.2)
 const [mixType,setMixType]=useState('Cement-based tile adhesive')
 const [cementSandRatio,setCementSandRatio]=useState('1 : 4')
 const [dryBlended,setDryBlended]=useState(false)
 const [mixSeconds,setMixSeconds]=useState(0)
 const [mixed,setMixed]=useState(false)
 const [mixing,setMixing]=useState(false)
 const [mortarConsistency,setMortarConsistency]=useState('Not mixed')
 const [trowelNotch,setTrowelNotch]=useState('10 mm square notch')
 const [cutWidth,setCutWidth]=useState(28)
 const [cutShape,setCutShape]=useState('Straight edge')
 const [cutConfirmed,setCutConfirmed]=useState(false)
 const [malletForce,setMalletForce]=useState(35)
 const [strikes,setStrikes]=useState(0)
 const [score,setScore]=useState(100)
 const [message,setMessage]=useState('Choose your tile, layout and surface before setting out.')
 const [groutApplied,setGroutApplied]=useState(false)
 const [spongePasses,setSpongePasses]=useState(0)
 const [footTraffic,setFootTraffic]=useState(false)
 const [jointWidth,setJointWidth]=useState(3)
 const [roomWidth,setRoomWidth]=useState(4.2)
 const [roomLength,setRoomLength]=useState(3.6)
 const selectedCells=useMemo(()=>cells.filter(c=>selected.includes(c.id)),[cells,selected])
 const laid=cells.filter(c=>c.laid&&!c.broken).length
 const broken=cells.filter(c=>c.broken).length
 const grouted=cells.filter(c=>c.grouted).length
 const prepared=cells.filter(c=>c.prepared).length
 const mortared=cells.filter(c=>c.mortar).length
 const clean=cells.filter(c=>c.clean).length
 const coverage=Math.round(mortared/48*100)
 const ratioStatus=mixRatio<4.6?'Too dry':mixRatio>6.1?'Too wet':'Within training range'
 const stageIndex=stages.indexOf(stage)
 function update(ids:number[],fn:(c:Cell)=>Cell){setCells(old=>old.map(c=>ids.includes(c.id)?fn(c):c))}
 function selectCell(id:number){
  setSelected(old=>old.includes(id)?old.filter(x=>x!==id):[...old,id])
  setMessage('Selected bay '+(id+1)+'. Choose a tool action for this work area.')
 }
 function startMix(){
  if(mixing||mixed)return
  if(!dryBlended){setMixing(true);setMixSeconds(0);setMortarConsistency('Dry blending cement and sand');let elapsed=0;const timer=window.setInterval(()=>{elapsed+=1;setMixSeconds(elapsed);if(elapsed>=5){window.clearInterval(timer);setMixing(false);setDryBlended(true);setMortarConsistency('Dry blend ready');setMessage('Dry ingredients blended. Now measure and add water gradually; do not guess the mix on a real job.')}} ,1000);return}
  if(ratioStatus!=='Within training range'){setMessage('Correct the measured water quantity before wet mixing. Follow the exact product or project specification on a real job.');return}
  setMixing(true);setMixSeconds(0);setMortarConsistency('Wet mixing');let elapsed=0
  const timer=window.setInterval(()=>{elapsed+=1;setMixSeconds(elapsed);if(elapsed>=8){window.clearInterval(timer);setMixing(false);setMixed(true);setMortarConsistency('Workable mix');setMessage('Wet mixing cycle complete. For products requiring slaking, wait for the stated time and remix as directed.')}} ,1000)
 }
 function action(){
  if(!selected.length){setMessage('Select one or more tile bays in the work area first.');return}
  if(stage==='Prepare'){
   update(selected,c=>({...c,prepared:true,mortar:false,laid:false,grouted:false,clean:false}))
   setMessage('Substrate preparation recorded for '+selected.length+' bay(s). Check flatness, cleanliness, soundness and moisture on site.')
  }else if(stage==='Spread mortar'){
   if(!mixed){setMessage('Mix the adhesive/mortar first.');return}
   if(selectedCells.some(c=>!c.prepared)){setMessage('Prepare every selected substrate bay before spreading mortar.');return}
   update(selected,c=>({...c,mortar:true,laid:false,grouted:false,clean:false}))
   setMessage('Mortar combed into ridges with '+trowelNotch+'. Work only within the product open time.')
  }else if(stage==='Lay tiles'){
   if(selectedCells.some(c=>!c.mortar)){setMessage('Spread fresh mortar on each selected bay before placing tiles.');return}
   update(selected,c=>({...c,laid:true,broken:false,spacers:true,impact:0,grouted:false,clean:false}))
   setMessage('Tile(s) placed. Keep joints open, use spacers and check alignment across adjacent rows.')
  }else if(stage==='Bed & level'){
   if(selectedCells.some(c=>!c.laid)){setMessage('Place tiles before bedding and levelling.');return}
   const threshold=material==='Glass mosaic'?55:material==='Natural marble'?78:material==='Porcelain'?88:82
   const breakChance=malletForce>threshold?Math.min(.95,(malletForce-threshold+18)/100):0
   const shouldBreak=breakChance>0 && ((selected[0]*17+strikes*13+malletForce)%100)<breakChance*100
   setStrikes(x=>x+1)
   if(shouldBreak){
    update(selected,c=>({...c,broken:true,laid:false,spacers:false,grouted:false,clean:false}))
    setScore(x=>Math.max(0,x-1));setMessage('CRACK! Impact exceeded the safe bedding range for this tile. Broken tile removed from the installation. −1 point. Replace it and reduce the force.')
   }else{
    update(selected,c=>({...c,impact:Math.min(100,c.impact+malletForce),spacers:true}))
    setMessage('Controlled rubber-mallet strike registered. Check lippage with a straightedge; do not keep striking a tile that is already seated.')
   }
  }else if(stage==='Grout'){
   if(selectedCells.some(c=>!c.laid||c.broken)){setMessage('Only intact installed tiles can be grouted.');return}
   if(!groutApplied){setMessage('Mix and apply grout with the rubber float first.');return}
   update(selected,c=>({...c,grouted:true,clean:false}))
   setMessage('Grout packed into the selected joints. Remove excess at the correct time without washing joints out.')
  }else if(stage==='Clean & inspect'){
   if(selectedCells.some(c=>!c.grouted)){setMessage('Grout and finish the selected area before cleaning.');return}
   if(spongePasses<1){setMessage('Use the damp sponge wash first.');return}
   update(selected,c=>({...c,clean:true}))
   setMessage('Area cleaned. Inspect haze, joint profile, lippage, cuts and movement joints before sign-off.')
  }else if(stage==='Cut & fit'){
   if(selectedCells.some(c=>!c.mortar)){setMessage('Prepare the substrate and spread a fresh mortar bed before fitting a cut piece.');return}
   if(!cutConfirmed){setMessage('Measure, mark and confirm the cut before installing the piece.');return}
   update(selected,c=>({...c,cut:true,laid:true,broken:false,spacers:true}))
   setMessage(cutShape+' cut confirmed at '+cutWidth+' cm. Dry-fit the piece and ease sharp edges before installation.')
  }else setMessage('Setting out: choose your pattern and tile format, then inspect the first row and perimeter cuts.')
 }
 function applyGrout(){if(!cells.some(c=>c.laid&&!c.broken)){setMessage('Lay tiles before grouting.');return}setGroutApplied(true);setMessage('Grout float loaded. Work diagonally across joints and pack them fully.')}
 function nextStage(){const next=stages[Math.min(stages.length-1,stageIndex+1)];if(next===stage){setMessage('Final stage reached.');return}if(stage==='Mix mortar'&&!mixed){setMessage('Complete the mixing cycle before moving on.');return}if(stage==='Spread mortar'&&mortared<1){setMessage('Spread mortar on at least one prepared bay before continuing.');return}if(stage==='Lay tiles'&&laid<1){setMessage('Place at least one tile before continuing.');return}if(stage==='Grout'&&grouted<1){setMessage('Apply grout to at least one installed tile before continuing.');return}setStage(next);setSelected([]);setMessage('Stage changed to '+next+'. Work through the sequence; you can return to correct defects.')}
 function reset(){setCells(initial());setSelected([]);setStage('Set out');setMixed(false);setMixing(false);setMixSeconds(0);setMortarConsistency('Not mixed');setDryBlended(false);setCutConfirmed(false);setGroutApplied(false);setSpongePasses(0);setScore(100);setStrikes(0);setMessage('Practice reset. Select the layout and tile format to begin again.')}
 const patternsStyle=pattern.toLowerCase().replaceAll(' ','-')
 return <div className="tiling-lab">
  <div className="tiling-lab-top"><div><span className="tiling-lab-kicker">HANDS-ON INSTALLATION BAY · SIMULATED WORKSITE</span><h3>Practical installation workshop</h3><p>Measure. Mix. Spread. Cut. Bed. Grout. Inspect.</p></div><div className="tiling-lab-score"><small>WORKMANSHIP SCORE</small><strong>{score}<em>/100</em></strong><span>{broken} broken tile(s) · {strikes} mallet strikes</span></div></div>
  <div className="tiling-lab-config">
   <label>Room width (m)<input type="number" min="1" max="20" step=".1" value={roomWidth} onChange={e=>setRoomWidth(clamp(Number(e.target.value)||1,1,20))}/></label>
   <label>Room length (m)<input type="number" min="1" max="20" step=".1" value={roomLength} onChange={e=>setRoomLength(clamp(Number(e.target.value)||1,1,20))}/></label>
   <label>Tile material<select value={material} onChange={e=>setMaterial(e.target.value)}>{materials.map(x=><option key={x}>{x}</option>)}</select></label>
   <label>Tile size<select value={size} onChange={e=>setSize(e.target.value)}>{sizes.map(x=><option key={x}>{x}</option>)}</select></label>
   <label>Layout pattern<select value={pattern} onChange={e=>setPattern(e.target.value)}>{patterns.map(x=><option key={x}>{x}</option>)}</select></label>
   <label>Tile finish<select value={finish} onChange={e=>setFinish(e.target.value)}><option>Matt</option><option>Polished</option><option>Satin</option><option>Textured</option></select></label>
   <label>Joint width (mm)<input type="number" min="1" max="12" value={jointWidth} onChange={e=>setJointWidth(clamp(Number(e.target.value)||1,1,12))}/></label>
   <label>Grout colour<input type="color" value={grout} onChange={e=>setGrout(e.target.value)}/></label>
  </div>
  <div className="tiling-lab-workspace">
   <section className="tiling-lab-board"><div className="tiling-lab-board-head"><div><span>LIVE FLOOR PLAN</span><strong>{pattern} · {material} · {size}</strong></div><small>{roomWidth.toFixed(1)} m × {roomLength.toFixed(1)} m · {48} practice bays</small></div>
    <div className="tiling-lab-grid-wrap"><div className={'tiling-lab-grid '+(patternsStyle)} style={{'--lab-grout':grout} as CSSProperties & {'--lab-grout':string}}>{cells.map(c=><button type="button" key={c.id} aria-label={'Bay '+(c.id+1)+(c.laid?' tile laid':'')} onClick={()=>selectCell(c.id)} className={['tiling-lab-cell',selected.includes(c.id)?'selected':'',c.prepared?'prepared':'',c.mortar?'mortar':'',c.laid?'laid':'',c.cut?'cut':'',c.broken?'broken':'',c.grouted?'grouted':'',c.clean?'clean':''].join(' ')}><span>{c.broken?'✕':c.clean?'✓':c.grouted?'G':c.cut?'CUT':c.laid?'T':c.mortar?'M':c.prepared?'P':''}</span>{c.laid&&!c.broken&&<i className="lab-spacer-dot"/>}</button>)}</div></div>
    <div className="tiling-lab-legend"><span><i className="p"/>Prepared</span><span><i className="m"/>Mortar bed</span><span><i className="t"/>Tile laid</span><span><i className="g"/>Grouted</span><span><i className="b"/>Broken / replace</span></div>
    <div className="tiling-lab-board-foot"><span>{selected.length} bay(s) selected</span><button type="button" onClick={()=>setSelected(cells.filter(c=>!c.laid||c.broken).map(c=>c.id))}>Select unfinished bays</button><button type="button" onClick={()=>setSelected(cells.map(c=>c.id))}>Select all</button></div>
   </section>
   <aside className="tiling-lab-tools">
    <div className="tiling-lab-stage"><span>ACTIVE TRADE STAGE</span><strong>{String(stageIndex+1).padStart(2,'0')} / 09 · {stage}</strong><div className="tiling-lab-stagebar">{stages.map((s,i)=><button type="button" key={s} title={s} className={i<=stageIndex?'done':''} onClick={()=>{setStage(s);setSelected([])}}>{i+1}</button>)}</div></div>
    {stage==='Mix mortar'&&<div className="tiling-lab-tool-card"><h4><Waves size={16}/> Cement / adhesive mixing station</h4><p>Choose the material system, dry-blend where appropriate, measure water and mix to a uniform consistency. Training values are illustrative—follow the bag and project specification on site.</p><label>Mix system<select value={mixType} onChange={e=>{setMixType(e.target.value);setDryBlended(false);setMixed(false);setMortarConsistency('Not mixed')}}><option>Cement-based tile adhesive</option><option>Site-batched cement-sand mortar</option></select></label>{mixType==='Site-batched cement-sand mortar'&&<label>Cement : sand volume ratio<select value={cementSandRatio} onChange={e=>setCementSandRatio(e.target.value)}><option>1 : 3</option><option>1 : 4</option><option>1 : 5</option></select></label>}<label>{mixType==='Cement-based tile adhesive'?'Water per 20 kg powder (L)':'Training water measure (L)' }<input type="range" min="3" max="8" step=".1" value={mixRatio} onChange={e=>setMixRatio(Number(e.target.value))}/><b>{mixRatio.toFixed(1)} L · {ratioStatus}</b></label><div className="tiling-lab-mix-meter"><i style={{width:clamp(mixSeconds/8*100,0,100)+'%'}}/></div><div className="tiling-lab-mix-meta"><span><Timer size={14}/> {mixSeconds}s / 8s</span><strong>{mortarConsistency}</strong></div><div className="tiling-lab-mix-meta"><span>{dryBlended?'Dry blend complete':'Step 1 · dry blend'}</span><strong>{mixType==='Site-batched cement-sand mortar'?'Cement : sand '+cementSandRatio:'Bagged adhesive system'}</strong></div><button type="button" className="tiling-lab-primary" disabled={mixing||mixed} onClick={startMix}>{mixing?'Mixer running…':mixed?'Mix complete':dryBlended?'Add measured water & wet mix':'Dry blend ingredients'}</button></div>}
    {stage==='Spread mortar'&&<div className="tiling-lab-tool-card"><h4><Wrench size={16}/> Notched trowel application</h4><p>Select the trowel notch and spread only a workable area. Comb parallel ridges; periodically lift a tile to verify transfer and coverage.</p><label>Trowel notch<select value={trowelNotch} onChange={e=>setTrowelNotch(e.target.value)}><option>6 mm V-notch</option><option>8 mm square notch</option><option>10 mm square notch</option><option>12 mm U-notch</option></select></label><button type="button" className="tiling-lab-primary" onClick={action}>Comb mortar on selected bay(s)</button><div className="tiling-lab-meter"><span>Simulated coverage</span><b>{coverage}%</b></div></div>}
    {stage==='Cut & fit'&&<div className="tiling-lab-tool-card"><h4><Ruler size={16}/> Tile cutting bench</h4><p>Measure the remaining gap, mark the finished face, support the tile and choose a suitable cutter. This is a cut-planning simulation, not a powered saw.</p><label>Cut width (cm)<input type="number" min="1" max="120" value={cutWidth} onChange={e=>setCutWidth(clamp(Number(e.target.value)||1,1,120))}/></label><label>Cut geometry<select value={cutShape} onChange={e=>setCutShape(e.target.value)}><option>Straight edge</option><option>L-notch around door frame</option><option>U-cut around pipe</option><option>Corner diagonal</option></select></label><button type="button" className="tiling-lab-primary" onClick={()=>{setCutConfirmed(true);setMessage('Cut line marked. Check the measurement against the actual opening and allow for the joint before cutting.')}}>Mark & confirm cut line</button><button type="button" className="tiling-lab-secondary" onClick={action}>Install cut piece</button></div>}
    {stage==='Bed & level'&&<div className="tiling-lab-tool-card"><h4><Hammer size={16}/> Rubber mallet & lippage control</h4><p>Tap lightly and progressively. The model introduces a material-sensitive fracture risk when impact force is excessive.</p><label>Strike force<input type="range" min="5" max="100" value={malletForce} onChange={e=>setMalletForce(Number(e.target.value))}/><b>{malletForce}% impact</b></label><div className="tiling-lab-force-scale"><i style={{width:malletForce+'%'}}/></div><div className="tiling-lab-hint">{malletForce>75?'HIGH RISK · reduce force':malletForce>55?'CAUTION · use controlled taps':'CONTROLLED RANGE · check tile response'}</div><button type="button" className="tiling-lab-primary" onClick={action}>Strike selected tile with mallet</button></div>}
    {stage==='Lay tiles'&&<div className="tiling-lab-tool-card"><h4><Layers3 size={16}/> Place tile & spacers</h4><p>Place into the fresh combed bed, slide slightly across the ridges to collapse them, align with the control line and insert spacers.</p><button type="button" className="tiling-lab-primary" onClick={action}>Set tile & insert spacers</button></div>}
    {stage==='Grout'&&<div className="tiling-lab-tool-card"><h4><Waves size={16}/> Grout float</h4><p>Pack grout diagonally across the joints. Avoid dragging grout out of the joint. Then allow the correct initial set before sponge cleaning.</p><button type="button" className="tiling-lab-primary" onClick={applyGrout}>Load rubber grout float</button><button type="button" className="tiling-lab-primary" disabled={!groutApplied} onClick={action}>Pack grout into selected joints</button><div className="tiling-lab-meter"><span>Grouted bays</span><b>{grouted}/48</b></div></div>}
    {stage==='Clean & inspect'&&<div className="tiling-lab-tool-card"><h4><CheckCircle2 size={16}/> Sponge wash & inspection</h4><p>Use a well-wrung damp sponge in diagonal passes. Rinse frequently; do not flood joints. Check haze after drying.</p><button type="button" className="tiling-lab-secondary" onClick={()=>setSpongePasses(x=>x+1)}>Run damp sponge pass · {spongePasses}</button><button type="button" className="tiling-lab-primary" onClick={action}>Clean selected bay & inspect</button></div>}
    {stage==='Prepare'&&<div className="tiling-lab-tool-card"><h4><ShieldCheck size={16}/> Substrate preparation</h4><p>Check soundness, remove dust/grease, repair defects and verify flatness. Prime only where required by the system specification.</p><button type="button" className="tiling-lab-primary" onClick={action}>Prepare selected bay(s)</button></div>}
    {stage==='Set out'&&<div className="tiling-lab-tool-card"><h4><Ruler size={16}/> Setting-out & dry layout</h4><p>Choose the layout above. Establish control lines, dry-lay a sample and balance perimeter cuts. Avoid narrow slivers in prominent locations.</p><label>Joint width (mm)<input type="number" min="1" max="12" value={jointWidth} onChange={e=>setJointWidth(clamp(Number(e.target.value)||1,1,12))}/></label><button type="button" className="tiling-lab-primary" onClick={()=>{setStage('Prepare');setMessage('Set-out complete. Establish the substrate and prepare your first work area.')}}>Confirm layout & begin preparation</button></div>}
    <div className="tiling-lab-tool-card tiling-lab-hazard"><h4><AlertTriangle size={16}/> Protect fresh work · no-kick zone</h4><p>Freshly bedded tiles can shift or crack if stepped on, kicked or loaded too early. Keep a clear walkway and respect curing time.</p><button type="button" className={footTraffic?'tiling-lab-danger':'tiling-lab-secondary'} onClick={()=>{setFootTraffic(x=>!x);if(!footTraffic){const fresh=cells.find(c=>c.laid&&!c.broken&&!c.grouted);if(fresh)setCells(old=>old.map(c=>c.id===fresh.id?{...c,laid:false,spacers:false,clean:false}:c));setScore(x=>Math.max(0,x-1));setMessage(fresh?'Foot-traffic hazard! Tile bay '+(fresh.id+1)+' was kicked out of alignment: −1 point. Re-bed and realign it.':'Foot-traffic hazard activated: −1 point. Keep the route clear around fresh work.')}else setMessage('Walkway secured. Keep people and tools off fresh work.')}}>{footTraffic?'Clear foot-traffic hazard':'Simulate unsafe foot traffic'}</button></div>
    <div className="tiling-lab-actions"><button type="button" onClick={nextStage}>Next trade stage →</button><button type="button" onClick={reset}>Reset practice</button></div>
   </aside>
  </div>
  <div className="tiling-lab-feedback" role="status">{message}</div>
  <div className="tiling-lab-stats"><span>Prepared <b>{prepared}/48</b></span><span>Mortar bed <b>{mortared}/48</b></span><span>Tiles set <b>{laid}/48</b></span><span>Grouted <b>{grouted}/48</b></span><span>Cleaned <b>{clean}/48</b></span><span>Score <b>{score}/100</b></span></div>
  <p className="tiling-lab-disclaimer">Training simulation only. It cannot reproduce real cement chemistry, tool vibration, tile strength, curing or site conditions. For real work, follow the exact manufacturer technical data sheet, equipment instructions and appropriate PPE; practise cutting and installation under competent supervision.</p>
 </div>
}
