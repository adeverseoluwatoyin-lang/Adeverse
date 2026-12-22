import * as THREE from 'three'

export type WorldRegion = {
  id: string
  name: string
  subtitle: string
  description: string
  center: [number, number]
  spawn: [number, number, number]
  travel: string
  icon: string
}

export const WORLD_REGIONS: WorldRegion[] = [
  {icon:'🏝️',id:'island',name:'ADEVERSE Island',subtitle:'Your starting home',description:'The founder residence, personal offices, learning spaces and first social district.',center:[0,0],spawn:[0,0,7],travel:'Home base'},
  {icon:'🌆',id:'coastal-city',name:'Coastal City',subtitle:'Mainland · urban district',description:'A growing waterfront city with a skyline, roads, public square, marina and city life.',center:[130,0],spawn:[130,0,18],travel:'Road · car · motorcycle · flight'},
  {icon:'🌾',id:'rural-valley',name:'Rural Valley',subtitle:'Countryside · farms & villages',description:'Open countryside with village homes, farmland, a river crossing and rolling green hills.',center:[270,0],spawn:[270,0,18],travel:'Road · car · motorcycle'},
  {icon:'🌲',id:'forest-highlands',name:'Forest Highlands',subtitle:'Nature · forest & mountains',description:'A forest reserve with woodland trails, rocky highlands, a lake and mountain viewpoints.',center:[410,0],spawn:[410,0,18],travel:'Road · car · motorcycle · flight'},
  {icon:'🏙️',id:'mountain-metropolis',name:'Mountain Metropolis',subtitle:'Global city · culture & commerce',description:'A dense modern city district with a civic boulevard, transit plaza, towers, parks and public gathering spaces.',center:[540,0],spawn:[540,0,18],travel:'Road · car · motorcycle · flight'},
  {icon:'🏜️',id:'desert-capital',name:'Desert Capital',subtitle:'Desert · heritage & innovation',description:'A warm desert city with sandstone architecture, shaded courtyards, a date-palm oasis and open dunes.',center:[670,0],spawn:[670,0,18],travel:'Road · car · motorcycle · flight'},
  {icon:'🌴',id:'tropical-archipelago',name:'Tropical Archipelago',subtitle:'Islands · beaches & marine life',description:'A coastal island destination with beaches, a harbour, palms, marine viewpoints and island paths.',center:[800,0],spawn:[800,0,18],travel:'Road · car · motorcycle · boat · flight'}
]

