import * as THREE from 'three'

export type WorldRegion = {
  id: string
  name: string
  subtitle: string
  description: string
  center: [number, number]
  spawn: [number, number, number]
  travel: string
}

export const WORLD_REGIONS: WorldRegion[] = [
  {id:'island',name:'ADEVERSE Island',subtitle:'Your starting home',description:'The founder residence, personal offices, learning spaces and first social district.',center:[0,0],spawn:[0,0,7],travel:'Home base'},
  {id:'coastal-city',name:'Coastal City',subtitle:'Mainland · urban district',description:'A growing waterfront city with a skyline, roads, public square, marina and city life.',center:[130,0],spawn:[130,0,18],travel:'Road · car · motorcycle · flight'},
  {id:'rural-valley',name:'Rural Valley',subtitle:'Countryside · farms & villages',description:'Open countryside with village homes, farmland, a river crossing and rolling green hills.',center:[270,0],spawn:[270,0,18],travel:'Road · car · motorcycle'},
  {id:'forest-highlands',name:'Forest Highlands',subtitle:'Nature · forest & mountains',description:'A forest reserve with woodland trails, rocky highlands, a lake and mountain viewpoints.',center:[410,0],spawn:[410,0,18],travel:'Road · car · motorcycle · flight'}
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
  const terrain=new THREE.Mesh(new THREE.PlaneGeometry(560,180),material(0x557d57,1))
  terrain.rotation.x=-Math.PI/2;terrain.position.set(210,-.2,0);terrain.receiveShadow=true;scene.add(terrain)
  const road=material(0x3d4851,.95),edge=material(0xd8c8a5,.8)
  const mainRoad=new THREE.Mesh(new THREE.BoxGeometry(485,.12,5),road);mainRoad.position.set(210,.02,0);scene.add(mainRoad)
  for(let x=-25;x<450;x+=12){const dash=new THREE.Mesh(new THREE.BoxGeometry(5,.025,.13),edge);dash.position.set(x,.095,0);scene.add(dash)}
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
  // Region markers are visual landmarks, not hard world boundaries.
  for(const region of WORLD_REGIONS.slice(1)){
    const [x,z]=region.center
    const marker=new THREE.Mesh(new THREE.CylinderGeometry(2.2,2.2,.25,24),material(0xd5b46f,.45,.25))
    marker.position.set(x,.14,z+9);marker.userData.worldRegion=region.id;scene.add(marker)
    const beacon=new THREE.Mesh(new THREE.ConeGeometry(.75,2.4,8),material(0xe8d29b,.35,.25))
    beacon.position.set(x,1.45,z+9);beacon.userData.worldRegion=region.id;scene.add(beacon)
  }
}