export function buildOpenWorldRegions(scene: THREE.Scene) {
  const material=(colour:number,roughness=.86,metalness=0)=>new THREE.MeshStandardMaterial({color:colour,roughness,metalness})
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,colour:number,roughness=.8)=>{
    const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material(colour,roughness))
    mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh
  }
  const cylinder=(x:number,y:number,z:number,r:number,h:number,colour:number)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,12),material(colour));mesh.position.set(x,y,z);mesh.castShadow=true;scene.add(mesh);return mesh
  }
  const tree=(x:number,z:number,scale=1,colour=0x34734c)=>{
    cylinder(x,.8*scale,z,.22*scale,1.6*scale,0x745039)
    const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.95*scale,1),material(colour))
    crown.position.set(x,1.9*scale,z);crown.castShadow=true;scene.add(crown)
  }
  // One continuous navigable land plane connects the starter island to mainland regions.
  const terrain=new THREE.Mesh(new THREE.PlaneGeometry(900,180),material(0x557d57,1))
  terrain.rotation.x=-Math.PI/2;terrain.position.set(420,-.2,0);terrain.receiveShadow=true;scene.add(terrain)
  const road=material(0x3d4851,.95),edge=material(0xd8c8a5,.8)
  const mainRoad=new THREE.Mesh(new THREE.BoxGeometry(850,.12,5),road);mainRoad.position.set(420,.02,0);scene.add(mainRoad)
  for(let x=-25;x<850;x+=12){const dash=new THREE.Mesh(new THREE.BoxGeometry(5,.025,.13),edge);dash.position.set(x,.095,0);scene.add(dash)}
  // Coastal city: waterfront, marina, high-rise blocks and a civic plaza.
  const cityWater=new THREE.Mesh(new THREE.BoxGeometry(75,.12,35),material(0x247f9c,.2,.35));cityWater.position.set(130,-.02,-48);scene.add(cityWater)
  box(130,.12,-28,82,.2,5,0xd5c4a5)
  for(const [x,h,w] of [[96,16,9],[109,23,10],[124,19,8],[140,29,11],[157,13,8],[171,21,9],[184,15,8]] as number[][]){
    box(x,h/2,18,w,h,w,0x536f83,.38);box(x,h+.08,18,w+.3,.18,w+.3,0xc6ad7c,.35)
    for(let floor=2;floor<h-1;floor+=3)for(let side=-1;side<=1;side++)box(x+side*w*.27,floor,18+w/2+.06,w*.13,.9,.08,0x9bc9d8,.22)
  }
  const plaza=new THREE.Mesh(new THREE.CylinderGeometry(11,11,.22,32),material(0xc5b89e));plaza.position.set(130,.12,45);scene.add(plaza)
  cylinder(130,.75,45,2.2,1.2,0x7f9ba5)
  for(let i=0;i<18;i++){const a=i/18*Math.PI*2;tree(130+Math.cos(a)*32,45+Math.sin(a)*32,.9)}
  // Rural valley: village cluster, fields, orchard rows and a river crossing.
  const river=new THREE.Mesh(new THREE.BoxGeometry(9,.08,100),material(0x3a9eb5,.2,.3));river.position.set(270,.02,-20);river.rotation.y=.12;scene.add(river)
  for(let row=0;row<5;row++)for(let col=0;col<7;col++){
    const x=230+col*12,z=24+row*10
    box(x,.55,z,7,1.1,6,row%2?0xb6a17b:0xc6b18a)
    const roof=new THREE.Mesh(new THREE.ConeGeometry(5,2.8,4),material(0x8b5942));roof.position.set(x,2.35,z);roof.rotation.y=Math.PI/4;scene.add(roof)
  }
  for(let row=0;row<5;row++)for(let col=0;col<8;col++){
    const x=224+col*11,z=-48+row*8
    box(x,.04,z,8,.08,5,row%2?0x78934d:0x91a85b)
  }
  for(let i=0;i<28;i++)tree(218+(i%7)*15,-65+Math.floor(i/7)*9,.65+(i%3)*.12,0x477d45)
  // Forest highlands: layered hills, dense trees, a mountain ridge and a lake.
  const lake=new THREE.Mesh(new THREE.CircleGeometry(22,48),material(0x318ba6,.18,.28));lake.rotation.x=-Math.PI/2;lake.position.set(410,.04,-35);scene.add(lake)
  for(let i=0;i<7;i++){
    const hill=new THREE.Mesh(new THREE.ConeGeometry(24+i*2,20+i*2,7),material(i%2?0x526f55:0x637b58,1))
    hill.position.set(365+i*15,9+i*1.4,-65+(i%3)*17);hill.rotation.y=i*.4;hill.castShadow=true;scene.add(hill)
  }
  for(let i=0;i<86;i++){
    const a=i*2.399,r=26+(i%6)*5
    tree(410+Math.cos(a)*r,-5+Math.sin(a)*r,.75+(i%4)*.15,i%3?0x285f42:0x3b7950)
  }

  // Mountain Metropolis: a recognisable downtown skyline, transit plaza and landscaped boulevard.
  for(const [x,h,w] of [[510,19,10],[526,31,12],[544,24,9],[560,38,13],[578,21,10],[594,28,11]] as number[][]){
    box(x,h/2,20,w,h,w,0x526b82,.34);box(x,h+.1,20,w+.3,.2,w+.3,0xb9a77f,.32)
    for(let y=3;y<h-1;y+=3)for(let side=-1;side<=1;side++)box(x+side*w*.28,y,20+w/2+.07,w*.12,.85,.08,0xa8d5e1,.2)
  }
  const metroPlaza=new THREE.Mesh(new THREE.CylinderGeometry(13,13,.22,32),material(0xb7b3a4));metroPlaza.position.set(540,.12,49);scene.add(metroPlaza)
  cylinder(540,.8,49,2.8,1.4,0x879da4)
  for(let i=0;i<20;i++){const a=i/20*Math.PI*2;tree(540+Math.cos(a)*34,49+Math.sin(a)*34,.85,i%2?0x3e8058:0x58865b)}
  // Desert Capital: sculpted dune ridges, sandstone civic buildings and a date-palm oasis.
  for(let i=0;i<8;i++){
    const dune=new THREE.Mesh(new THREE.SphereGeometry(1,24,16),material(i%2?0xc5a16d:0xd6b77e,1))
    dune.scale.set(19+i%3*4,3.5+i%2,10+i%4*2);dune.position.set(650+i*6,-1.8,58+(i%3)*13);scene.add(dune)
  }
  for(const [x,z,h] of [[650,18,8],[664,18,11],[678,18,7],[650,35,6],[678,35,9]] as number[][]){
    box(x,h/2,z,8,h,8,0xc3a17a,.9)
    const roof=new THREE.Mesh(new THREE.ConeGeometry(5,2.4,4),material(0x8d6248));roof.position.set(x,h+1,z);roof.rotation.y=Math.PI/4;scene.add(roof)
    box(x,h*.48,z+4.08,1.1,2.2,.08,0x4d5d61,.4)
  }
  const oasis=new THREE.Mesh(new THREE.CircleGeometry(13,36),material(0x268da0,.18,.3));oasis.rotation.x=-Math.PI/2;oasis.position.set(670,.06,-35);scene.add(oasis)
  for(let i=0;i<16;i++){const a=i/16*Math.PI*2;const x=670+Math.cos(a)*18,z=-35+Math.sin(a)*18;cylinder(x,2,z,.16,4,0x795538);const frond=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),material(0x3f7a4a));frond.scale.set(1.1,.28,.8);frond.position.set(x,4.1,z);scene.add(frond)}
  // Tropical Archipelago: blue lagoon, two sandy islets, palms, harbour and a small pier.
  const lagoon=new THREE.Mesh(new THREE.CircleGeometry(37,48),material(0x1f91ad,.16,.35));lagoon.rotation.x=-Math.PI/2;lagoon.position.set(800,.015,-8);scene.add(lagoon)
  for(const [x,z,r] of [[786,-5,17],[816,9,15],[804,-31,10]] as number[][]){
    const island=new THREE.Mesh(new THREE.CircleGeometry(r,32),material(0xd7c18f,.95));island.rotation.x=-Math.PI/2;island.position.set(x,.09,z);scene.add(island)
    for(let i=0;i<9;i++){const a=i/9*Math.PI*2,tx=x+Math.cos(a)*r*.68,tz=z+Math.sin(a)*r*.68;cylinder(tx,.9,tz,.14,1.8,0x79563a);const crown=new THREE.Mesh(new THREE.SphereGeometry(.85,10,8),material(0x357b51));crown.scale.set(1.25,.55,1);crown.position.set(tx,1.95,tz);scene.add(crown)}
  }
  const pier=new THREE.Mesh(new THREE.BoxGeometry(3,.28,22),material(0x8d765b));pier.position.set(800,.24,18);scene.add(pier)
  for(let z=10;z<=27;z+=5)box(800,.48,z,3.3,.16,.16,0xddd1b9,.8)

  // Region markers are visual landmarks, not hard world boundaries.
  for(const region of WORLD_REGIONS.slice(1)){
    const [x,z]=region.center
    const marker=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,.25,24),material(0xd5b46f,.45,.25))
    marker.position.set(x,.14,z+9);marker.userData.worldRegion=region.id;scene.add(marker)
    const beacon=new THREE.Mesh(new THREE.ConeGeometry(.75,2.4,8),material(0xe8d29b,.35,.25))
    beacon.position.set(x,1.45,z+9);beacon.userData.worldRegion=region.id;scene.add(beacon)
  }
}
