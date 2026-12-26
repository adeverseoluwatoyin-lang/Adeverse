import { useEffect, useRef, useState, type PointerEvent } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { ArrowLeft, Compass, MapPin, Maximize2, Minimize2, Move3D, RotateCcw, Sparkles, X, ChevronUp, ChevronDown } from 'lucide-react'
import './virtual-universe.css'
import OrientationControl from './OrientationControl'
import VirtualSocietyPanel from './VirtualSocietyPanel'
import VirtualEconomyPanel from './VirtualEconomyPanel'
import VirtualConnectionLounge from './VirtualConnectionLounge'
import {loadSociety} from './virtual-society'
import {supabase} from './lib/supabase'
import {WORLD_REGIONS,buildOpenWorldRegions} from './world-regions'
import {createRelationshipProfile,loadRelationshipProfile,saveRelationshipProfile,processRelationshipMessage,type RelationshipProfile} from './relationship-emotion-engine'

type Place = { id:string; title:string; subtitle:string; description:string; position:[number,number,number]; colour:number }
export type VirtualCharacter = {id:string;name:string;role:string;personality?:string;greeting:string;position:[number,number,number];outfit:number;gender:'Woman'|'Man';skin:number;hair:number;status?:string;origin?:string;heritage?:string;race?:string;languages?:string[];history?:string;relationshipType?:string;imageUrl?:string;relationshipGoals?:string;behaviourInstructions?:string}
const coreCharacters:VirtualCharacter[]=[
{gender:'Woman',skin:0x8a533d,hair:0x171216,id:'amara',name:'Amara',role:'Nigerian virtual friend',personality:'Warm, witty, curious and welcoming',origin:'Ibadan, Oyo State, Nigeria',heritage:'Yoruba heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['English','Yorùbá'],history:'A community radio producer who grew up around books, market conversations and family storytelling. She moved to Lagos for creative work and enjoys meeting people with different outlooks.',relationshipType:'Friend / potential romantic storyline',greeting:'Hey! Welcome to ADEVERSE. How has your day been?',position:[-3,0,2],outfit:0x238b78},
{gender:'Woman',skin:0x9a6048,hair:0x21151a,id:'zara',name:'Zara',role:'Nigerian virtual companion',personality:'Independent, direct, creative and ambitious',origin:'Enugu, Enugu State, Nigeria',heritage:'Igbo heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['English','Igbo'],history:'A product designer raised in a lively extended family. She loves sketching, technology, live music and debating ideas; she is independent and direct.',relationshipType:'Friend / potential romantic storyline',greeting:'Hello! I was just exploring the garden. What would you like to do?',position:[3,0,3],outfit:0xd27b9c},
{gender:'Man',skin:0xe0b28f,hair:0x34251f,id:'oliver',name:'Oliver',role:'British virtual friend',personality:'Calm, humorous, thoughtful and music-loving',origin:'Manchester, England, United Kingdom',heritage:'English cultural background · fictional identity',race:'White British · fictional self-description',languages:['English'],history:'A sound engineer from a working creative household. He follows independent music, supports local arts projects and uses dry humour when he feels comfortable.',relationshipType:'Friend',greeting:'Hi there! Fancy exploring somewhere or having a chat?',position:[-3,0,-5],outfit:0x547fb0},
{gender:'Woman',skin:0xe4b99b,hair:0x4a3026,id:'celine',name:'Céline',role:'French virtual friend',personality:'Expressive, observant and intellectually curious',origin:'Lyon, France',heritage:'French cultural background · fictional identity',race:'White European · fictional self-description',languages:['French','English'],history:'An illustrator who studied visual arts and now works between galleries and community workshops. She is expressive, observant and enjoys thoughtful disagreement.',relationshipType:'Friend / potential romantic storyline',greeting:'Bonjour! It is lovely to see you. What is on your mind?',position:[4,0,-5],outfit:0x9b78bd}
,{gender:'Woman',skin:0x75432f,hair:0x171216,id:'hauwa',name:'Hauwa',role:'Nigerian virtual friend · student journalist',origin:'Kano, Kano State, Nigeria',heritage:'Hausa heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Hausa','English'],history:'A student journalist who enjoys history, poetry and current affairs. Thoughtful but outspoken, she hopes to document everyday stories from northern Nigeria.',relationshipType:'Friend / potential romantic storyline',greeting:'Sannu! I am Hauwa. What has been on your mind today?',position:[-10,0,4],outfit:0xc08b55},
{gender:'Man',skin:0x8a533d,hair:0x21151a,id:'sani',name:'Sani',role:'Nigerian virtual friend · software technician',origin:'Zaria, Kaduna State, Nigeria',heritage:'Hausa heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Hausa','English'],history:'A patient software technician who mentors younger learners. He likes football and practical problem-solving, and becomes animated when discussing technology.',relationshipType:'Friend',greeting:'Ina kwana! I am Sani. How is your day going?',position:[10,0,4],outfit:0x547b61},
{gender:'Woman',skin:0x9a6048,hair:0x34251f,id:'aisha-f',name:'Aisha',role:'Nigerian virtual friend · veterinary student',origin:'Maiduguri, Borno State, Nigeria',heritage:'Kanuri heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Kanuri','Hausa','English'],history:'A veterinary student who volunteers at an animal-care initiative. Observant, adventurous and interested in environmental conservation.',relationshipType:'Friend',greeting:'Hello! I am Aisha. Have you ever visited the northeast?',position:[-12,0,-8],outfit:0x9b6681},
{gender:'Man',skin:0x75432f,hair:0x171216,id:'terna',name:'Terna',role:'Nigerian virtual friend · agricultural entrepreneur',origin:'Gboko, Benue State, Nigeria',heritage:'Tiv heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Tiv','English'],history:'An agricultural entrepreneur connecting small farms to markets. Sociable and energetic, he enjoys football, music and debating business ideas.',relationshipType:'Friend',greeting:'M sugh! What are you building or learning these days?',position:[12,0,-10],outfit:0x386b83},
{gender:'Woman',skin:0x8a533d,hair:0x21151a,id:'adaeze',name:'Adaeze',role:'Nigerian virtual friend · fashion maker',origin:'Owerri, Imo State, Nigeria',heritage:'Igbo heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Igbo','English'],history:'A fashion maker mixing contemporary streetwear with craft traditions. Bold, playful and ambitious; she values honest feedback.',relationshipType:'Friend / potential romantic storyline',greeting:'Ndewo! Tell me something you are passionate about.',position:[-15,0,12],outfit:0xd27b9c},
{gender:'Man',skin:0x9a6048,hair:0x34251f,id:'tunde',name:'Tunde',role:'Nigerian virtual friend · documentary photographer',origin:'Osogbo, Osun State, Nigeria',heritage:'Yoruba heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Yorùbá','English'],history:'A documentary photographer fascinated by architecture, oral history and street life. Reflective and observant, he asks questions before offering opinions.',relationshipType:'Friend',greeting:'Ẹ káàbọ̀! What stories should your town preserve?',position:[15,0,12],outfit:0x547fb0},
{gender:'Woman',skin:0x75432f,hair:0x171216,id:'ese',name:'Ese',role:'Nigerian virtual friend · conservation volunteer',origin:'Warri, Delta State, Nigeria',heritage:'Urhobo heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Urhobo','English'],history:'A conservation volunteer who loves swimming, spoken-word poetry and community organising. Warm with new people and protective of her boundaries.',relationshipType:'Friend',greeting:'Hello! What do you enjoy doing on a free day?',position:[-18,0,-2],outfit:0x3f817c},
{gender:'Man',skin:0x8a533d,hair:0x21151a,id:'tamuno',name:'Tamuno',role:'Nigerian virtual friend · sound engineer',origin:'Port Harcourt, Rivers State, Nigeria',heritage:'Ijaw heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Ịjọ','English','Nigerian Pidgin'],history:'A sound engineer and amateur drummer who cares about river conservation. Humorous and sociable, he brings people together through music.',relationshipType:'Friend',greeting:'How far! What music have you been listening to lately?',position:[18,0,-2],outfit:0x526e9d},
{gender:'Woman',skin:0x9a6048,hair:0x4a3026,id:'ima',name:'Ima',role:'Nigerian virtual friend · public health advocate',origin:'Uyo, Akwa Ibom State, Nigeria',heritage:'Ibibio heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Ibibio','English'],history:'A public health advocate who enjoys cooking and community theatre. Organised, empathetic and fond of friendly competition.',relationshipType:'Friend / potential romantic storyline',greeting:'Welcome! What is one thing you wish more people understood?',position:[-20,0,9],outfit:0x9b78bd},
{gender:'Man',skin:0x75432f,hair:0x171216,id:'osa',name:'Osa',role:'Nigerian virtual friend · museum guide',origin:'Benin City, Edo State, Nigeria',heritage:'Edo heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Edo','English'],history:'A museum guide who collects family stories and sketches historic buildings. Calm, precise and fond of evidence-based discussion.',relationshipType:'Friend',greeting:'Hello. Which part of history would you love to explore?',position:[20,0,9],outfit:0x8b7952},
{gender:'Woman',skin:0x8a533d,hair:0x21151a,id:'nana',name:'Nana',role:'Nigerian virtual friend · teacher and storyteller',origin:'Lokoja, Kogi State, Nigeria',heritage:'Nupe heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Nupe','English','Hausa'],history:'A secondary-school teacher who writes short stories and enjoys hiking. Patient, curious and mischievous with close friends.',relationshipType:'Friend',greeting:'What is a story you never get tired of telling?',position:[-22,0,-10],outfit:0x9a6b4e},
{gender:'Man',skin:0x9a6048,hair:0x34251f,id:'orhue',name:'Orhue',role:'Nigerian virtual friend · civil engineer',origin:'Makurdi, Benue State, Nigeria',heritage:'Idoma heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Idoma','English'],history:'A civil engineer who volunteers on neighbourhood improvement projects. Practical, loyal and enthusiastic about architecture and chess.',relationshipType:'Friend',greeting:'Do you enjoy planning, building or solving puzzles?',position:[22,0,-10],outfit:0x547b61},
{gender:'Woman',skin:0x75432f,hair:0x171216,id:'zainab',name:'Zainab',role:'Nigerian virtual friend · landscape ecologist',origin:'Yola, Adamawa State, Nigeria',heritage:'Fulani heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Fulfulde','Hausa','English'],history:'A landscape ecology graduate who enjoys birdwatching and languages. Independent, analytical and adventurous when exploring new places.',relationshipType:'Friend / potential romantic storyline',greeting:'Jam na? What place would you love to explore?',position:[0,0,19],outfit:0xc08b55},
{gender:'Man',skin:0x8a533d,hair:0x171216,id:'musa',name:'Musa',role:'Nigerian virtual friend · radio presenter',origin:'Minna, Niger State, Nigeria',heritage:'Gbagyi (Gwari) heritage · fictional self-described identity',race:'Black African · fictional self-description',languages:['Gbagyi','Hausa','English'],history:'A radio presenter focused on local innovation and everyday life. Outgoing on air, thoughtful in private and a curious listener.',relationshipType:'Friend',greeting:'What topic could keep you talking for hours?',position:[0,0,-20],outfit:0x386b83}

]
const generatedResidents:VirtualCharacter[]=loadSociety().map((person,index)=>{
 const angle=(index/48)*Math.PI*2,ring=index%3===0?13:index%3===1?16:9
 const palette=[0x386b83,0x9a6b4e,0x547b61,0x9b6681,0x8b7952,0x526e9d,0x6b658e,0x3f817c]
 return{id:person.id,name:person.name,role:person.occupation+' · '+person.origin,origin:person.origin,heritage:'Cultural background not yet specified',race:'Not specified',languages:['English'],history:'A resident profile awaiting a fuller fictional biography. Their personality is individually authored and is not inferred from their place of origin.',relationshipType:'Friend',personality:person.personality,greeting:'Hello, I am '+person.name+'. It is nice to meet you in ADEVERSE.',status:person.status,position:[Math.cos(angle)*ring,0,Math.sin(angle)*ring] as [number,number,number],outfit:palette[index%palette.length],gender:person.gender,skin:[0x8a533d,0x9a6048,0xb97858,0xe0b28f,0x75432f,0xe4b99b][index%6],hair:[0x171216,0x21151a,0x34251f,0x4a3026][index%4]}
})
export const virtualResidents:VirtualCharacter[]=[...coreCharacters,...generatedResidents]
const characters:VirtualCharacter[]=virtualResidents
const savedSetting=(key:string,fallback:string)=>{try{return localStorage.getItem(key)||fallback}catch{return fallback}}

const places:Place[] = [
 {id:'residence',title:'Founder Residence',subtitle:'Your private home',description:'The first personal landmark: a welcoming residence with a front terrace, garden, warm windows and a future interior you will be able to enter room by room.',position:[-8,0,-5],colour:0xe6b86b},
 {id:'executive',title:'Executive Tower',subtitle:'Personal command centre',description:'A dedicated building for your Personal Executive Office, planning, correspondence and personal administration.',position:[7,0,-5],colour:0x62b8ed},
 {id:'academy',title:'Learning & Academic Hall',subtitle:'Study and discovery',description:'A learning environment connected to your Academic Director’s Office, GPA Centre, Islamic Centre and future learning academy.',position:[-7,0,7],colour:0x75d5b0},
 {id:'research',title:'Science & Research Lab',subtitle:'Explore the sciences',description:'A future laboratory and research complex for virtual experiments, microscopy, scientific learning and discovery.',position:[7,0,7],colour:0x9e91f4},
 {id:'creative',title:'Creative Studios',subtitle:'Make things that matter',description:'A creative campus for A&S Ifemide Creations, photo and video editing, music production and writing.',position:[0,0,13],colour:0xe58bb7},
 {id:'recreation',title:'Recreation Pavilion',subtitle:'Rest, play and recharge',description:'A future entertainment and recreation zone for games, puzzles, music, films and interactive experiences.',position:[0,0,-14],colour:0xe8a76d},
 {id:'nigeria',title:'Lagos Social Garden',subtitle:'Nigeria · Social & Connection District',description:'A welcoming Nigerian-inspired outdoor meeting place with a shaded courtyard, garden seating, music corner and café terrace. A place to meet fictional Nigerian friends and, later, Nigerian AI companion characters.',position:[-14,0,-1],colour:0x48bd91},
 {id:'uk',title:'London Riverside Café',subtitle:'United Kingdom · Social & Connection District',description:'A cosy riverside café and promenade inspired by London, with warm indoor seating, a waterside walk and conversation corners for fictional international friends and future companion characters.',position:[14,0,-1],colour:0x78aeea},
 {id:'france',title:'Paris Arts Square',subtitle:'France · Social & Connection District',description:'An open European arts square with a small gallery café, public seating, flower planters and a relaxed place to meet fictional friends and future companion characters.',position:[-13,0,13],colour:0xd68fb5},
 {id:'uae',title:'Dubai Marina Lounge',subtitle:'United Arab Emirates · Social & Connection District',description:'A contemporary marina-side lounge with terrace seating, reflective water and skyline-inspired architecture. A fourth international meeting destination for fictional friends and future companion characters.',position:[13,0,13],colour:0xe6b86b},
]

function building(scene:THREE.Scene, place:Place, width:number, depth:number, height:number, roof:number) {
 const group = new THREE.Group()
 group.position.set(...place.position)
 group.userData.placeId=place.id
 const wall = new THREE.MeshStandardMaterial({color:0x26364a,roughness:.72,metalness:.12})
 const trim = new THREE.MeshStandardMaterial({color:place.colour,roughness:.38,metalness:.25})
 const glass = new THREE.MeshStandardMaterial({color:0x8bd9ee,emissive:0x163b55,emissiveIntensity:.7,roughness:.2,metalness:.35})
 const base = new THREE.Mesh(new THREE.BoxGeometry(width+.65,.35,depth+.65),new THREE.MeshStandardMaterial({color:0x526174,roughness:.85}))
 base.position.y=.18;group.add(base)
 const body = new THREE.Mesh(new THREE.BoxGeometry(width,height,depth),wall)
 body.position.y=height/2+.35;body.castShadow=true;body.receiveShadow=true;group.add(body)
 const roofMesh = new THREE.Mesh(roof===1?new THREE.ConeGeometry(Math.max(width,depth)*.72,1.65,4):new THREE.BoxGeometry(width+.35,.3,depth+.35),trim)
 roofMesh.position.y=height+.65;roofMesh.rotation.y=Math.PI/4;roofMesh.castShadow=true;group.add(roofMesh)
 const floors=Math.max(1,Math.floor(height/1.45))
 for(let f=0;f<floors;f++) for(let side=0;side<2;side++) for(let i=0;i<3;i++){
  const x=-width*.32+i*width*.32, z=side===0?depth/2+.012:-depth/2-.012
  const pane=new THREE.Mesh(new THREE.BoxGeometry(.55,.62,.055),glass)
  pane.position.set(x,.9+f*1.35,z);group.add(pane)
 }
 const door=new THREE.Mesh(new THREE.BoxGeometry(.85,1.7,.12),trim);door.position.set(0,1.2,depth/2+.09);group.add(door)
 const sign=new THREE.Mesh(new THREE.BoxGeometry(Math.min(width,4),.28,.18),trim);sign.position.set(0,height+.15,depth/2+.14);group.add(sign)
 if(place.id==='residence'){
  // Warm limestone facade, full-height glazing, cantilevered balcony and a visible garage bay.
  wall.color.set(0xb9a68d);wall.roughness=.84
  const stone=new THREE.MeshStandardMaterial({color:0xd0bea4,roughness:.9})
  const darkFrame=new THREE.MeshStandardMaterial({color:0x263746,roughness:.36,metalness:.5})
  const clearGlass=new THREE.MeshPhysicalMaterial({color:0x9fc9d8,roughness:.12,metalness:.18,transparent:true,opacity:.58,transmission:.18})
  const frontGlass=new THREE.Mesh(new THREE.BoxGeometry(width*.66,height*.58,.065),clearGlass)
  frontGlass.position.set(0,height*.58+.35,depth/2+.055);group.add(frontGlass)
  for(const x of [-width*.34,width*.34]){
   const frame=new THREE.Mesh(new THREE.BoxGeometry(.12,height*.62,.1),darkFrame);frame.position.set(x,height*.57+.35,depth/2+.11);group.add(frame)
  }
  const balcony=new THREE.Mesh(new THREE.BoxGeometry(width*.82,.2,1.05),stone)
  balcony.position.set(0,height*.62+.25,depth/2+.52);balcony.castShadow=true;group.add(balcony)
  const rail=new THREE.Mesh(new THREE.BoxGeometry(width*.8,.72,.055),new THREE.MeshPhysicalMaterial({color:0xc6e0e8,transparent:true,opacity:.48,roughness:.12,metalness:.2}))
  rail.position.set(0,height*.62+.72,depth/2+.98);group.add(rail)
  for(const x of [-width*.37,width*.37]){
   const column=new THREE.Mesh(new THREE.BoxGeometry(.28,height*.8,.28),stone);column.position.set(x,height*.4+.35,depth/2+.2);column.castShadow=true;group.add(column)
  }
  const garage=new THREE.Mesh(new THREE.BoxGeometry(width*.34,1.75,.09),darkFrame)
  garage.position.set(width*.31,1.25,depth/2+.07);group.add(garage)
  for(let i=0;i<5;i++){
   const slat=new THREE.Mesh(new THREE.BoxGeometry(width*.31,.045,.11),new THREE.MeshStandardMaterial({color:0x9aabb2,metalness:.35,roughness:.55}))
   slat.position.set(width*.31,.58+i*.27,depth/2+.13);group.add(slat)
  }
  const terrace=new THREE.Mesh(new THREE.BoxGeometry(width+2,.12,2.4),stone);terrace.position.set(0,.27,depth/2+1.35);group.add(terrace)
 }
 group.traverse(o=>{if((o as THREE.Mesh).isMesh){o.userData.placeId=place.id}})
 scene.add(group)
 return group
}


function socialDistrict(scene:THREE.Scene){
 const mat=(colour:number,roughness=.75,metalness=0)=>new THREE.MeshStandardMaterial({color:colour,roughness,metalness})
 const add=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,rotationY=0)=>{
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.rotation.y=rotationY;mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh
 }
 const table=(x:number,z:number,accent:number)=>{
  add(new THREE.CylinderGeometry(.58,.58,.12,18),mat(0x9a7652),x,.82,z)
  add(new THREE.CylinderGeometry(.07,.09,.78,10),mat(0x4d5c68),x,.42,z)
  add(new THREE.BoxGeometry(.12,.12,.12),mat(accent),x,.96,z)
 }
 const bench=(x:number,z:number)=>{
  add(new THREE.BoxGeometry(1.8,.14,.52),mat(0x9a704d),x,.58,z)
  add(new THREE.BoxGeometry(1.8,.13,.12),mat(0x9a704d),x,.98,z-.2)
  for(const dx of [-.68,.68])add(new THREE.BoxGeometry(.12,.55,.12),mat(0x45576a),x+dx,.3,z)
 }
 const lamp=(x:number,z:number)=>{
  add(new THREE.CylinderGeometry(.045,.075,2.5,8),mat(0x526171,.4,.65),x,1.25,z)
  add(new THREE.SphereGeometry(.17,12,10),new THREE.MeshStandardMaterial({color:0xffd38a,emissive:0xffb94d,emissiveIntensity:1.5}),x,2.55,z)
 }
 // Nigeria: shaded courtyard cafe and communal seating.
 add(new THREE.CylinderGeometry(2.9,2.9,.18,8),mat(0xc68d45),-14,3.45,4,Math.PI/8)
 for(let i=0;i<4;i++)add(new THREE.CylinderGeometry(.09,.12,3.2,8),mat(0x79583b),-16.2+(i%2)*4.4,1.65,1.9+Math.floor(i/2)*4.2)
 for(const [x,z] of [[-15.3,3],[-12.7,3],[-15.3,5.4],[-12.7,5.4]])table(x,z,0x2b9c70)
 bench(-17.2,6.1);bench(-11.1,1.8)
 // United Kingdom: riverside promenade, water and bridge.
 add(new THREE.BoxGeometry(8,.08,5.5),mat(0x328ba2,.22,.35),14,.02,5)
 add(new THREE.BoxGeometry(8.5,.18,.32),mat(0xc5b99f),14,.35,1.95)
 add(new THREE.BoxGeometry(8.5,.18,.32),mat(0xc5b99f),14,.35,8.05)
 add(new THREE.TorusGeometry(2.1,.12,8,28,Math.PI),mat(0xb8c6d2,.4,.65),14,.75,5,Math.PI)
 table(11.2,5,0x6d91c9);table(16.7,5,0x6d91c9);lamp(10.5,1.5);lamp(17.4,1.5)
 // France: art square, sculpture, flower planters and cafe tables.
 add(new THREE.CylinderGeometry(1.05,1.2,.3,24),mat(0xb9a58e),-13,.22,18)
 add(new THREE.CylinderGeometry(.17,.24,2.2,12),mat(0xc5a4a9,.35,.5),-13,1.4,18)
 add(new THREE.TorusGeometry(.72,.12,10,28),mat(0xe2b7c3,.3,.55),-13,2.35,18,.45)
 for(const [x,z] of [[-16,16],[-10,16],[-16,21],[-10,21]]){
  add(new THREE.CylinderGeometry(.52,.58,.55,12),mat(0xb77b67),x,.28,z)
  add(new THREE.IcosahedronGeometry(.42,1),mat(0xd77d9e),x,.85,z)
 }
 table(-15.8,18.5,0xd48ba8);table(-10.4,18.5,0xd48ba8);bench(-13,22)
 // UAE: marina boardwalk, water and skyline-inspired towers.
 add(new THREE.BoxGeometry(9,.08,5.8),mat(0x247f9c,.2,.4),13,.03,19)
 add(new THREE.BoxGeometry(9.2,.22,.3),mat(0xd7c7a8),13,.3,15.95)
 add(new THREE.BoxGeometry(9.2,.22,.3),mat(0xd7c7a8),13,.3,22.05)
 for(const [x,h,w] of [[9,5.5,1.25],[11,8,1.45],[15,6.5,1.35],[17,4.7,1.2]]){
  add(new THREE.BoxGeometry(w,h,w),mat(0x405d78,.35,.4),x,h/2,25)
  add(new THREE.BoxGeometry(w+.12,.12,w+.12),mat(0xd7b46e,.3,.55),x,h+.08,25)
 }
 table(10.5,19,0xe2b76d);table(15.5,19,0xe2b76d);bench(13,23)
 for(const [x,z] of [[-18,-5],[-10,-5],[10,-5],[18,-5],[-18,8],[-8,19],[8,19],[18,8]])lamp(x,z)
}



function residenceCourtyard(scene:THREE.Scene){
 const material=(colour:number,roughness=.82,metalness=0)=>new THREE.MeshStandardMaterial({color:colour,roughness,metalness})
 const add=(geometry:THREE.BufferGeometry,mat:THREE.Material,x:number,y:number,z:number,rotation=0)=>{
  const mesh=new THREE.Mesh(geometry,mat);mesh.position.set(x,y,z);mesh.rotation.y=rotation;mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh
 }
 // A broad stone arrival path leads from the residence terrace into the garden.
 add(new THREE.BoxGeometry(2.35,.12,8.8),material(0xb9aa94),-8,.08,4.15)
 for(let z=.2;z<8.2;z+=1.35)add(new THREE.BoxGeometry(2.48,.025,.055),material(0x8f806d),-8,.15,z)
 // Warm limestone driveway and discreet parking apron.
 add(new THREE.BoxGeometry(5.8,.1,4.2),material(0x9f9b91),-3.5,.06,-1.8)
 for(let x=-5.7;x<=-1.3;x+=4.4)add(new THREE.BoxGeometry(.08,.015,3.5),material(0xe5dfd3),x,.125,-1.8)
 // Layered planting beds, low clipped hedges and flowering borders.
 for(const side of [-1,1]){
  const x=-8+side*4.25
  add(new THREE.BoxGeometry(2.3,.24,7.2),material(0x746b58),x,.13,3.6)
  add(new THREE.BoxGeometry(2.12,.13,6.95),material(0x435d43),x,.28,3.6)
  for(let n=0;n<9;n++){
   const z=.55+n*.76
   add(new THREE.SphereGeometry(.43,12,10),material(n%2?0x477b50:0x5b8957),x+Math.sin(n*1.7)*.25,.72,z)
   add(new THREE.SphereGeometry(.12,10,8),material(n%3?0xe6b6a1:0xe7c66f),x+Math.sin(n*1.7)*.25,.99,z+.18)
  }
  // Tall ornamental palms frame the courtyard without blocking the façade.
  for(const z of [-.2,7.5]){
   const px=x+side*.2
   add(new THREE.CylinderGeometry(.16,.24,3.1,10),material(0x806044),px,1.55,z)
   for(let leaf=0;leaf<7;leaf++){
    const angle=leaf/7*Math.PI*2
    const frond=add(new THREE.ConeGeometry(.18,1.55,7),material(0x39734c),px+Math.cos(angle)*.62,3.15+Math.sin(angle)*.12,z+Math.sin(angle)*.62,Math.PI/2-angle)
    frond.scale.set(1,.45,1)
   }
  }
 }
 // Two sculptural stone planters and a calm seating nook.
 for(const x of [-10.2,-5.8]){
  add(new THREE.CylinderGeometry(.52,.42,.5,16),material(0xc8b69a),x,.32,-.1)
  add(new THREE.SphereGeometry(.48,12,10),material(0x477b50),x,.82,-.1)
 }
 add(new THREE.BoxGeometry(2.1,.16,.55),material(0x795b43),-8,.58,9.1)
 for(const x of [-8.75,-7.25])add(new THREE.BoxGeometry(.12,.55,.12),material(0x4c5354),x,.3,9.1)
 // Low bollard lights define the path and add a warm evening arrival glow.
 const glow=material(0xffd18a,.35,.15);glow.emissive=new THREE.Color(0xffb84d);glow.emissiveIntensity=1.1
 for(const x of [-9.55,-6.45])for(const z of [1.1,3.9,6.7]){
  add(new THREE.CylinderGeometry(.07,.09,.62,10),material(0x414b50,.4,.55),x,.31,z)
  add(new THREE.SphereGeometry(.13,10,8),glow,x,.67,z)
 }
}

function addWorldFeatures(scene:THREE.Scene){
 const mat=(colour:number,roughness=.8,metalness=0)=>new THREE.MeshStandardMaterial({color:colour,roughness,metalness})
 const add=(g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,rot=0)=>{
  const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.y=rot;o.castShadow=true;o.receiveShadow=true;scene.add(o);return o
 }
 // Curving river channel along the island's eastern edge with banks and animated-looking water surface.
 const waterMat=mat(0x168eaf,.18,.28);waterMat.transparent=true;waterMat.opacity=.88
 const river=add(new THREE.BoxGeometry(5,.09,39),waterMat,22,-.015,0)
 river.rotation.y=.14;river.userData.worldFeature='river'
 for(const z of [-17,-9,0,9,17])add(new THREE.BoxGeometry(6,.24,1.1),mat(0x9b886b),22,.02,z,.14)
 // Swimming pool and tiled deck near recreation district.
 add(new THREE.BoxGeometry(10,.3,7),mat(0xd8d4c7),-19,.12,-13)
 const pool=add(new THREE.BoxGeometry(8.9,.12,5.9),mat(0x159ec2,.16,.3),-19,.18,-13)
 pool.userData.worldFeature='swimming-pool'
 for(const x of [-23.6,-14.4])for(const z of [-15.8,-10.2])add(new THREE.CylinderGeometry(.12,.12,.65,10),mat(0xeee7d8),x,.48,z)
 // Road loop and connecting lanes; dark asphalt with light edge lines.
 const roadMat=mat(0x303b49,.95),lineMat=mat(0xe4d6aa,.7)
 add(new THREE.BoxGeometry(2.8,.07,48),roadMat,-23,.03,0)
 add(new THREE.BoxGeometry(48,.07,2.8),roadMat,0,.03,23)
 add(new THREE.BoxGeometry(2.8,.07,48),roadMat,23,.03,0)
 add(new THREE.BoxGeometry(48,.07,2.8),roadMat,0,.03,-23)
 for(let z=-20;z<=20;z+=4)add(new THREE.BoxGeometry(.08,.012,1.5),lineMat,-23,.075,z)
 for(let x=-20;x<=20;x+=4)add(new THREE.BoxGeometry(1.5,.012,.08),lineMat,x,.075,23)
 // Transport hub, parking, helipad and a small airstrip.
 add(new THREE.BoxGeometry(10,.22,7),mat(0x66717b),-18,.14,18)
 add(new THREE.CylinderGeometry(4.2,4.2,.18,32),mat(0x394a5d),17,.12,-18)
 add(new THREE.BoxGeometry(2.1,.08,8),mat(0x26313e),17,.23,-18)
 const h=add(new THREE.CylinderGeometry(2.7,2.7,.12,32),mat(0x303b4b),17,.28,-18);h.userData.worldFeature='helipad'
 add(new THREE.BoxGeometry(8,.04,24),mat(0x4a5968),-18,.06,18)
 // Distinct parked transport models: compact car, motorcycle and passenger aircraft.
 const car=new THREE.Group();car.userData.transport='car';car.position.set(-18,.3,16)
 const body=new THREE.Mesh(new THREE.BoxGeometry(2.8,.65,1.35),mat(0x236eaa,.35,.45));body.position.y=.45;car.add(body)
 const cabin=new THREE.Mesh(new THREE.BoxGeometry(1.35,.62,1.12),mat(0x91c9df,.2,.4));cabin.position.set(-.15,.98,0);car.add(cabin)
 for(const x of [-.9,.9])for(const z of [-.72,.72]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.28,.28,.16,16),mat(0x14191e));w.rotation.x=Math.PI/2;w.position.set(x,.28,z);car.add(w)}
 car.traverse(o=>{o.userData.transport='car'});scene.add(car)
 const bike=new THREE.Group();bike.userData.transport='motorcycle';bike.position.set(-14,.2,16)
 const frame=mat(0xc84c36,.35,.45),rubber=mat(0x11161c)
 for(const x of [-.72,.72]){const w=new THREE.Mesh(new THREE.TorusGeometry(.31,.07,8,18),rubber);w.position.set(x,.35,0);bike.add(w)}
 const seat=new THREE.Mesh(new THREE.BoxGeometry(.95,.16,.38),frame);seat.position.y=.82;bike.add(seat)
 const handle=new THREE.Mesh(new THREE.BoxGeometry(.72,.08,.08),mat(0xadb7bf,.35,.65));handle.position.set(-.65,1.02,0);bike.add(handle);bike.traverse(o=>{o.userData.transport='motorcycle'});scene.add(bike)
 const plane=new THREE.Group();plane.userData.transport='airplane';plane.position.set(-18,.2,21)
 const fuselage=new THREE.Mesh(new THREE.CylinderGeometry(.28,.38,5.2,12),mat(0xe7e9ed,.4,.3));fuselage.rotation.x=Math.PI/2;plane.add(fuselage)
 const wings=new THREE.Mesh(new THREE.BoxGeometry(8,.12,1.05),mat(0x8ba6ba,.45,.3));plane.add(wings)
 const tail=new THREE.Mesh(new THREE.BoxGeometry(2.2,.1,.65),mat(0x8ba6ba));tail.position.z=2;plane.add(tail);plane.traverse(o=>{o.userData.transport='airplane'});scene.add(plane)
 // Trees and deck details around the waterside.
 for(const [x,z] of [[-24,-16],[-14,-17],[20,-12],[24,12]]){add(new THREE.CylinderGeometry(.13,.2,2.2,8),mat(0x76543a),x,1,z);add(new THREE.SphereGeometry(1.05,12,10),mat(0x387c58),x,2.45,z)}
 return {car,bike,plane}
}

function makeCharacter(scene:THREE.Scene,c:VirtualCharacter){
 const root=new THREE.Group();root.position.set(...c.position);root.userData.characterId=c.id
 const skin=new THREE.MeshStandardMaterial({color:c.skin,roughness:.82}),outfit=new THREE.MeshStandardMaterial({color:c.outfit,roughness:.7}),dark=new THREE.MeshStandardMaterial({color:0x273449,roughness:.78}),hair=new THREE.MeshStandardMaterial({color:c.hair,roughness:.94})
 const variant=c.id.split('').reduce((sum,ch)=>sum+ch.charCodeAt(0),0)
 const accentPalette=[0xd2ad76,0xb8c7cf,0x8caa91,0xc58c91,0x8798c5,0xd4c4a8]
 const accent=new THREE.MeshStandardMaterial({color:accentPalette[variant%accentPalette.length],roughness:.58})
 const add=(geometry:THREE.BufferGeometry,material:THREE.Material,x:number,y:number,z:number,parent:THREE.Object3D=root)=>{
  const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh
 }
 // A more complete procedural resident rig: neck, shoulders, shaped clothing, hands,
 // shoes and facial landmarks make the fallback population read as people, not tokens.
 const torso=new THREE.Group();torso.position.y=1.08;root.add(torso)
 add(new THREE.CapsuleGeometry(.31,.67,5,10),outfit,0,.02,0,torso)
 add(new THREE.CylinderGeometry(.105,.12,.2,12),skin,0,.49,0,torso)
 const collar=add(new THREE.TorusGeometry(.135,.035,7,18),accent,0,.39,.02,torso);collar.rotation.x=Math.PI/2
 if(variant%4===0){
  const jacket=new THREE.MeshStandardMaterial({color:accentPalette[(variant+2)%accentPalette.length],roughness:.74})
  for(const side of [-1,1]){
   const panel=add(new THREE.BoxGeometry(.16,.58,.055),jacket,side*.205,-.02,.258,torso);panel.rotation.z=side*.12
   const lapel=add(new THREE.BoxGeometry(.12,.27,.045),accent,side*.105,.22,.29,torso);lapel.rotation.z=side*.42
  }
 }else if(variant%4===1){
  add(new THREE.BoxGeometry(.075,.5,.035),accent,0,-.02,.295,torso)
  for(let b=0;b<3;b++)add(new THREE.SphereGeometry(.025,8,6),dark,0,.16-b*.16,.33,torso)
 }else if(variant%4===2){
  const tunic=add(new THREE.CylinderGeometry(.28,.39,.78,12),outfit,0,-.35,0,torso);tunic.position.y=-.36
  add(new THREE.BoxGeometry(.075,.54,.035),accent,0,-.02,.3,torso)
 }else{
  add(new THREE.BoxGeometry(.52,.12,.035),accent,0,-.23,.275,torso)
 }
 const headGroup=new THREE.Group();headGroup.position.y=1.78;root.add(headGroup)
 const head=add(new THREE.SphereGeometry(.245,20,16),skin,0,0,0,headGroup)
 // Ears, nose, brows and eyes give each face more readable structure.
 for(const side of [-1,1])add(new THREE.SphereGeometry(.055,10,8),skin,side*.235,-.015,0,headGroup)
 add(new THREE.ConeGeometry(.045,.13,8),skin,0,-.015,.235,headGroup)
 const eyeMat=new THREE.MeshStandardMaterial({color:0x211b1b,roughness:.42})
 const browMat=new THREE.MeshStandardMaterial({color:c.hair,roughness:.95})
 for(const x of [-.085,.085]){
  add(new THREE.SphereGeometry(.027,10,8),eyeMat,x,.035,.216,headGroup)
  const brow=add(new THREE.BoxGeometry(.075,.018,.025),browMat,x,.09,.218,headGroup);brow.rotation.z=x<0?-.12:.12
 }
 const mouth=add(new THREE.TorusGeometry(.047,.009,6,14,Math.PI),new THREE.MeshStandardMaterial({color:0x743e42}),0,-.09,.22,headGroup);mouth.rotation.z=Math.PI
 // Hair silhouettes vary deterministically between close-cropped, swept, braided and coiled looks.
 const cap=add(new THREE.SphereGeometry(.255,16,12,0,Math.PI*2,0,Math.PI*.58),hair,0,.075,-.025,headGroup);cap.scale.set(1.02,.9,1)
 if(variant%4===0){
  const back=add(new THREE.SphereGeometry(.24,14,12),hair,0,-.11,-.12,headGroup);back.scale.set(.92,1.1,.8)
  for(let n=0;n<5;n++){const braid=add(new THREE.CapsuleGeometry(.035,.36+(n%2)*.08,3,6),hair,-.18+n*.09,-.28,-.09,headGroup);braid.rotation.z=(n-2)*.08}
 }else if(variant%4===1){
  for(const side of [-1,1]){const curl=add(new THREE.SphereGeometry(.12,10,8),hair,side*.17,.17,-.01,headGroup);curl.scale.set(1,.85,1)}
 }else if(variant%4===2){
  const swept=add(new THREE.SphereGeometry(.2,14,10),hair,.035,.17,-.045,headGroup);swept.scale.set(1,.52,.8);swept.rotation.z=-.18
 }else{
  for(const side of [-1,1]){const sideLock=add(new THREE.CapsuleGeometry(.055,.28,3,7),hair,side*.205,-.12,-.055,headGroup);sideLock.rotation.z=side*.12}
 }
 const armL=new THREE.Group();armL.position.set(-.34,1.34,0);root.add(armL)
 const armR=new THREE.Group();armR.position.set(.34,1.34,0);root.add(armR)
 for(const [arm,side] of [[armL,-1],[armR,1]] as const){
  const sleeve=add(new THREE.CapsuleGeometry(.09,.43,4,8),outfit,side*.025,-.24,0,arm);sleeve.rotation.z=side*.12
  add(new THREE.SphereGeometry(.095,10,8),skin,side*.025,-.53,.005,arm)
  add(new THREE.TorusGeometry(.085,.018,6,12),accent,side*.025,-.43,0,arm)
 }
 const legs:THREE.Mesh[]=[]
 for(const x of [-.13,.13]){
  const legGroup=new THREE.Group();legGroup.position.set(x,.43,0);root.add(legGroup)
  const leg=add(new THREE.CapsuleGeometry(.105,.43,4,8),dark,0,-.16,0,legGroup);legs.push(leg)
  add(new THREE.SphereGeometry(.105,10,8),dark,0,-.35,.055,legGroup)
  add(new THREE.BoxGeometry(.16,.09,.27),new THREE.MeshStandardMaterial({color:variant%3===0?0x6d5542:0x20252b,roughness:.84}),0,-.4,.09,legGroup)
 }
 if(variant%5===0){
  const pendant=add(new THREE.SphereGeometry(.045,10,8),accent,0,.55,.19,torso);pendant.scale.set(.7,1.35,.5)
 }
 root.traverse(o=>{if((o as THREE.Mesh).isMesh){o.userData.characterId=c.id}})
 scene.add(root)
 return {root,armL,armR,head,legs}
}

function makeFounderAvatar(){
 const root=new THREE.Group()
 const skin=new THREE.MeshStandardMaterial({color:0x75432f,roughness:.86})
 const shirt=new THREE.MeshStandardMaterial({color:0xf1eee4,roughness:.8})
 shirt.name='founder-shirt'
 const trousers=new THREE.MeshStandardMaterial({color:0x17243a,roughness:.85})
 const green=new THREE.MeshStandardMaterial({color:0x087b50,roughness:.72})
 const red=new THREE.MeshStandardMaterial({color:0xb52e3a,roughness:.72})
 const hair=new THREE.MeshStandardMaterial({color:0x171719,roughness:1})
 const shoe=new THREE.MeshStandardMaterial({color:0x17191d,roughness:.85})
 const add=(g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number,parent:THREE.Group=root)=>{
  const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o
 }
 const torso=new THREE.Group();torso.position.y=1.12;root.add(torso)
 add(new THREE.CapsuleGeometry(.34,.72,5,12),shirt,0,.08,0,torso)
 // Green collar and the distinctive red/green shirt bands from the reference photo.
 const collar=add(new THREE.TorusGeometry(.19,.055,8,24),green,0,.47,.025,torso);collar.rotation.x=Math.PI/2
 add(new THREE.BoxGeometry(.69,.12,.035),red,0,-.02,.29,torso)
 add(new THREE.BoxGeometry(.69,.105,.04),green,0,-.16,.29,torso)
 add(new THREE.BoxGeometry(.055,.62,.035),new THREE.MeshStandardMaterial({color:0xe5e0d6}),0,-.04,.32,torso)

 // Layered wardrobe pieces. Each outfit is a distinct 3D clothing layer, not merely a shirt recolour.
 const wardrobe:Record<string,THREE.Group>={}
 const makeOutfit=(id:string,body:number,sleeve:number,extra?:'coat'|'tie'|'traditional'|'hoodie'|'sport')=>{
  const g=new THREE.Group();g.name='outfit-'+id;torso.add(g);wardrobe[id]=g
  const fabric=new THREE.MeshStandardMaterial({color:body,roughness:.88})
  const trim=new THREE.MeshStandardMaterial({color:sleeve,roughness:.72})
  const piece=new THREE.Mesh(new THREE.CapsuleGeometry(extra==='traditional'?.47:.355,extra==='traditional'?.85:.72,5,12),fabric);piece.position.set(0,.02,.015);g.add(piece)
  if(extra==='coat'||extra==='traditional'){
   const front=new THREE.Mesh(new THREE.BoxGeometry(.17,.85,.035),trim);front.position.set(0,-.12,.355);g.add(front)
   for(const x of [-.4,.4]){const sleeveMesh=new THREE.Mesh(new THREE.CapsuleGeometry(extra==='traditional'?.16:.105,.5,4,8),fabric);sleeveMesh.position.set(x,-.16,0);sleeveMesh.rotation.z=x<0?-.12:.12;g.add(sleeveMesh)}
  }
  if(extra==='tie'){const tie=new THREE.Mesh(new THREE.ConeGeometry(.07,.58,4),trim);tie.position.set(0,.02,.38);tie.rotation.x=-.08;g.add(tie)}
  if(extra==='hoodie'){const hood=new THREE.Mesh(new THREE.SphereGeometry(.2,12,8,0,Math.PI*2,0,Math.PI*.55),fabric);hood.position.set(0,.48,-.12);g.add(hood)}
  if(extra==='sport'){for(const x of [-.38,.38]){const stripe=new THREE.Mesh(new THREE.BoxGeometry(.035,.6,.025),trim);stripe.position.set(x,-.12,.31);g.add(stripe)}}
  g.visible=false
 }
 makeOutfit('casual',0x2f6f83,0xe5e5e5,'hoodie')
 makeOutfit('office',0x202a39,0xb88c4c,'tie')
 makeOutfit('lab',0xf4f5f1,0x35a79c,'coat')
 makeOutfit('occasion',0x17191f,0xd1b16c,'tie')
 makeOutfit('traditional',0xeee2c8,0x16734d,'traditional')
 makeOutfit('sports',0x1e5b9a,0xe8f0ff,'sport')
 makeOutfit('sleepwear',0x778ca8,0xd8e2ef)
 makeOutfit('business-casual',0x637a8c,0xf1eee4)
 makeOutfit('scrubs',0x2b9b91,0xd9f2ee,'sport')
 makeOutfit('chef',0xf4f0e5,0x252a31,'coat')
 makeOutfit('winter',0x394e68,0xb6d1e7,'hoodie')
 makeOutfit('beach',0xe4c58e,0x2c9da0)
 makeOutfit('uniform',0x263f68,0xe0e7f1,'coat')
 makeOutfit('tuxedo',0x11151d,0xc8a65e,'tie')
 makeOutfit('wedding',0xf2eee5,0xb68a42,'tie')
 makeOutfit('agbada',0xf0e4c8,0x16734d,'traditional')
 makeOutfit('kaftan',0xddd2b9,0x8b6b43,'traditional')
 makeOutfit('academic-gown',0x202a39,0xb88c4c,'coat')
 makeOutfit('lab-ppe',0xf5f6f2,0x35a79c,'coat')
 makeOutfit('swimwear',0x167e9a,0xe8f0ff)
 makeOutfit('denim',0x315578,0x8ba4c0)
 makeOutfit('polo',0x2b795f,0xf1eee4)
 makeOutfit('smart-casual',0x536477,0xd8dfe7)

 // Mix-and-match clothing pieces: tops, bottoms and footwear are independently selectable.
 const clothingPieces:{tops:Record<string,THREE.Group>;bottoms:Record<string,THREE.Group>;footwear:Record<string,THREE.Group>}={tops:{},bottoms:{},footwear:{}}
 const makeTop=(id:string,colour:number,style:'shirt'|'jacket'|'hoodie'|'traditional'='shirt')=>{
  const g=new THREE.Group();g.name='top-'+id;torso.add(g);clothingPieces.tops[id]=g
  const fabric=new THREE.MeshStandardMaterial({color:colour,roughness:.86})
  const shell=new THREE.Mesh(new THREE.CapsuleGeometry(style==='traditional'?.46:.355,style==='traditional'?.86:.72,5,12),fabric);shell.position.set(0,.08,.018);g.add(shell)
  if(style==='jacket'||style==='traditional'){
   const front=new THREE.Mesh(new THREE.BoxGeometry(.12,.82,.045),new THREE.MeshStandardMaterial({color:0xd6bd8a,roughness:.7}));front.position.set(0,-.12,.36);g.add(front)
   for(const x of [-.4,.4]){const sleeve=new THREE.Mesh(new THREE.CapsuleGeometry(.13,.52,4,8),fabric);sleeve.position.set(x,-.13,0);g.add(sleeve)}
  }
  if(style==='hoodie'){const hood=new THREE.Mesh(new THREE.SphereGeometry(.2,12,8,0,Math.PI*2,0,Math.PI*.55),fabric);hood.position.set(0,.48,-.12);g.add(hood)}
  g.visible=false
 }
 const makeBottom=(id:string,colour:number,style:'trousers'|'shorts'='trousers')=>{
  const g=new THREE.Group();g.name='bottom-'+id;root.add(g);clothingPieces.bottoms[id]=g
  const fabric=new THREE.MeshStandardMaterial({color:colour,roughness:.88})
  for(const x of [-.16,.16]){const leg=new THREE.Mesh(new THREE.CapsuleGeometry(style==='shorts'?.12:.125,style==='shorts'?.24:.58,4,8),fabric);leg.position.set(x,style==='shorts'?.25:.27,0);g.add(leg)}
  g.visible=false
 }
 const makeFootwear=(id:string,colour:number)=>{
  const g=new THREE.Group();g.name='footwear-'+id;root.add(g);clothingPieces.footwear[id]=g
  const mat=new THREE.MeshStandardMaterial({color:colour,roughness:.72})
  for(const x of [-.16,.16]){const shoeMesh=new THREE.Mesh(new THREE.BoxGeometry(.26,.15,.45),mat);shoeMesh.position.set(x,-.08,.12);g.add(shoeMesh)}
  g.visible=false
 }
 makeTop('t-shirt',0x2f6f83);makeTop('polo-shirt',0x287a5c);makeTop('dress-shirt',0xe8e8e3);makeTop('hoodie',0x315b7c,'hoodie');makeTop('blazer',0x202a39,'jacket');makeTop('lab-coat',0xf4f5f1,'jacket');makeTop('scrubs-top',0x2b9b91);makeTop('agbada-top',0xeee2c8,'traditional');makeTop('kaftan-top',0xddd2b9,'traditional');makeTop('sports-jersey',0x1e5b9a);makeTop('sweater',0x536477)
 makeBottom('jeans',0x315578);makeBottom('formal-trousers',0x17243a);makeBottom('chinos',0x9b805c);makeBottom('joggers',0x394e68);makeBottom('shorts',0x637f91,'shorts');makeBottom('scrub-trousers',0x2b9b91);makeBottom('traditional-trousers',0xeee2c8)
 makeFootwear('sneakers',0xe8e8e8);makeFootwear('formal-shoes',0x17191d);makeFootwear('boots',0x574333);makeFootwear('sandals',0x9a805b)

 const headGroup=new THREE.Group();headGroup.position.set(0,1.88,0);root.add(headGroup)
 add(new THREE.SphereGeometry(.255,24,18),skin,0,0,0,headGroup)
 add(new THREE.SphereGeometry(.258,24,12,0,Math.PI*2,0,Math.PI*.48),hair,0,.075,-.025,headGroup)
 // ears, eyes, nose and a subtle smile.
 for(const x of [-.26,.26])add(new THREE.SphereGeometry(.055,10,10),skin,x,-.005,0,headGroup)
 const eyeMat=new THREE.MeshStandardMaterial({color:0x171311})
 for(const x of [-.09,.09])add(new THREE.SphereGeometry(.022,8,8),eyeMat,x,.015,.235,headGroup)
 add(new THREE.SphereGeometry(.035,8,8),skin,0,-.045,.25,headGroup)
 const smile=add(new THREE.TorusGeometry(.052,.009,5,14,Math.PI),new THREE.MeshStandardMaterial({color:0x47251f}),0,-.105,.229,headGroup);smile.rotation.z=Math.PI
 const arms:THREE.Group[]=[]
 for(const x of [-.39,.39]){
  const arm=new THREE.Group();arm.position.set(x,.34,0);torso.add(arm)
  add(new THREE.CapsuleGeometry(.095,.48,4,8),shirt,0,-.27,0,arm)
  add(new THREE.SphereGeometry(.105,12,10),skin,0,-.58,.015,arm)
  arms.push(arm)
 }
 // Green/red sleeve bands.
 for(const arm of arms){add(new THREE.TorusGeometry(.098,.035,6,16),green,0,-.13,0,arm);add(new THREE.TorusGeometry(.098,.022,6,16),red,0,-.19,0,arm)}
 const legs:THREE.Group[]=[]
 for(const x of [-.16,.16]){
  const leg=new THREE.Group();leg.position.set(x,.48,0);root.add(leg)
  add(new THREE.CapsuleGeometry(.12,.55,4,8),trousers,0,-.24,0,leg)
  add(new THREE.BoxGeometry(.25,.13,.42),shoe,0,-.58,.11,leg)
  legs.push(leg)
 }
 const watch=add(new THREE.BoxGeometry(.12,.09,.13),new THREE.MeshStandardMaterial({color:0x222a34,metalness:.5}),-.39,.08,.04,torso);watch.userData.accessory='watch'
 const accessories:Record<string,THREE.Group>={}
 const makeAccessory=(id:string,build:(g:THREE.Group)=>void)=>{const g=new THREE.Group();g.name='accessory-'+id;build(g);headGroup.add(g);accessories[id]=g;g.visible=false}
 makeAccessory('cap',g=>{const mat=new THREE.MeshStandardMaterial({color:0x183b65});const crown=new THREE.Mesh(new THREE.SphereGeometry(.27,18,12,0,Math.PI*2,0,Math.PI*.5),mat);crown.position.y=.17;g.add(crown);const brim=new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,.035,24),mat);brim.position.set(0,.11,.08);g.add(brim)})
 makeAccessory('necklace',g=>{const chain=new THREE.Mesh(new THREE.TorusGeometry(.22,.018,6,24,Math.PI),new THREE.MeshStandardMaterial({color:0xc49a45,metalness:.75,roughness:.25}));chain.rotation.set(Math.PI/2,0,Math.PI);chain.position.set(0,-.48,.03);g.add(chain)})
 makeAccessory('earrings',g=>{for(const x of [-.27,.27]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.045,.012,6,14),new THREE.MeshStandardMaterial({color:0xd4b36d,metalness:.8}));ring.position.set(x,-.08,.02);g.add(ring)}})
 const glasses=new THREE.Group();glasses.userData.accessory='glasses'
 const frame=new THREE.MeshStandardMaterial({color:0x20252c,metalness:.4,roughness:.4})
 for(const x of [-.09,.09]){const lens=new THREE.Mesh(new THREE.TorusGeometry(.065,.009,5,18),frame);lens.position.set(x,.02,.238);glasses.add(lens)}
 const bridge=new THREE.Mesh(new THREE.BoxGeometry(.055,.012,.012),frame);bridge.position.set(0,.02,.238);glasses.add(bridge);headGroup.add(glasses);glasses.visible=false
 root.userData.parts={torso,headGroup,arms,legs,glasses,watch,wardrobe,accessories,clothingPieces,shirt,trousers,shoe,green,red}
 root.position.set(0,0,3.5)
 return root
}

const residenceRooms=['Living Room','Kitchen','Dining Room','Guest Reception','Ground Floor Corridor','Central Staircase','Upper Floor Landing','Upper Floor Master Bedroom','Upper Floor Study','Upper Floor Library','Gaming Room','Entertainment Room','Bathroom','Wardrobe','Balcony','Garden Terrace'];
const officeRooms:Record<string,string[]>={
 executive:['Executive Command Room','Planning & Schedule Room','Correspondence Studio','Finance & Records Room','Ground Floor Corridor','Central Staircase','Upper Floor Landing','Upper Floor Strategy Suite','Projects & Decisions Room'],
 academy:['Academic Director Office','Tutorial Planning Room','Academic Resource Library','Presentation & Lecture Room','Ground Floor Corridor','Central Staircase','Upper Floor Landing','Academic Journal Room','Upper Floor Seminar Room'],
 research:['Microbiology Laboratory','Microscopy & Sample Identification','Research Library','Ground Floor Corridor','Central Staircase','Upper Floor Landing','Upper Floor Research Library','Virtual Experiment Room'],
 creative:['Graphics Design Studio','Photography Studio','Video Production Suite','Music Production Room','Ground Floor Corridor','Central Staircase','Upper Floor Landing','Writing & Publishing Studio'],
 recreation:['Gaming Arena','PC & Console Lounge','Cinema Room','Chess & Brain Games Room','Ground Floor Corridor','Central Staircase','Upper Floor Landing','Mystery Investigation Room','Music & Comedy Lounge']
};
const socialRooms:Record<string,string[]>={nigeria:['Lagos Courtyard Cafe','Garden Gathering Pavilion'],uk:['Riverside Lounge','London Tea Room'],france:['Paris Art Gallery','Salon & Atelier'],uae:['Marina Sky Lounge','Desert Garden Terrace']};
const roomsFor=(place:Place)=>place.id==='residence'?residenceRooms:(socialRooms[place.id]||officeRooms[place.id]||['Main Hall','Work Room','Resource Room']);
function createInterior(scene:THREE.Scene,place:Place,roomName='Living Room'){
 const room=new THREE.Group();room.userData.interior=true;
 const upperFloor=/Upper Floor|Second Floor/.test(roomName);const floorHeight=upperFloor?4.4:0;
 room.position.set(place.position[0],place.position[1]+floorHeight,place.position[2]);
 const styles:Record<string,{wall:number;floor:number;accent:number;dark:number;soft:number}> = {
  residence:{wall:0xe9e0d2,floor:0x8a6247,accent:0xc18a45,dark:0x35875a,soft:0xb78c72},
  executive:{wall:0xdce5ec,floor:0x34485c,accent:0xb98b48,dark:0x1c2b3a,soft:0x8396a5},
  academy:{wall:0xe9e5d8,floor:0x765b43,accent:0x26745f,dark:0x30443a,soft:0xb7a27d},
  research:{wall:0xd9e7e8,floor:0x526b70,accent:0x35a4a0,dark:0x263d48,soft:0x9eb7b5},
  creative:{wall:0x292b3b,floor:0x242538,accent:0xd45e9b,dark:0x151a26,soft:0x80628d},
  recreation:{wall:0x26364c,floor:0x263246,accent:0xe2a64e,dark:0x101b2b,soft:0x687d9b},
  nigeria:{wall:0xf0e6cf,floor:0x87613e,accent:0x16804e,dark:0x38453a,soft:0xc18b55},
  uk:{wall:0xdfe5ec,floor:0x596273,accent:0x526da4,dark:0x29384c,soft:0x9b8990},
  france:{wall:0xf0e1df,floor:0x9a7775,accent:0xb45d73,dark:0x55414b,soft:0xc9a5a0},
  uae:{wall:0xe9ddc5,floor:0x9a805b,accent:0xc39a4b,dark:0x34485a,soft:0xb7a17b}
 };
 const style=styles[place.id]||styles.residence;
 const roomSequence=roomsFor(place);const roomIndex=roomSequence.indexOf(roomName);
 const wall=new THREE.MeshStandardMaterial({color:style.wall,roughness:.9}),floor=new THREE.MeshStandardMaterial({color:style.floor,roughness:.85}),accent=new THREE.MeshStandardMaterial({color:style.accent,roughness:.55}),dark=new THREE.MeshStandardMaterial({color:style.dark,roughness:.65}),soft=new THREE.MeshStandardMaterial({color:style.soft,roughness:.92}),metal=new THREE.MeshStandardMaterial({color:0x8798a5,metalness:.65,roughness:.3});
 const add=(g:THREE.BufferGeometry,m:THREE.Material,x:number,y:number,z:number)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;room.add(o);return o};
 const mark=(object:THREE.Object3D,label:string,action:'standing'|'sitting'|'eating'|'sleeping'|'swimming'='standing')=>{object.userData.interaction={label,action};return object};
 add(new THREE.BoxGeometry(8,.18,7),floor,0,.05,0);
 // Each destination now has its own architectural character, not just different furniture.
 add(new THREE.BoxGeometry(8,4,.18),wall,0,2,-3.5);
 // Open-front entrance arch and visible threshold for physical avatar navigation.
 add(new THREE.BoxGeometry(.2,2.8,.22),accent,-1.45,1.4,3.42);add(new THREE.BoxGeometry(.2,2.8,.22),accent,1.45,1.4,3.42);add(new THREE.BoxGeometry(3.1,.2,.22),accent,0,2.85,3.42);
 mark(add(new THREE.BoxGeometry(2.65,.08,.42),accent,0,.13,3.22),'Walk through the entrance to leave this room');
 add(new THREE.BoxGeometry(.18,4,7),wall,-4,2,0);add(new THREE.BoxGeometry(.18,4,7),wall,4,2,0);add(new THREE.BoxGeometry(8,.18,7),wall,0,4,0);
 // Clickable room doors create a connected navigation route through the building.
 const addRoomDoor=(side:-1|1,target:string,label:string)=>{const x=side*3.78;const frameMat=accent;const panel=add(new THREE.BoxGeometry(.12,2.35,1.35),dark,x,1.28,0);panel.userData.roomDoorTarget=target;panel.userData.roomDoorLabel=label;add(new THREE.BoxGeometry(.18,2.55,.12),frameMat,x-side*.08,1.3,-.74);add(new THREE.BoxGeometry(.18,2.55,.12),frameMat,x-side*.08,1.3,.74);add(new THREE.BoxGeometry(.18,.14,1.6),frameMat,x-side*.08,2.58,0);add(new THREE.SphereGeometry(.075,10,8),metal,x-side*.16,1.25,.48)};
 if(roomIndex<roomSequence.length-1)addRoomDoor(1,roomSequence[roomIndex+1],'Continue to '+roomSequence[roomIndex+1]);
 if(roomIndex>0)addRoomDoor(-1,roomSequence[roomIndex-1],'Return to '+roomSequence[roomIndex-1]);
 const glass=new THREE.MeshStandardMaterial({color:place.id==='creative'?0x8c67b8:place.id==='research'?0x79cbd0:0x8dc5db,emissive:place.id==='creative'?0x24143b:0x153b4b,roughness:.2});
 if(place.id==='research'||place.id==='creative'||place.id==='recreation'){
  for(const x of [-2.5,0,2.5]){add(new THREE.BoxGeometry(1.35,1.65,.08),glass,x,2.35,-3.36);add(new THREE.BoxGeometry(1.48,.09,.12),accent,x,1.48,-3.32);add(new THREE.BoxGeometry(1.48,.09,.12),accent,x,3.22,-3.32)}
 }else{
  add(new THREE.BoxGeometry(2.1,1.35,.07),glass,0,2.45,-3.38);
  for(const x of [-1.2,1.2])add(new THREE.BoxGeometry(.22,1.7,.12),accent,x,2.4,-3.3);
 }
 if(place.id==='executive'||place.id==='academy'){add(new THREE.BoxGeometry(7.7,.12,.16),accent,0,3.72,-3.35)}
 if(place.id==='nigeria'||place.id==='uk'||place.id==='france'||place.id==='uae'){
  add(new THREE.BoxGeometry(7.7,.12,.16),accent,0,3.72,-3.35);
  for(const x of [-3.3,3.3])add(new THREE.CylinderGeometry(.08,.08,3.3,10),accent,x,2,-3.22)
 }
 const bed=()=>{mark(add(new THREE.BoxGeometry(2.3,.42,3),dark,0,.42,-1.2),'Rest on the bed','sleeping');add(new THREE.BoxGeometry(2.15,.18,1.15),soft,0,.72,-1.85);add(new THREE.BoxGeometry(2.35,.22,.2),accent,0,.88,-2.72);for(const x of [-.65,.65])add(new THREE.BoxGeometry(.7,.2,.55),wall,x,.85,-2.1)};
 const sofa=()=>{mark(add(new THREE.BoxGeometry(2.9,.38,1),soft,0,.58,-1.65),'Sit and relax on the sofa','sitting');add(new THREE.BoxGeometry(2.9,.65,.25),dark,0,.95,-2.05);for(const x of [-1.3,1.3])add(new THREE.BoxGeometry(.28,.65,1),accent,x,.85,-1.65);add(new THREE.BoxGeometry(1.1,.12,.65),dark,0,.38,-.25)};
 const desk=()=>{mark(add(new THREE.BoxGeometry(2.5,.16,1),accent,-1.7,1.15,-2.2),'Work at the desk','sitting');for(const x of [-2.65,-.75])add(new THREE.BoxGeometry(.12,1.1,.12),dark,x,.58,-2.2);add(new THREE.BoxGeometry(1.25,.85,.08),dark,-1.7,1.8,-2.95);add(new THREE.BoxGeometry(.8,.08,.55),metal,-1.7,1.3,-2.1)};
 const shelf=()=>{mark(add(new THREE.BoxGeometry(1.4,2.4,.35),dark,3.1,1.25,-2.8),'Browse the books and records');for(let i=0;i<4;i++)add(new THREE.BoxGeometry(1.28,.08,.4),accent,3.1,.35+i*.55,-2.55);for(let i=0;i<8;i++)add(new THREE.BoxGeometry(.13,.34,.18),i%2?soft:accent,2.65+(i%4)*.28,.58+Math.floor(i/4)*.55,-2.52)};
 const tv=()=>{mark(add(new THREE.BoxGeometry(2.3,1.3,.12),dark,0,1.8,-3.12),'Watch the screen','sitting');add(new THREE.BoxGeometry(2.7,.12,.65),accent,0,.55,-2.5)};
 if(roomName.includes('Corridor')){
  add(new THREE.BoxGeometry(8,.18,7),floor,0,.05,0);
  for(const x of [-3.4,3.4]){add(new THREE.BoxGeometry(.18,3.7,7),wall,x,1.9,0);for(const z of [-2.4,0,2.4])add(new THREE.BoxGeometry(.12,.12,.12),accent,x*.92,2.7,z)}
  for(const z of [-2.5,0,2.5]){add(new THREE.BoxGeometry(1.1,.12,.12),accent,0,2.65,z);add(new THREE.BoxGeometry(.12,2.6,.12),accent,-.55,1.35,z);add(new THREE.BoxGeometry(.12,2.6,.12),accent,.55,1.35,z)}
  add(new THREE.BoxGeometry(2.4,.16,.8),soft,0,.55,-1.4);add(new THREE.BoxGeometry(.9,1.2,.08),dark,0,1.5,-3.2);
 }else if(roomName.includes('Staircase')){
  for(let i=0;i<11;i++){const step=add(new THREE.BoxGeometry(2.2,.18,.55),floor,-1.2+i*.22,.18+i*.31,2.55-i*.48);step.position.y=.18+i*.31;step.position.z=2.55-i*.48}
  for(const x of [-1.25,1.25]){const rail=add(new THREE.BoxGeometry(.1,3.8,.1),accent,x,2.1,-.1);rail.rotation.x=-.72;for(let i=0;i<7;i++)add(new THREE.BoxGeometry(.08,.9,.08),metal,x,.55+i*.4,1.8-i*.4)}
  add(new THREE.BoxGeometry(3.5,.14,1.1),accent,0,.1,2.7);
 }else if(roomName.includes('Upper Floor Landing')){
  add(new THREE.BoxGeometry(8,.18,7),floor,0,.05,0);
  for(const x of [-3.4,3.4])add(new THREE.BoxGeometry(.18,3.7,7),wall,x,1.9,0);
  add(new THREE.BoxGeometry(2.5,.12,1.1),accent,0,.85,-1.3);add(new THREE.BoxGeometry(1.1,.9,.7),soft,0,.5,-.2);
 }else if(roomName.includes('Upper Floor Study')){
  desk();shelf();add(new THREE.BoxGeometry(1.5,.9,.1),dark,2.6,1.6,-3.2);
 }else if(roomName.includes('Master Bedroom')){bed();add(new THREE.BoxGeometry(.8,.7,.8),accent,2.7,.42,-2.4)}
 else if(roomName.includes('Personal Study')){desk();shelf();add(new THREE.BoxGeometry(.8,.9,.8),soft,-1.7,.5,-.95)}
 else if(roomName.includes('Private Library')||roomName.includes('Upper Floor Library')){shelf();add(new THREE.BoxGeometry(2.5,.16,1.2),accent,0,.85,-1.2);add(new THREE.BoxGeometry(1.2,.8,.9),soft,0,.45,.2)}
 else if(roomName.includes('Gaming Room')){add(new THREE.BoxGeometry(2.4,1.4,.12),dark,0,2,-3.12);add(new THREE.BoxGeometry(2.1,.12,.8),accent,0,.9,-1.8);for(const x of [-1.7,1.7])add(new THREE.BoxGeometry(.8,.9,.8),soft,x,.5,-1.8);for(const x of [-.65,.65])add(new THREE.BoxGeometry(.22,.22,.22),metal,x,1.7,-2.95)}
 else if(roomName.includes('Entertainment Room')){sofa();tv();add(new THREE.CylinderGeometry(.55,.55,.12,20),accent,0,.45,.5)}
 else if(roomName==='Kitchen'){mark(add(new THREE.BoxGeometry(3.5,1,.7),accent,0,.65,-2.7),'Prepare food in the kitchen','eating');add(new THREE.BoxGeometry(1.1,.9,.65),dark,-2.6,.65,-1.7);add(new THREE.BoxGeometry(1.1,.9,.65),dark,2.6,.65,-1.7);add(new THREE.BoxGeometry(2.2,.12,1.2),metal,0,1.2,-1.7)}
 else if(roomName==='Dining Room'){mark(add(new THREE.BoxGeometry(2.1,.14,1.2),accent,0,.95,-1),'Sit down for a meal','eating');for(const x of [-1.5,1.5])for(const z of [-1.7,-.3])add(new THREE.BoxGeometry(.65,.9,.65),soft,x,.48,z)}
 else if(roomName==='Bathroom'){add(new THREE.BoxGeometry(2.3,.55,1.2),wall,-1.9,.45,-2);add(new THREE.BoxGeometry(1.1,1.1,1.1),metal,2.3,.65,-2);add(new THREE.CylinderGeometry(.42,.42,.15,20),wall,2.3,1.25,-2);add(new THREE.BoxGeometry(1.3,1.6,.12),metal,0,1.8,-3.15)}
 else if(roomName==='Wardrobe'){for(const x of [-2.4,-.8,.8,2.4]){add(new THREE.BoxGeometry(1.3,3,.45),dark,x,1.6,-2.9);add(new THREE.BoxGeometry(1.12,.08,.5),accent,x,2.2,-2.6);add(new THREE.BoxGeometry(1.12,.08,.5),accent,x,1.2,-2.6)}}
 else if(roomName==='Balcony'||roomName==='Garden Terrace'){add(new THREE.BoxGeometry(7,.12,.18),metal,0,1.05,-2.9);for(const x of [-3,-1.5,0,1.5,3])add(new THREE.BoxGeometry(.1,1.1,.1),metal,x,.55,-2.9);sofa()}
 else if(roomName==='Guest Reception'){sofa();add(new THREE.BoxGeometry(1.5,.12,1),accent,0,.55,.2);shelf()}
 else if(roomName.includes('Lagos')||roomName.includes('Garden Gathering')){
  add(new THREE.CylinderGeometry(1.1,1.1,.16,24),accent,-1.8,.82,-.8);
  for(const a of [0,Math.PI/2,Math.PI,Math.PI*1.5]){const x=-1.8+Math.cos(a)*1.55,z=-.8+Math.sin(a)*1.25;add(new THREE.BoxGeometry(.62,.82,.62),soft,x,.45,z)}
  for(const x of [-3,3]){add(new THREE.CylinderGeometry(.09,.09,2.6,10),accent,x,1.3,-2.8);add(new THREE.SphereGeometry(.55,12,10),soft,x,2.75,-2.8)}
  add(new THREE.BoxGeometry(1.7,.12,.6),dark,1.8,.75,-1.5)
 }
 else if(roomName.includes('Riverside')||roomName.includes('Tea Room')){
  add(new THREE.BoxGeometry(3.4,1.6,.08),glass,0,2.2,-3.35);
  for(const x of [-2.2,0,2.2]){add(new THREE.CylinderGeometry(.48,.48,.12,20),accent,x,.8,-.7);for(const z of [-1.35,.0])add(new THREE.BoxGeometry(.48,.78,.48),soft,x+(z?-.75:.75),.42,z)}
  add(new THREE.BoxGeometry(2.8,.9,.75),dark,0,.5,1.3)
 }
 else if(roomName.includes('Paris')||roomName.includes('Salon')){
  for(const x of [-2.5,0,2.5]){add(new THREE.BoxGeometry(1.25,1.65,.08),accent,x,2.2,-3.3);add(new THREE.BoxGeometry(.95,1.3,.04),glass,x,2.2,-3.24)}
  add(new THREE.BoxGeometry(2.3,.18,1.3),dark,0,.9,-.5);
  add(new THREE.CylinderGeometry(.18,.18,1.2,12),accent,0,.3,-.5)
 }
 else if(roomName.includes('Marina')||roomName.includes('Desert')){
  add(new THREE.BoxGeometry(3.8,1.8,.08),glass,0,2.1,-3.34);
  sofa();add(new THREE.CylinderGeometry(.8,.8,.12,24),accent,0,.48,.25);
  for(const x of [-3,3]){add(new THREE.CylinderGeometry(.12,.12,2.7,12),metal,x,1.35,-2.8);add(new THREE.SphereGeometry(.35,12,10),accent,x,2.9,-2.8)}
 }
 else if(roomName.includes('Executive')||roomName.includes('Director Office')){desk();shelf();sofa();add(new THREE.BoxGeometry(2.8,.12,1.2),accent,1.2,.92,.65);for(const x of [.25,1.2,2.15])add(new THREE.BoxGeometry(.08,.65,.08),metal,x,.55,.65)}
 else if(roomName.includes('Planning')||roomName.includes('Tutorial')){add(new THREE.BoxGeometry(3.2,.16,1.5),accent,0,.95,-.7);for(const x of [-1.2,1.2])add(new THREE.BoxGeometry(.7,.9,.7),soft,x,.48,-1.7);for(let i=0;i<4;i++)add(new THREE.BoxGeometry(.5,.7,.06),dark,-2.7+i*.65,1.8,-3.12);shelf()}
 else if(roomName.includes('Correspondence')||roomName.includes('Writing')){desk();shelf();for(let i=0;i<3;i++)add(new THREE.BoxGeometry(.65,.06,.85),soft,1.8+i*.72,.35,-1.4)}
 else if(roomName.includes('Finance')||roomName.includes('Records')||roomName.includes('Library')){shelf();desk();for(let i=0;i<5;i++)add(new THREE.BoxGeometry(.16,.28,.2),i%2?accent:soft,2.55+i*.16,.75,-2.25)}
 else if(roomName.includes('Graphics')||roomName.includes('Photography')){desk();for(const x of [-1.2,1.2]){add(new THREE.BoxGeometry(1,.72,.08),dark,x,1.8,-3.1);add(new THREE.BoxGeometry(.12,.12,.12),accent,x,1.35,-3)}}
 else if(roomName.includes('Video')||roomName.includes('Music')||roomName.includes('Gaming')||roomName.includes('PC & Console')){add(new THREE.BoxGeometry(3.3,1.55,.14),dark,0,1.9,-3.12);for(const x of [-2.2,0,2.2]){add(new THREE.BoxGeometry(1.1,.12,.7),accent,x,.92,-1.8);add(new THREE.BoxGeometry(.72,.9,.7),soft,x,.5,-1.15)}}
 else if(roomName.includes('Laboratory')||roomName.includes('Microscopy')||roomName.includes('Experiment')){
  mark(add(new THREE.BoxGeometry(3.8,.16,1.35),accent,0,1,-1.2),'Begin work at the laboratory bench')
  for(const x of [-1.35,0,1.35]){
   add(new THREE.CylinderGeometry(.12,.16,.8,12),metal,x,1.48,-1.2)
   add(new THREE.SphereGeometry(.23,12,10),dark,x,1.95,-1.2)
   add(new THREE.CylinderGeometry(.35,.35,.08,16),soft,x,.55,-1.2)
  }
  // Distinct educational lab stations: microscope, sample racks, reagent bottles and mixing station.
  mark(add(new THREE.BoxGeometry(.7,.18,.55),dark,-2.7,1.1,-1.2),'Use the virtual microscope')
  add(new THREE.CylinderGeometry(.12,.12,.45,12),metal,-2.7,1.42,-1.2)
  add(new THREE.SphereGeometry(.2,12,10),dark,-2.7,1.72,-1.2)
  mark(add(new THREE.BoxGeometry(1.05,.12,.48),dark,-2.52,.25,-2.5),'Inspect the specimen rack')
  for(let i=0;i<6;i++){add(new THREE.CylinderGeometry(.09,.09,.34,10),i%2?glass:soft,-2.8+(i%3)*.28,.42,-2.5+Math.floor(i/3)*.3)}
  add(new THREE.BoxGeometry(1.5,.14,.8),dark,2.35,.9,-1.5)
  for(let i=0;i<4;i++)add(new THREE.CylinderGeometry(.1,.1,.48,10),i%2?accent:glass,1.85+i*.32,1.2,-1.5)
  shelf()
 }
 else if(roomName.includes('Cinema')||roomName.includes('Entertainment')){sofa();tv();for(const x of [-1.8,1.8])add(new THREE.BoxGeometry(.65,.5,.65),accent,x,.45,.5)}
 else if(roomName.includes('Chess')||roomName.includes('Mystery')){add(new THREE.BoxGeometry(2.2,.14,2.2),accent,0,.9,-.7);for(let i=0;i<4;i++)for(let j=0;j<4;j++)add(new THREE.BoxGeometry(.48,.035,.48),(i+j)%2?dark:wall,-.72+i*.48,.99,-1.42+j*.48);shelf()}
 else {sofa();tv();add(new THREE.BoxGeometry(1.1,.7,.8),accent,-2.7,.45,-2.3)}
 const lamp=new THREE.PointLight(0xffd59a,18,12);lamp.position.set(0,3.45,0);room.add(lamp);const ceiling=new THREE.Mesh(new THREE.SphereGeometry(.18,12,10),new THREE.MeshStandardMaterial({color:0xffe0a8,emissive:0xffc66e,emissiveIntensity:1.6}));ceiling.position.set(0,3.75,0);room.add(ceiling);scene.add(room);return room
}
function tree(scene:THREE.Scene,x:number,z:number,scale=1){
 const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.12*scale,.19*scale,1.15*scale,7),new THREE.MeshStandardMaterial({color:0x79543c}))
 trunk.position.set(x,.58*scale,z);trunk.castShadow=true;scene.add(trunk)
 const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.82*scale,1),new THREE.MeshStandardMaterial({color:0x27785e,roughness:.9}))
 crown.position.set(x,1.55*scale,z);crown.castShadow=true;scene.add(crown)
 const crown2=new THREE.Mesh(new THREE.IcosahedronGeometry(.57*scale,1),new THREE.MeshStandardMaterial({color:0x36916a,roughness:.9}))
 crown2.position.set(x+.3*scale,1.85*scale,z-.12*scale);scene.add(crown2)
}

export default function VirtualUniverse({onClose}:{onClose:()=>void}) {
 const host=useRef<HTMLDivElement>(null)
 const engine=useRef<{camera:THREE.PerspectiveCamera;controls:OrbitControls;renderer:THREE.WebGLRenderer;scene:THREE.Scene;places:Map<string,THREE.Group>;player:THREE.Group;transportModels:{car:THREE.Group;bike:THREE.Group;plane:THREE.Group};hemi:THREE.HemisphereLight;sun:THREE.DirectionalLight;rain:THREE.Points;characters:{root:THREE.Group;armL:THREE.Group;armR:THREE.Group;head:THREE.Mesh;legs:THREE.Mesh[]}[]}|null>(null)
 const [selected,setSelected]=useState<Place|null>(null)
 const [activeRegion,setActiveRegion]=useState('island')
 const [insidePlace,setInsidePlace]=useState<Place|null>(null)
 const [activeRoom,setActiveRoom]=useState('Living Room')
 const [roomDoorRequest,setRoomDoorRequest]=useState<string|null>(null)
 const interiorRef=useRef<THREE.Group|null>(null)
 const [walkMode,setWalkMode]=useState(false)
 const [sprint,setSprint]=useState(false)
 const joystickVector=useRef({x:0,y:0})
 const joystickTick=useRef<number|null>(null)
 const joystickPointer=useRef<number|null>(null)
 const joystickKnob=useRef<HTMLDivElement|null>(null)
 const joystickPad=useRef<HTMLDivElement|null>(null)
 const [avatarAction,setAvatarAction]=useState<'standing'|'sitting'|'eating'|'sleeping'|'swimming'>('standing')
 const [interactionPrompt,setInteractionPrompt]=useState<string|null>(null)
 const actionRef=useRef<'standing'|'sitting'|'eating'|'sleeping'|'swimming'>('standing')
 const [avatarCategory,setAvatarCategory]=useState('casual')
 const [avatarOutfit,setAvatarOutfit]=useState(()=>savedSetting('adeverse-avatar-outfit','casual'))
 const [wardrobeMode,setWardrobeMode]=useState<'outfit'|'mix'>(()=>savedSetting('adeverse-wardrobe-mode','outfit')==='mix'?'mix':'outfit')
 const [avatarTop,setAvatarTop]=useState(()=>savedSetting('adeverse-avatar-top','t-shirt'))
 const [avatarBottom,setAvatarBottom]=useState(()=>savedSetting('adeverse-avatar-bottom','jeans'))
 const [avatarFootwear,setAvatarFootwear]=useState(()=>savedSetting('adeverse-avatar-footwear','sneakers'))
 const [showGlasses,setShowGlasses]=useState(()=>savedSetting('adeverse-avatar-glasses','false')==='true')
 const [avatarAccessory,setAvatarAccessory]=useState(()=>savedSetting('adeverse-avatar-accessory','none'))
 const [outfitPresets,setOutfitPresets]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem('adeverse-outfit-presets')||'[]')}catch{return []}})
 const avatarBuildToken=useRef(0)
 const [expanded,setExpanded]=useState(false)
 const [menuOpen,setMenuOpen]=useState(false)
 const [quality,setQuality]=useState<'balanced'|'high'>('balanced')
 const [activeCharacter,setActiveCharacter]=useState<VirtualCharacter|null>(null)
 const [chatMessages,setChatMessages]=useState<{from:string;text:string}[]>([])
 const [chatDraft,setChatDraft]=useState('')
  const [aiChatBusy,setAiChatBusy]=useState(false)
 const [characterMood,setCharacterMood]=useState('Curious')
 const [relationshipProfile,setRelationshipProfile]=useState<RelationshipProfile>(()=>createRelationshipProfile())
 const moodRef=useRef('Curious')
 const updateMood=(mood:string)=>{moodRef.current=mood;setCharacterMood(mood)}
 const [guestToInvite,setGuestToInvite]=useState('amara')
 const [labSample,setLabSample]=useState('pond-water')
 const [labAction,setLabAction]=useState('microscopy')
 const [labReagent,setLabReagent]=useState('distilled-water')
 const [labHistory,setLabHistory]=useState<string[]>([])
 const [labResult,setLabResult]=useState('Select a specimen and run a virtual test to see an educational result.')
 const [transportMode,setTransportMode]=useState<'walk'|'car'|'motorcycle'|'airplane'>('walk')
 const [cameraMode,setCameraMode]=useState<'third'|'first'>('third')
 const [worldTime,setWorldTime]=useState<'day'|'sunset'|'night'>(()=>{const v=savedSetting('adeverse-world-time','day');return v==='sunset'||v==='night'?v:'day'})
 const [worldWeather,setWorldWeather]=useState<'clear'|'rain'|'mist'>(()=>{const v=savedSetting('adeverse-world-weather','clear');return v==='rain'||v==='mist'?v:'clear'})
 const [worldMode,setWorldMode]=useState<'perfect'|'imperfect'>(()=>savedSetting('adeverse-world-mode','perfect')==='imperfect'?'imperfect':'perfect')
 const [guideOpen,setGuideOpen]=useState(false)
 const [worldInteraction,setWorldInteraction]=useState('Double-tap a vehicle, river or pool in the world to interact with it.')
 const [meetingPlace,setMeetingPlace]=useState(()=>{try{return localStorage.getItem('adeverse-social-meeting-place')||''}catch{return ''}})
 const [worldActivityLog,setWorldActivityLog]=useState<string[]>(()=>{try{return JSON.parse(localStorage.getItem('adeverse-world-activity-log')||'[]')}catch{return []}})
 const logWorldActivity=(label:string,detail:string)=>{const entry=new Date().toLocaleString()+' · '+label+': '+detail;setWorldActivityLog(old=>[entry,...old].slice(0,12));setWorldInteraction(label+': '+detail);try{localStorage.setItem('adeverse-world-activity-log',JSON.stringify([entry,...worldActivityLog].slice(0,12)))}catch{}}

 useEffect(()=>{
  const el=host.current
  if(!el)return
  let renderer:THREE.WebGLRenderer
  try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'})}
  catch{el.innerHTML='<div class="vu-fallback">This device or browser could not start WebGL. Try Chrome with hardware acceleration enabled.</div>';return}
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5))
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=THREE.PCFSoftShadowMap
  renderer.outputColorSpace=THREE.SRGBColorSpace
  renderer.toneMapping=THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure=1.15
  renderer.setSize(el.clientWidth,el.clientHeight)
  renderer.domElement.className='vu-canvas'
  renderer.domElement.setAttribute('aria-label','Interactive three-dimensional ADEVERSE world')
  el.appendChild(renderer.domElement)

  const scene=new THREE.Scene()
  scene.background=new THREE.Color(0x0b1830)
  scene.fog=new THREE.FogExp2(0x0b1830,.012)
  const camera=new THREE.PerspectiveCamera(52,el.clientWidth/el.clientHeight,.1,220)
  camera.position.set(17,14,19)
  const controls=new OrbitControls(camera,renderer.domElement)
  controls.target.set(0,1,0);controls.enableDamping=true;controls.dampingFactor=.06
  controls.minDistance=4.5;controls.maxDistance=36;controls.minPolarAngle=.12;controls.maxPolarAngle=Math.PI*.43;camera.far=1200;camera.updateProjectionMatrix()
  controls.enablePan=true;controls.screenSpacePanning=true;controls.panSpeed=.48;controls.rotateSpeed=.72
  const hemi=new THREE.HemisphereLight(0xbad9ff,0x243326,2.1);scene.add(hemi)
  const sun=new THREE.DirectionalLight(0xffd5a1,3.1);sun.position.set(-18,28,14);sun.castShadow=true
  sun.shadow.mapSize.set(1024,1024);sun.shadow.camera.left=-32;sun.shadow.camera.right=32;sun.shadow.camera.top=32;sun.shadow.camera.bottom=-32;scene.add(sun)
  const fill=new THREE.PointLight(0x3f8cff,65,70);fill.position.set(3,12,-3);scene.add(fill)

  const ground=new THREE.Mesh(new THREE.PlaneGeometry(560,180),new THREE.MeshStandardMaterial({color:0x1a3c3b,roughness:1}))
  ground.rotation.x=-Math.PI/2;ground.position.y=-.12;ground.receiveShadow=true;scene.add(ground)
  const island=new THREE.Mesh(new THREE.CylinderGeometry(29,30,1.15,64),new THREE.MeshStandardMaterial({color:0x315e55,roughness:.92}))
  island.position.y=-.62;island.receiveShadow=true;island.castShadow=true;scene.add(island)
  const lawn=new THREE.Mesh(new THREE.CylinderGeometry(28.7,29,0.12,64),new THREE.MeshStandardMaterial({color:0x477d61,roughness:1}))
  lawn.position.y=-.02; lawn.receiveShadow=true;scene.add(lawn)
  const pathMat=new THREE.MeshStandardMaterial({color:0xc8b99a,roughness:1})
  const mainPath=new THREE.Mesh(new THREE.BoxGeometry(2.4,.08,31),pathMat);mainPath.position.set(0,.08,0);scene.add(mainPath)
  const crossPath=new THREE.Mesh(new THREE.BoxGeometry(29,.08,2.1),pathMat);crossPath.position.set(0,.085,0);scene.add(crossPath)
  const plaza=new THREE.Mesh(new THREE.CylinderGeometry(4.2,4.2,.12,48),new THREE.MeshStandardMaterial({color:0xd2c7ac,roughness:.85}));plaza.position.set(0,.12,0);scene.add(plaza)
  const fountain=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.4,.48,32),new THREE.MeshStandardMaterial({color:0x9cb8c2,metalness:.35,roughness:.25}));fountain.position.set(0,.42,0);scene.add(fountain)
  const water=new THREE.Mesh(new THREE.CylinderGeometry(.95,.95,.08,32),new THREE.MeshStandardMaterial({color:0x49b8d1,metalness:.4,roughness:.15,emissive:0x0c3442}));water.position.set(0,.7,0);scene.add(water)
  const map=new Map<string,THREE.Group>()
  building(scene,places[0],5.2,4.4,3.8,1)
  building(scene,places[1],4.4,4.4,8,0)
  building(scene,places[2],5.8,4.5,5.2,1)
  building(scene,places[3],5.6,4.6,5.8,0)
  building(scene,places[4],7.2,4.3,4.2,1)
  building(scene,places[5],6,4.6,3.2,1)
  building(scene,places[6],4.8,4.2,3.1,1)
  building(scene,places[7],5.2,4.2,3.4,0)
  building(scene,places[8],4.8,4.1,3.1,1)
  building(scene,places[9],5.2,4.3,3.7,0)
  socialDistrict(scene)
  residenceCourtyard(scene)
  const transportModels=addWorldFeatures(scene)
  buildOpenWorldRegions(scene)
  if(scene.fog instanceof THREE.FogExp2)scene.fog.density=.0022
  scene.traverse(o=>{const id=o.userData.placeId;if(id){const p=places.find(x=>x.id===id);if(p&&!map.has(id)){const g=new THREE.Group();g.position.set(...p.position);map.set(id,g)}}})
  for(let i=0;i<46;i++){
   const a=i/46*Math.PI*2,r=25+(i%4)*.55
   tree(scene,Math.cos(a)*r,Math.sin(a)*r,.72+(i%3)*.12)
  }
  const lampMat=new THREE.MeshStandardMaterial({color:0xd3c6a8,emissive:0xffc86a,emissiveIntensity:1.8})
  for(let i=0;i<8;i++){
   const x=(i%2?1:-1)*1.9,z=-13+i*3.7
   const pole=new THREE.Mesh(new THREE.CylinderGeometry(.045,.06,2.5,8),new THREE.MeshStandardMaterial({color:0x526171,metalness:.6}));pole.position.set(x,1.25,z);scene.add(pole)
   const bulb=new THREE.Mesh(new THREE.SphereGeometry(.16,10,8),lampMat);bulb.position.set(x,2.55,z);scene.add(bulb)
  }
  const stars=new THREE.BufferGeometry(),positions=new Float32Array(420*3)
  for(let i=0;i<420;i++){positions[i*3]=(Math.random()-.5)*150;positions[i*3+1]=12+Math.random()*65;positions[i*3+2]=(Math.random()-.5)*150}
  stars.setAttribute('position',new THREE.BufferAttribute(positions,3))
  const starField=new THREE.Points(stars,new THREE.PointsMaterial({color:0xbad8ff,size:.16,transparent:true,opacity:.75}));starField.name='adeverse-starfield';starField.visible=false;scene.add(starField)
  const rainGeometry=new THREE.BufferGeometry(),rainPositions=new Float32Array(700*3)
  for(let i=0;i<700;i++){rainPositions[i*3]=(Math.random()-.5)*75;rainPositions[i*3+1]=Math.random()*35;rainPositions[i*3+2]=(Math.random()-.5)*75}
  rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3))
  const rain=new THREE.Points(rainGeometry,new THREE.PointsMaterial({color:0xa9d8f5,size:.11,transparent:true,opacity:.62}));rain.visible=false;scene.add(rain)
  const player=makeFounderAvatar()
  try{const saved=JSON.parse(localStorage.getItem('adeverse-world-position')||'null') as {x:number;y:number;z:number;rotation:number}|null;if(saved&&Number.isFinite(saved.x)&&Number.isFinite(saved.z)){player.position.set(THREE.MathUtils.clamp(saved.x,-35,875),THREE.MathUtils.clamp(saved.y||0,0,18),THREE.MathUtils.clamp(saved.z,-82,82));player.rotation.y=Number.isFinite(saved.rotation)?saved.rotation:0;const nearest=WORLD_REGIONS.reduce((best,region)=>Math.abs(region.center[0]-player.position.x)<Math.abs(best.center[0]-player.position.x)?region:best,WORLD_REGIONS[0]);setActiveRegion(nearest.id);camera.position.set(player.position.x+10,player.position.y+8,player.position.z+14);controls.target.set(player.position.x,player.position.y+1,player.position.z);controls.update()}}catch{}
  player.userData.floorBaseY=player.position.y
  scene.add(player)
  const npcMeshes=characters.map(c=>makeCharacter(scene,c))
  npcMeshes.forEach((resident,index)=>{const profile=loadRelationshipProfile(characters[index].id);resident.root.userData.relationshipMood=profile.mood||'Curious'})
  engine.current={camera,controls,renderer,scene,places:map,player,characters:npcMeshes,transportModels,hemi,sun,rain}
  // Replace primitive NPC stand-ins with realistic, rigged and expressive human characters.
  const loadRealisticResidents=async()=>{
   try{
    const {createCharacter}=await import('ara3d')
    const founderBuilt=await createCharacter({preset:'The Gentleman',newFace:88421,params:{name:'ADEVERSE Founder',gender:1,ageYears:25,african:1,asian:0,caucasian:0,skin:'young_african_male',hair:'crop_taper',hairColor:'#171216',facialHair:'short_beard',outfit:'set_street_tee_jeans',outfitTint:'#2f6f83',outfitPattern:'solid',shoes:'sneakers',faceShapes:true,speechShapes:true}},{animations:['idle','walk','run'],detail:'medium'})
    player.children.forEach(child=>{child.visible=false})
    player.add(founderBuilt.scene)
    player.userData.araCharacter=founderBuilt
    player.userData.araRoot=founderBuilt.scene
    player.userData.araMixer=new THREE.AnimationMixer(founderBuilt.scene)
    player.userData.araLocomotion=founderBuilt.locomotion(player.userData.araMixer)
    const residents=[
     {id:'amara',preset:'The Female Executive',face:1201,params:{name:'Amara',gender:0,ageYears:27,african:1,asian:0,caucasian:0,skin:'young_african_female',hair:'box_braids',hairColor:'#171216',facialHair:'none',outfit:'set_pantsuit',outfitTint:'#c9b99f',outfitPattern:'solid',shoes:'heels',faceShapes:true,speechShapes:true}},
     {id:'zara',preset:'The Garden Party Guest',face:1202,params:{name:'Zara',gender:0,ageYears:24,african:1,asian:0,caucasian:0,skin:'young_african_female',hair:'braid01',hairColor:'#171216',facialHair:'none',outfit:'set_ankara_gown',outfitPattern:'as-made',shoes:'heels',faceShapes:true,speechShapes:true}},
     {id:'oliver',preset:'The Gentleman',face:2201,params:{name:'Oliver',gender:1,ageYears:29,african:0,asian:0,caucasian:1,skin:'young_caucasian_male',hair:'short02',hairColor:'#34251f',facialHair:'stubble',outfit:'male_elegantsuit01',outfitTint:'#64748b',outfitPattern:'solid',shoes:'oxfords',faceShapes:true,speechShapes:true}},
     {id:'celine',preset:'The Female Executive',face:2202,params:{name:'Céline',gender:0,ageYears:26,african:0,asian:0,caucasian:1,skin:'young_caucasian_female',hair:'bob01',hairColor:'#4a3026',facialHair:'none',outfit:'female_elegantsuit01',outfitTint:'#d9c8b3',outfitPattern:'solid',shoes:'heels',faceShapes:true,speechShapes:true}}
    ]
    for(const resident of residents){
     const n=npcMeshes.find(item=>item.root.userData.characterId===resident.id)
     if(!n)continue
     const built=await createCharacter({preset:resident.preset,newFace:resident.face,params:resident.params},{animations:['idle','walk','run'],detail:'medium'})
     const previous=n.root,position=previous.position.clone()
     scene.remove(previous)
     previous.traverse(o=>{const mesh=o as THREE.Mesh;if(mesh.isMesh){mesh.geometry.dispose();const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];materials.forEach(m=>m.dispose())}})
     n.root=built.scene
     n.root.position.copy(position)
     n.root.userData.characterId=resident.id
     n.root.userData.araCharacter=built
     n.root.userData.araMixer=new THREE.AnimationMixer(built.scene)
     n.root.userData.araLocomotion=built.locomotion(n.root.userData.araMixer)
     built.setExpression('neutral')
     scene.add(n.root)
    }
    // Upgrade a first cross-section of the wider society to full skinned 3D people.
    // Keep the rest as lightweight fallbacks so mobile devices are not forced to
    // construct fifty-plus high-detail rigs in one loading burst.
    const diverseResidents=generatedResidents.slice(0,8)
    for(const [index,person] of diverseResidents.entries()){
     const n=npcMeshes.find(item=>item.root.userData.characterId===person.id)
     if(!n)continue
     const isWoman=person.gender==='Woman'
     const african=index%4!==3
     const skin=african?(isWoman?'young_african_female':'young_african_male'):(isWoman?'young_caucasian_female':'young_caucasian_male')
     const preset=isWoman?'The Female Executive':'The Gentleman'
     const outfit=isWoman?(index%2===0?'set_pantsuit':'set_ankara_gown'):(index%2===0?'male_elegantsuit01':'set_street_tee_jeans')
     const hair=isWoman?(index%2===0?'box_braids':'braid01'):(index%2===0?'crop_taper':'short02')
     const tint=['#315b75','#8b5d43','#47745c','#87617a','#b18a4d','#526b91','#6b658e','#3f817c'][index]
     const params={name:person.name,gender:isWoman?0:1,ageYears:24+(index%13),african:african?1:0,asian:0,caucasian:african?0:1,skin,hair,hairColor:african?'#171216':'#34251f',facialHair:isWoman?'none':(index%2===0?'short_beard':'stubble'),outfit,outfitTint:tint,outfitPattern:'solid',shoes:isWoman?'heels':'oxfords',faceShapes:true,speechShapes:true}
     const built=await createCharacter({preset,newFace:3200+index,params},{animations:['idle','walk','run'],detail:'medium'})
     const previous=n.root,position=previous.position.clone()
     scene.remove(previous)
     previous.traverse(o=>{const mesh=o as THREE.Mesh;if(mesh.isMesh){mesh.geometry.dispose();const materials=Array.isArray(mesh.material)?mesh.material:[mesh.material];materials.forEach(m=>m.dispose())}})
     n.root=built.scene
     n.root.position.copy(position)
     n.root.userData.characterId=person.id
     n.root.userData.araCharacter=built
     n.root.userData.araMixer=new THREE.AnimationMixer(built.scene)
     n.root.userData.araLocomotion=built.locomotion(n.root.userData.araMixer)
     built.setExpression('neutral')
     scene.add(n.root)
    }
    setWorldInteraction('12 rigged 3D residents are ready; the wider society remains lightweight while the world asset foundation is expanded.')
   }catch(error){console.error('ADEVERSE realistic character loading failed:',error);setWorldInteraction('Character asset connection unavailable. The prototype residents remain as fallback.')}
  }
  void loadRealisticResidents()

  const raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2()
  const onClick=(event:MouseEvent)=>{
   const rect=renderer.domElement.getBoundingClientRect()
   pointer.set(((event.clientX-rect.left)/rect.width)*2-1,-((event.clientY-rect.top)/rect.height)*2+1)
   raycaster.setFromCamera(pointer,camera)
   const hits=raycaster.intersectObjects(scene.children,true)
   const roomDoor=hits.find(h=>h.object.userData.roomDoorTarget)
   if(roomDoor){const target=roomDoor.object.userData.roomDoorTarget as string;setRoomDoorRequest(target);setWorldInteraction('Opening the door to '+target+'.');return}
   const interactive=hits.find(h=>h.object.userData.interaction)
   if(interactive){
    const detail=interactive.object.userData.interaction as {label:string;action:'standing'|'sitting'|'eating'|'sleeping'|'swimming'}
    const target=interactive.object.getWorldPosition(new THREE.Vector3());const toward=player.position.clone().sub(target).setY(0).normalize();if(toward.lengthSq()<.01)toward.set(0,0,1)
    player.position.set(target.x+toward.x*1.25,player.position.y,target.z+toward.z*1.25);player.rotation.y=Math.atan2(target.x-player.position.x,target.z-player.position.z)
    controls.target.set(player.position.x,player.position.y+1,player.position.z);camera.position.x+=player.position.x-controls.target.x;camera.position.z+=player.position.z-controls.target.z;controls.update()
    setAvatarAction(detail.action);actionRef.current=detail.action;setInteractionPrompt(detail.label)
    setWorldInteraction(detail.label+' — your avatar moved into position and began the interaction.')
    return
   }
   const person=hits.find(h=>h.object.userData.characterId)
   if(person){const c=characters.find(x=>x.id===person.object.userData.characterId);if(c){openCharacterChat(c);setSelected(null)}return}
   const feature=hits.find(h=>h.object.userData.worldFeature||h.object.userData.transport)
  if(feature){
   const kind=feature.object.userData.worldFeature||feature.object.userData.transport
   if(kind==='swimming-pool'||kind==='river'){
    setWorldInteraction(kind==='swimming-pool'?'Swimming pool selected. Move your avatar to the pool and choose Swim.':'River selected. Explore the riverbank; swimming interaction is available at the pool for now.')
    if(kind==='swimming-pool'){player.position.set(-19,0,-13);setAvatarAction('swimming');actionRef.current='swimming';controls.target.set(-19,1,-13);camera.position.set(-12,6,-5);controls.update()}
   }else{
    const mode=kind==='motorcycle'?'motorcycle':kind==='airplane'?'airplane':'car'
    setTransportMode(mode);setWalkMode(true);setWorldInteraction('Vehicle selected: '+mode+'. Use W/A/S/D or the directional controls to travel. Vehicle-follow movement is a prototype.')
   }
   return
  }
  const hit=hits.find(h=>h.object.userData.placeId)
   if(hit){const p=places.find(x=>x.id===hit.object.userData.placeId);if(p)setSelected(p)}
  }
  renderer.domElement.addEventListener('click',onClick)
  let frame=0
  const clock=new THREE.Clock()
  let lastWorldSave=0
  // Residents follow a lightweight daily routine instead of wandering randomly.
  // One simulated hour passes every 90 real seconds.
  const routineTargets=characters.map((c,i)=>({x:c.position[0],z:c.position[2],next:0,phase:-1,step:0,index:i}))
  const routineDestination=(c:VirtualCharacter,i:number,hour:number,step:number,status=c.status)=>{
   const role=c.role.toLowerCase()
   // Residents now commute across the connected geography, not only around the starter island.
   const islandWork=role.includes('microbi')||role.includes('research')||role.includes('doctor')||role.includes('engineer')?[7,0,7]
    :role.includes('software')||role.includes('architect')||role.includes('lawyer')||role.includes('accountant')?[7,0,-5]
    :role.includes('teacher')||role.includes('journal')||role.includes('urban')?[-7,0,7]
    :role.includes('designer')||role.includes('photograph')||role.includes('musician')||role.includes('chef')?[0,0,13]:[-4,0,-4]
   const workRegion=role.includes('farmer')||role.includes('agricultur')||role.includes('veterinar')?WORLD_REGIONS[2]
    :role.includes('environment')||role.includes('biolog')||role.includes('conserv')||role.includes('ecolog')?WORLD_REGIONS[3]
    :role.includes('engineer')||role.includes('software')||role.includes('architect')||role.includes('accountant')||role.includes('business')?WORLD_REGIONS[1]:WORLD_REGIONS[0]
   const work=workRegion.id==='island'?islandWork:[workRegion.spawn[0]+((i%5)-2)*3,0,workRegion.spawn[2]+((i%4)-1.5)*3]
   const socialRegion=WORLD_REGIONS[1+(i%(WORLD_REGIONS.length-1))]
   const social=status==='friend'||status==='family'?[-14+Math.cos(i*1.7)*4,0,4+Math.sin(i*1.7)*4]:[socialRegion.spawn[0]+Math.cos(i*1.7)*12,0,socialRegion.spawn[2]+Math.sin(i*1.7)*12]
   const home=[c.position[0],0,c.position[2]]
   const base=hour>=9&&hour<16?work:hour>=16&&hour<21?social:hour>=6&&hour<9?home:home
   const angle=(i*2.399+step*1.71)%(Math.PI*2),radius=1.2+(i%4)*.45
   return{x:base[0]+Math.cos(angle)*radius,z:base[2]+Math.sin(angle)*radius}
  }
  const lastPlayerPosition=player.position.clone()
  const animate=()=>{frame=requestAnimationFrame(animate);const delta=clock.getDelta(),t=clock.elapsedTime;if(t-lastWorldSave>5){lastWorldSave=t;try{localStorage.setItem('adeverse-world-position',JSON.stringify({x:player.position.x,y:player.position.y,z:player.position.z,rotation:player.rotation.y}))}catch{}}if(rain.visible){const p=rain.geometry.attributes.position as THREE.BufferAttribute;for(let i=0;i<p.count;i++){const y=p.getY(i)-.34;p.setY(i,y<0?30:y)}p.needsUpdate=true}const moving=player.position.distanceTo(lastPlayerPosition)>.002;lastPlayerPosition.copy(player.position)
   const parts=player.userData.parts as {torso:THREE.Group;headGroup:THREE.Group;arms:THREE.Group[];legs:THREE.Group[];glasses:THREE.Group;watch:THREE.Mesh}
   const playerAra=player.userData.araCharacter as any,playerAraMixer=player.userData.araMixer as THREE.AnimationMixer|undefined,playerLocomotion=player.userData.araLocomotion as {speed:number}|undefined
   if(playerAra&&playerAraMixer&&playerLocomotion){playerLocomotion.speed=moving&&actionRef.current==='standing'?1.55:0;playerAraMixer.update(delta);playerAra.update(delta)}
   const action=actionRef.current
   parts.torso.rotation.x=action==='sleeping'?-Math.PI/2:action==='sitting'?.18:action==='swimming'?.65:0
   const floorBaseY=Number(player.userData.floorBaseY??player.position.y)
   const jumpStarted=Number(player.userData.jumpStarted??0);const jumpElapsed=jumpStarted?Math.max(0,(performance.now()-jumpStarted)/1000):2;const jumpOffset=jumpElapsed<.72?Math.sin((jumpElapsed/.72)*Math.PI)*.85:0;if(jumpElapsed>=.72)player.userData.jumpStarted=0
   player.position.y=floorBaseY+(action==='sitting'?-.12:action==='sleeping'?-.72:action==='swimming'?-.28:0)+(moving&&action==='standing'?Math.abs(Math.sin(t*10))*.045:0)+jumpOffset
   parts.legs[0].rotation.x=action==='sitting'?-1.15:action==='sleeping'?0:moving?Math.sin(t*10)*.42:0
   parts.legs[1].rotation.x=action==='sitting'?-1.15:action==='sleeping'?0:moving?-Math.sin(t*10)*.42:0
   parts.arms[0].rotation.x=action==='eating'?-1.05:action==='sleeping'?-.15:action==='swimming'?Math.sin(t*5)*.5:moving?Math.sin(t*10)*.28:0
   parts.arms[1].rotation.x=action==='eating'?-1.05:action==='sleeping'?.15:action==='swimming'?-Math.sin(t*5)*.5:moving?-Math.sin(t*10)*.28:0
   parts.headGroup.rotation.x=action==='sleeping'?.18:0
   const worldHour=Math.floor(((t/90)+8)%24)
   npcMeshes.forEach((n,i)=>{const c=characters[i],target=routineTargets[i];if(t>target.next||target.phase!==worldHour){const destination=routineDestination(c,i,worldHour,target.step,String(n.root.userData.societyStatus||c.status||'stranger'));target.x=destination.x;target.z=destination.z;target.next=t+9+(i%5)*1.7;target.phase=worldHour;target.step++}
   const vx=target.x-n.root.position.x,vz=target.z-n.root.position.z,dist=Math.hypot(vx,vz),walking=dist>.18,speed=1.05
   if(walking){n.root.position.x+=vx/dist*speed*delta;n.root.position.z+=vz/dist*speed*delta;n.root.rotation.y=Math.atan2(vx,vz)}
   const mood=String(n.root.userData.relationshipMood||'Curious'),ara=n.root.userData.araCharacter as any,araMixer=n.root.userData.araMixer as THREE.AnimationMixer|undefined,locomotion=n.root.userData.araLocomotion as {speed:number}|undefined
   if(ara&&araMixer&&locomotion){
    n.root.position.y=0;locomotion.speed=walking?speed:0;araMixer.update(delta);ara.update(delta)
    if(n.root.userData.lastMood!==mood){ara.setExpression(/joy|happy|grateful|proud|affection/i.test(mood)?'happy':/sad|concern|frustrat|reflect/i.test(mood)?'sad':/curious|thoughtful|nostalgic/i.test(mood)?'surprised':'laughing');n.root.userData.lastMood=mood}
    if(n.root.position.distanceTo(player.position)<5)ara.lookAt(player.position);else ara.lookAt(null)
    return
   }
   n.root.position.y=Math.sin(t*1.7+i)*.035
   const gesture=/joy|happy|proud|affection|hope/i.test(mood)?Math.sin(t*5+i)*.28:/sad|concern|gentle|reflect/i.test(mood)?.16+Math.sin(t*1.2+i)*.035:/frustrat|angry/i.test(mood)?Math.sin(t*3+i)*.22:Math.sin(t*1.8+i)*.08
   n.armL.rotation.z=gesture-.12+(walking?Math.sin(t*8+i)*.13:0);n.armR.rotation.z=-gesture+.12-(walking?Math.sin(t*8+i)*.13:0)
   n.legs[0].rotation.x=walking?Math.sin(t*8+i)*.32:0;n.legs[1].rotation.x=walking?-Math.sin(t*8+i)*.32:0
   n.head.rotation.y=Math.sin(t*.8+i)*.09+(/curious|thoughtful/i.test(mood)?.12:0);n.root.rotation.z=/joy|happy|proud/i.test(mood)?Math.sin(t*3+i)*.035:0
  });controls.update();renderer.render(scene,camera)}
  animate()
  const resize=()=>{if(!host.current)return;camera.aspect=host.current.clientWidth/host.current.clientHeight;camera.updateProjectionMatrix();renderer.setSize(host.current.clientWidth,host.current.clientHeight)}
  const observer=new ResizeObserver(resize);observer.observe(el)
  return()=>{cancelAnimationFrame(frame);observer.disconnect();renderer.domElement.removeEventListener('click',onClick);controls.dispose();scene.traverse(o=>{const m=o as THREE.Mesh;if(m.geometry)m.geometry.dispose();if(m.material){const mats=Array.isArray(m.material)?m.material:[m.material];mats.forEach(x=>x.dispose())}});renderer.dispose();renderer.domElement.remove();engine.current=null}
 },[])

 useEffect(()=>{
  const e=engine.current;if(!e)return
  e.renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,quality==='high'?2:1.25))
 },[quality])

 useEffect(()=>{actionRef.current=avatarAction},[avatarAction])
 useEffect(()=>{try{localStorage.setItem('adeverse-avatar-outfit',avatarOutfit);localStorage.setItem('adeverse-wardrobe-mode',wardrobeMode);localStorage.setItem('adeverse-avatar-top',avatarTop);localStorage.setItem('adeverse-avatar-bottom',avatarBottom);localStorage.setItem('adeverse-avatar-footwear',avatarFootwear);localStorage.setItem('adeverse-avatar-glasses',String(showGlasses));localStorage.setItem('adeverse-avatar-accessory',avatarAccessory);localStorage.setItem('adeverse-world-time',worldTime);localStorage.setItem('adeverse-world-weather',worldWeather);localStorage.setItem('adeverse-world-mode',worldMode)}catch{}},[avatarOutfit,wardrobeMode,avatarTop,avatarBottom,avatarFootwear,showGlasses,avatarAccessory,worldTime,worldWeather,worldMode])
 useEffect(()=>{
  const e=engine.current;if(!e)return
  const parts=e.player.userData.parts as {glasses:THREE.Group;wardrobe:Record<string,THREE.Group>;accessories:Record<string,THREE.Group>;clothingPieces:{tops:Record<string,THREE.Group>;bottoms:Record<string,THREE.Group>;footwear:Record<string,THREE.Group>};shirt:THREE.Material;trousers:THREE.Material;shoe:THREE.Material;green:THREE.Material;red:THREE.Material}
  parts.glasses.visible=showGlasses
  Object.entries(parts.accessories||{}).forEach(([name,group])=>group.visible=name===avatarAccessory)
  Object.entries(parts.wardrobe).forEach(([name,group])=>group.visible=wardrobeMode==='outfit'&&name===avatarOutfit)
  Object.entries(parts.clothingPieces.tops).forEach(([name,group])=>group.visible=wardrobeMode==='mix'&&name===avatarTop)
  Object.entries(parts.clothingPieces.bottoms).forEach(([name,group])=>group.visible=wardrobeMode==='mix'&&name===avatarBottom)
  Object.entries(parts.clothingPieces.footwear).forEach(([name,group])=>group.visible=wardrobeMode==='mix'&&name===avatarFootwear)
  const shirt=parts.shirt as THREE.MeshStandardMaterial,trousers=parts.trousers as THREE.MeshStandardMaterial,shoe=parts.shoe as THREE.MeshStandardMaterial
  shirt.color.set(avatarOutfit==='casual'?0x2f6f83:avatarOutfit==='office'?0x202a39:avatarOutfit==='lab'?0xf4f5f1:avatarOutfit==='occasion'?0x17191f:avatarOutfit==='traditional'?0xeee2c8:avatarOutfit==='sports'?0x1e5b9a:avatarOutfit==='sleepwear'?0x778ca8:avatarOutfit==='scrubs'?0x2b9b91:avatarOutfit==='chef'?0xf4f0e5:avatarOutfit==='winter'?0x394e68:avatarOutfit==='beach'?0xe4c58e:avatarOutfit==='uniform'?0x263f68:avatarOutfit==='business-casual'?0x637a8c:0xf1eee4)
  trousers.color.set(avatarOutfit==='lab'?0x263b45:avatarOutfit==='traditional'?0xeee2c8:avatarOutfit==='sports'?0x202d42:avatarOutfit==='sleepwear'?0x778ca8:avatarOutfit==='scrubs'?0x2b9b91:avatarOutfit==='winter'?0x394e68:avatarOutfit==='beach'?0xe4c58e:avatarOutfit==='uniform'?0x263f68:0x17243a)
  shoe.color.set(avatarOutfit==='lab'?0x263b45:avatarOutfit==='sports'?0xe8f0ff:0x17191d)
 },[avatarOutfit,wardrobeMode,avatarTop,avatarBottom,avatarFootwear,showGlasses,avatarAccessory])
 useEffect(()=>{
  const e=engine.current,player=e?.player
  if(!player?.userData.araCharacter)return
  const request=++avatarBuildToken.current
  let cancelled=false
  const rebuild=async()=>{
   try{
    const {createCharacter}=await import('ara3d')
    const base:any={name:'ADEVERSE Founder',gender:1,ageYears:25,african:1,asian:0,caucasian:0,skin:'young_african_male',hair:'crop_taper',hairColor:'#171216',facialHair:'short_beard',faceShapes:true,speechShapes:true}
    const outfitMap:Record<string,string>={casual:'set_street_tee_jeans',polo:'set_street_tee_jeans',denim:'set_street_tee_jeans','smart-casual':'male_casualsuit02',office:'male_elegantsuit01','business-casual':'male_casualsuit02',lab:'male_worksuit01',occasion:'male_elegantsuit01',traditional:'set_aso_ebi',sports:'set_street_tee_jeans',sleepwear:'male_casualsuit01',scrubs:'male_worksuit01',chef:'male_worksuit01',winter:'male_casualsuit03',beach:'set_street_tee_jeans',uniform:'male_worksuit01',tuxedo:'toigo_suit_with_dinner_jacket',wedding:'toigo_suit_with_jacket_and_bowtie',agbada:'set_aso_ebi',kaftan:'set_thobe','academic-gown':'male_elegantsuit01','lab-ppe':'male_worksuit01',swimwear:'set_street_tee_jeans'}
    const tintMap:Record<string,string>={casual:'#2f6f83',polo:'#2b795f',denim:'#315578','smart-casual':'#536477',office:'#202a39','business-casual':'#637a8c',lab:'#f4f5f1',occasion:'#17191f',traditional:'#eee2c8',sports:'#1e5b9a',sleepwear:'#778ca8',scrubs:'#2b9b91',chef:'#f4f0e5',winter:'#394e68',beach:'#e4c58e',uniform:'#263f68',tuxedo:'#11151d',wedding:'#f2eee5',agbada:'#f0e4c8',kaftan:'#ddd2b9','academic-gown':'#202a39','lab-ppe':'#f5f6f2',swimwear:'#167e9a'}
    let params:any={...base,outfit:wardrobeMode==='mix'?'none':(outfitMap[avatarOutfit]||'set_street_tee_jeans'),outfitTint:tintMap[avatarOutfit]||'#2f6f83',outfitPattern:avatarOutfit==='agbada'||avatarOutfit==='traditional'?'as-made':'solid',shoes:avatarFootwear==='formal shoes'?'oxfords':avatarFootwear==='boots'?'combat_boots':avatarFootwear==='sandals'?'sandals':'sneakers'}
    if(wardrobeMode==='mix'){
     const topMap:Record<string,string>={'t-shirt':'oversized_tee',polo:'camp_shirt','dress shirt':'suit_shirt_tie',hoodie:'techwear_jacket',blazer:'uniform_shirt'}
     const bottomMap:Record<string,string>={jeans:'baggy_jeans','formal trousers':'suit_trousers',chinos:'trousers',joggers:'fatigue_pants',shorts:'cargo_shorts','scrub trousers':'uniform_trousers'}
     params={...params,top:topMap[avatarTop]||'oversized_tee',bottom:bottomMap[avatarBottom]||'baggy_jeans'}
     if(avatarTop==='blazer')params.jacket='suit_jacket'
    }
    const built=await createCharacter({preset:'The Gentleman',newFace:88421,params},{animations:['idle','walk','run'],detail:'medium'})
    if(cancelled||request!==avatarBuildToken.current){built.dispose();return}
    const oldCharacter=player.userData.araCharacter,oldRoot=player.userData.araRoot as THREE.Group|undefined
    if(oldRoot)player.remove(oldRoot)
    oldCharacter?.dispose?.()
    player.add(built.scene)
    player.userData.araCharacter=built;player.userData.araRoot=built.scene
    player.userData.araMixer=new THREE.AnimationMixer(built.scene)
    player.userData.araLocomotion=built.locomotion(player.userData.araMixer)
   }catch(error){console.error('ADEVERSE wardrobe character rebuild failed:',error)}
  }
  void rebuild()
  return()=>{cancelled=true}
 },[avatarOutfit,wardrobeMode,avatarTop,avatarBottom,avatarFootwear])
 const applyResidentEmotion=(character:VirtualCharacter,mood:string)=>{
  const resident=engine.current?.characters.find(n=>n.root.userData.characterId===character.id)
  if(resident)resident.root.userData.relationshipMood=mood
 }
 const openCharacterChat=(character:VirtualCharacter)=>{
  setActiveCharacter(character);setChatDraft('')
  const profile=loadRelationshipProfile(character.id);setRelationshipProfile(profile);updateMood(profile.mood||'Curious');applyResidentEmotion(character,profile.mood||'Curious')
  let history:{from:string;text:string}[]=[]
  try{const saved=localStorage.getItem('adeverse-relationship-chat-'+character.id);if(saved){const parsed=JSON.parse(saved);if(Array.isArray(parsed))history=parsed.filter((m:any)=>m&&typeof m.from==='string'&&typeof m.text==='string').slice(-100)}}catch{}
  setChatMessages(history.length?history:[{from:character.name,text:character.greeting}])
 }
 const persistCharacterChat=(character:VirtualCharacter,messages:{from:string;text:string}[])=>{
  try{localStorage.setItem('adeverse-relationship-chat-'+character.id,JSON.stringify(messages.slice(-100)));localStorage.setItem('adeverse-relationship-chat-updated-'+character.id,String(Date.now()));window.dispatchEvent(new CustomEvent('adeverse:relationship-chat-updated',{detail:{personId:character.id}}))}catch{}
 }
 const ensureVirtualCompanion=async(character:VirtualCharacter)=>{
  if(!supabase)return null
  const {data:userData,error:userError}=await supabase.auth.getUser()
  if(userError||!userData.user)return null
  const companionKey='virtual-universe:'+character.id
  const {data:existing,error:lookupError}=await supabase.from('adeverse_ai_companions').select('id').eq('companion_key',companionKey).maybeSingle()
  if(lookupError)throw new Error('Could not load this resident’s private AI identity: '+lookupError.message)
  if(existing?.id)return existing.id as string
  const persona={personality:character.personality||'An individually written, friendly and curious personality',occupation:character.role,origin:character.origin,heritage:character.heritage,race:character.race,languages:character.languages,backstory:character.history,relationshipType:'fictional friend',greeting:character.greeting,age:'adult fictional character',communicationStyle:'Speak naturally in a distinct voice consistent with this individual biography. Do not infer personality from ethnicity or birthplace.',boundaries:'Respect user boundaries, encourage healthy real-world relationships, never claim to be human or conscious.'}
  const {data:created,error:createError}=await supabase.from('adeverse_ai_companions').insert({owner_id:userData.user.id,companion_key:companionKey,display_name:character.name,companion_type:'friend',persona}).select('id').single()
  if(createError||!created)throw new Error('Could not create the resident’s private AI identity: '+(createError?.message||'unknown database error'))
  return created.id as string
 }
 const sendMessage=async(value:string)=>{
  const message=value.trim();if(!message||!activeCharacter||aiChatBusy)return
  const character=activeCharacter
  const nextMessages=[...chatMessages,{from:'You',text:message}]
  setChatMessages(nextMessages);persistCharacterChat(character,nextMessages);setChatDraft('')
  setAiChatBusy(true)
  try{
   if(!supabase)throw new Error('Supabase is not configured.')
   const {data:sessionData,error:sessionError}=await supabase.auth.getSession()
   const accessToken=sessionData.session?.access_token
   if(sessionError||!accessToken)throw new Error('Sign in to ADEVERSE to use persistent AI conversations. Your message remains saved locally.')
   const companionId=await ensureVirtualCompanion(character)
   if(!companionId)throw new Error('Could not verify your signed-in account.')
   const ownerId=sessionData.session?.user.id
   if(!ownerId)throw new Error('Your sign-in session expired. Sign in again to continue this conversation.')
   const conversationStorageKey='adeverse-ai-character-conversation-'+ownerId+'-'+character.id
   let conversationId:string|null=null
   try{conversationId=localStorage.getItem(conversationStorageKey)}catch{}
   const controller=new AbortController()
   const requestTimeout=window.setTimeout(()=>controller.abort(),65000)
   let answer=''
   let finished=false
   try{
    const response=await fetch(import.meta.env.VITE_SUPABASE_URL+'/functions/v1/adeverse-ai',{
     method:'POST',
     headers:{'Content-Type':'application/json',Authorization:'Bearer '+accessToken,apikey:import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY},
     body:JSON.stringify({assistant_key:'virtual_friend',conversation_id:conversationId,companion_id:companionId,message}),
     signal:controller.signal
    })
    if(!response.ok){const payload=await response.json().catch(()=>({}));throw new Error(payload?.error||'AI request failed ('+response.status+').')}
    if(!response.body)throw new Error('The AI response stream is unavailable.')
    const reader=response.body.getReader()
    const decoder=new TextDecoder()
    let buffer=''
    const handlePacket=(row:string)=>{
     if(!row.trim())return
     let packet:any
     try{packet=JSON.parse(row)}catch{throw new Error('The AI service returned an unreadable response. Please try again.')}
     if(packet.type==='start'&&typeof packet.conversation_id==='string'){
      conversationId=packet.conversation_id
      try{localStorage.setItem(conversationStorageKey,packet.conversation_id)}catch{}
     }
     if(packet.type==='delta'&&typeof packet.text==='string')answer+=packet.text
     if(packet.type==='done'){finished=true;if(typeof packet.answer==='string')answer=packet.answer}
     if(packet.type==='error')throw new Error(packet.error||'The AI response failed.')
    }
    try{
     while(true){
      const {value,done}=await reader.read()
      if(done)break
      buffer+=decoder.decode(value,{stream:true})
      const rows=buffer.split(/\r?\n/)
      buffer=rows.pop()||''
      for(const row of rows)handlePacket(row)
     }
     buffer+=decoder.decode()
     if(buffer.trim())handlePacket(buffer)
    }finally{reader.releaseLock()}
   }catch(error){
    if(controller.signal.aborted)throw new Error('The AI companion took too long to respond. Your message is saved; please try again.')
    throw error
   }finally{window.clearTimeout(requestTimeout)}
   if(!finished||!answer.trim())throw new Error('The AI response ended unexpectedly. Please try again.')
   const replyMessages=[...nextMessages,{from:character.name,text:answer.trim()}]
   setChatMessages(replyMessages);persistCharacterChat(character,replyMessages)
   const result=processRelationshipMessage(character.name,message,relationshipProfile)
   setRelationshipProfile(result.profile);saveRelationshipProfile(character.id,result.profile)
   updateMood(result.profile.mood);applyResidentEmotion(character,result.profile.mood)
  }catch(error){
   const reason=error instanceof Error?error.message:'AI service unavailable.'
   setChatMessages(current=>{const updated=[...current,{from:'System',text:'AI companion unavailable: '+reason+' Your message is saved on this device; no AI reply was generated.'}];persistCharacterChat(character,updated);return updated})
  }finally{setAiChatBusy(false)}
 }
 const speak=(value:string)=>{if('speechSynthesis'in window){window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(value);u.rate=.96;window.speechSynthesis.speak(u)}}
 const startVoiceInput=()=>{
  const w=window as Window&{webkitSpeechRecognition?:new()=>any;SpeechRecognition?:new()=>any}
  const Recognition=w.SpeechRecognition||w.webkitSpeechRecognition
  if(!Recognition){setChatMessages(m=>[...m,{from:'System',text:'Voice input is not supported in this browser. You can still type a message.'}]);return}
  const recognition=new Recognition();recognition.lang='en-US';recognition.interimResults=false
  recognition.onresult=(event:any)=>setChatDraft(event.results?.[0]?.[0]?.transcript||'')
  recognition.onerror=()=>setChatMessages(m=>[...m,{from:'System',text:'Microphone input was unavailable. Check browser microphone permission.'}])
  recognition.start()
 }
 const travelToRegion=(regionId:string)=>{const e=engine.current;if(!e)return;const region=WORLD_REGIONS.find(r=>r.id===regionId);if(!region)return;if(interiorRef.current){e.scene.remove(interiorRef.current);interiorRef.current=null}e.scene.traverse(o=>{if(o.userData.placeId)o.visible=true});setInsidePlace(null);setSelected(null);setActiveRegion(region.id);e.player.position.set(...region.spawn);e.player.userData.floorBaseY=0;e.player.rotation.y=Math.PI/2;setTransportMode('walk');setWalkMode(true);setAvatarAction('standing');actionRef.current='standing';e.controls.enabled=true;e.controls.minDistance=4.5;e.controls.maxDistance=54;e.controls.maxPolarAngle=Math.PI*.49;e.controls.target.set(region.spawn[0],1,region.spawn[2]);e.camera.position.set(region.spawn[0]+10,8,region.spawn[2]+14);e.controls.update();setWorldInteraction('Travelled to '+region.name+'. '+region.description);logWorldActivity('Open-world travel',region.name)}
 const syncActiveRegion=(x:number)=>{const nearest=WORLD_REGIONS.reduce((best,region)=>Math.abs(region.center[0]-x)<Math.abs(best.center[0]-x)?region:best,WORLD_REGIONS[0]);setActiveRegion(current=>current===nearest.id?current:nearest.id)}
 const focus=(place:Place)=>{
  setSelected(place)
  const e=engine.current;if(!e)return
  const [x,,z]=place.position
  e.controls.target.set(x,2,z);e.camera.position.set(x+12,10,z+14);e.controls.update()
 }
 const enterPlace=(place:Place)=>{
  const e=engine.current;if(!e)return
  if(interiorRef.current){e.scene.remove(interiorRef.current);interiorRef.current=null}
  e.scene.traverse(o=>{if(o.userData.placeId===place.id)o.visible=false})
  const roomName=roomsFor(place)[0]
  e.player.position.set(place.position[0],place.position[1],place.position[2]+1.55)
  e.player.userData.floorBaseY=place.position[1]
  e.player.rotation.y=Math.PI
  interiorRef.current=createInterior(e.scene,place,roomName)
  setActiveRoom(roomName)
  e.controls.enabled=false;e.controls.target.set(place.position[0],1.1,place.position[2]+.2)
  e.camera.position.set(place.position[0]+5,3.5,place.position[2]+6);e.controls.minDistance=1;e.controls.maxDistance=7;e.controls.maxPolarAngle=Math.PI*.82;e.controls.update()
  setInsidePlace(place);setSelected(null);setWalkMode(true)
 }
 const changeRoom=(roomName:string)=>{
  const e=engine.current;if(!e||!insidePlace)return
  if(interiorRef.current)e.scene.remove(interiorRef.current)
  interiorRef.current=createInterior(e.scene,insidePlace,roomName);setActiveRoom(roomName)
  const upperFloor=/Upper Floor|Second Floor/.test(roomName);const levelY=insidePlace.position[1]+(upperFloor?4.4:0)
  e.player.position.set(insidePlace.position[0],levelY,insidePlace.position[2]+1.55)
  e.player.userData.floorBaseY=levelY
  e.camera.position.set(insidePlace.position[0]+5,levelY+3.5,insidePlace.position[2]+6)
  e.controls.target.set(insidePlace.position[0],levelY+1.1,insidePlace.position[2]+.2);e.controls.update();setWalkMode(true)
 }
 useEffect(()=>{if(roomDoorRequest){changeRoom(roomDoorRequest);setRoomDoorRequest(null)}},[roomDoorRequest])
 const stopAvatarAction=()=>{setAvatarAction('standing');actionRef.current='standing';setInteractionPrompt(null);setWorldInteraction('Your avatar is standing and ready to move.')}
  const exitInterior=()=>{
  const e=engine.current;if(!e)return
  if(interiorRef.current){e.scene.remove(interiorRef.current);interiorRef.current=null}
  e.scene.traverse(o=>{if(o.userData.placeId)o.visible=true})
  const doorwayZ=insidePlace?insidePlace.position[2]+5.2:3.5
  e.player.position.set(insidePlace?.position[0]||0,insidePlace?.position[1]||0,doorwayZ)
  e.player.userData.floorBaseY=insidePlace?.position[1]||0
  e.controls.minDistance=2.1;e.controls.maxDistance=36;e.controls.minPolarAngle=.12;e.controls.maxPolarAngle=Math.PI*.43
  e.controls.enabled=false;e.camera.position.set(e.player.position.x+7,5,e.player.position.z+8);e.controls.target.set(e.player.position.x,1,e.player.position.z);e.controls.update();setInsidePlace(null);setActiveRoom('Living Room');setWalkMode(true)
 }
 const inviteGuestInside=()=>{
  const e=engine.current;if(!e||!insidePlace)return
  const guest=e.characters.find(c=>c.root.userData.characterId===guestToInvite)
  if(!guest)return
  guest.root.visible=true
  guest.root.position.set(e.player.position.x+1.35,0,e.player.position.z-.35)
  guest.root.rotation.y=Math.PI/2
  setActiveCharacter(characters.find(c=>c.id===guestToInvite)||null)
  const chosen=characters.find(c=>c.id===guestToInvite)
  if(chosen)setChatMessages([{from:chosen.name,text:'Thanks for inviting me in. This place is lovely!'}])
  updateMood('Joyful')
 };
 const visitSocial=(place:Place)=>{
  focus(place)
  setMeetingPlace(place.id)
  try{localStorage.setItem('adeverse-social-meeting-place',place.id)}catch{}
 }
 const updateJoystick=(event:PointerEvent<HTMLDivElement>)=>{
  const pad=joystickPad.current;if(!pad)return
  const rect=pad.getBoundingClientRect(),radius=Math.min(rect.width,rect.height)*.34
  const rawX=event.clientX-(rect.left+rect.width/2),rawY=event.clientY-(rect.top+rect.height/2)
  const length=Math.hypot(rawX,rawY),scale=length>radius?radius/length:1
  const x=THREE.MathUtils.clamp(rawX*scale/radius,-1,1),y=THREE.MathUtils.clamp(rawY*scale/radius,-1,1)
  joystickVector.current={x,y}
  if(joystickKnob.current)joystickKnob.current.style.transform='translate('+x*radius+'px,'+y*radius+'px)'
 }
 const beginJoystick=(event:PointerEvent<HTMLDivElement>)=>{
  event.preventDefault();joystickPointer.current=event.pointerId;event.currentTarget.setPointerCapture(event.pointerId);updateJoystick(event)
  if(joystickTick.current!==null)window.clearInterval(joystickTick.current)
  joystickTick.current=window.setInterval(()=>{const v=joystickVector.current;if(Math.abs(v.x)+Math.abs(v.y)>.08)mobileMove(v.x,v.y)},45)
 }
 const dragJoystick=(event:PointerEvent<HTMLDivElement>)=>{if(joystickPointer.current===event.pointerId)updateJoystick(event)}
 const endJoystick=(event:PointerEvent<HTMLDivElement>)=>{
  if(joystickPointer.current!==event.pointerId)return;joystickPointer.current=null;joystickVector.current={x:0,y:0}
  if(joystickKnob.current)joystickKnob.current.style.transform='translate(0px,0px)'
  if(joystickTick.current!==null){window.clearInterval(joystickTick.current);joystickTick.current=null}
 }
 useEffect(()=>()=>{if(joystickTick.current!==null)window.clearInterval(joystickTick.current)},[])
 const mobileMove=(dx:number,dz:number)=>{
  const e=engine.current;if(!e)return
  if(insidePlace||transportMode==='walk'){const angle=Math.atan2(e.camera.position.x-e.player.position.x,e.camera.position.z-e.player.position.z),forward=-dz,right=dx;const worldX=Math.cos(angle)*right-Math.sin(angle)*forward,worldZ=-Math.sin(angle)*right-Math.cos(angle)*forward;move(worldX*(sprint?1.05:.55),worldZ*(sprint?1.05:.55));return}
  if(dx)e.player.rotation.y+=dx*.14
  if(dz){const speed=transportMode==='car'?.72:transportMode==='motorcycle'?.9:.62,direction=dz<0?1:-1;e.player.position.x=THREE.MathUtils.clamp(e.player.position.x+Math.sin(e.player.rotation.y)*speed*direction,-35,875);e.player.position.z=THREE.MathUtils.clamp(e.player.position.z+Math.cos(e.player.rotation.y)*speed*direction,-82,82)}
  syncActiveRegion(e.player.position.x)
  const vehicle=transportMode==='car'?e.transportModels.car:transportMode==='motorcycle'?e.transportModels.bike:e.transportModels.plane
  for(const model of [e.transportModels.car,e.transportModels.bike,e.transportModels.plane])model.visible=model===vehicle
  vehicle.position.set(e.player.position.x,e.player.position.y,e.player.position.z);vehicle.rotation.y=e.player.rotation.y
  e.controls.target.set(e.player.position.x,e.player.position.y+(cameraMode==='first'?1.58:1),e.player.position.z);if(cameraMode==='first')e.camera.position.set(e.player.position.x,e.player.position.y+1.58,e.player.position.z+.12);else e.camera.position.set(e.player.position.x+5,e.player.position.y+3.5,e.player.position.z+6);e.controls.update()
 }
 const jumpAvatar=()=>{const e=engine.current;if(!e||avatarAction!=='standing')return;e.player.userData.jumpStarted=performance.now();setWorldInteraction('Jump!')}
 const switchCameraMode=()=>{const e=engine.current;if(!e)return;const next=cameraMode==='third'?'first':'third';setCameraMode(next);e.controls.target.set(e.player.position.x,e.player.position.y+(next==='first'?1.58:1.05),e.player.position.z);if(next==='first'){e.camera.position.set(e.player.position.x,e.player.position.y+1.58,e.player.position.z+.12);e.controls.minDistance=.05;e.controls.maxDistance=.05;e.controls.enablePan=false}else{e.camera.position.set(e.player.position.x+5,e.player.position.y+3.5,e.player.position.z+6);e.controls.minDistance=2.1;e.controls.maxDistance=36;e.controls.minPolarAngle=.12;e.controls.maxPolarAngle=Math.PI*.43;e.controls.enablePan=true}e.controls.update()}
 const mobileAltitude=(direction:number)=>{const e=engine.current;if(!e||transportMode!=='airplane')return;e.player.position.y=THREE.MathUtils.clamp(e.player.position.y+direction*.65,0,18);e.player.userData.floorBaseY=e.player.position.y;e.transportModels.plane.position.y=e.player.position.y;e.controls.target.set(e.player.position.x,e.player.position.y+1,e.player.position.z);e.camera.position.set(e.player.position.x+5,e.player.position.y+3.5,e.player.position.z+6);e.controls.update()}
 const move=(dx:number,dz:number)=>{
  const e=engine.current;if(!e)return
  if(walkMode||insidePlace){
   if(insidePlace){
    const localX=e.player.position.x-insidePlace.position[0],localZ=e.player.position.z-insidePlace.position[2]
    e.player.position.x=insidePlace.position[0]+THREE.MathUtils.clamp(localX+dx,-3.35,3.35)
    e.player.position.z=insidePlace.position[2]+THREE.MathUtils.clamp(localZ+dz,-3.25,3.05)
    if(e.player.position.z>=insidePlace.position[2]+2.98){exitInterior();return}
   }else{
    e.player.position.x=THREE.MathUtils.clamp(e.player.position.x+dx,-35,875)
    e.player.position.z=THREE.MathUtils.clamp(e.player.position.z+dz,-82,82)
   }
   if(dx||dz)e.player.rotation.y=Math.atan2(dx,dz)
   syncActiveRegion(e.player.position.x)
   const vehicle=transportMode==='car'?e.transportModels.car:transportMode==='motorcycle'?e.transportModels.bike:transportMode==='airplane'?e.transportModels.plane:null
   for(const model of [e.transportModels.car,e.transportModels.bike,e.transportModels.plane])model.visible=model===vehicle
   if(vehicle){vehicle.position.set(e.player.position.x,e.player.position.y,e.player.position.z);vehicle.rotation.y=e.player.rotation.y}
   e.controls.target.set(e.player.position.x,e.player.position.y+(cameraMode==='first'?1.58:1),e.player.position.z)
   e.camera.position.x+=dx;e.camera.position.z+=dz
  }else{
   e.camera.position.x+=dx;e.camera.position.z+=dz;e.controls.target.x+=dx;e.controls.target.z+=dz
  }
  e.controls.update()
 }
 useEffect(()=>{
  const onWardrobeUnlock=(event:Event)=>{const detail=(event as CustomEvent<{outfit:string;item:string}>).detail;if(!detail?.outfit)return;setAvatarOutfit(detail.outfit);setWardrobeMode('outfit');setWorldInteraction(detail.item+' purchased and equipped. Open the Wardrobe to customise further.')};
  const onVehicleSelected=(event:Event)=>{const detail=(event as CustomEvent<{name:string;type:string}>).detail;if(!detail)return;const mode=detail.type==='Motorcycle'?'motorcycle':detail.type==='Aircraft'?'airplane':detail.type==='Car'||detail.type==='SUV'?'car':'walk';setTransportMode(mode);setWalkMode(true);setWorldInteraction(mode==='walk'?detail.name+' is owned, but this vehicle type is not yet drivable in the current world build.':detail.name+' selected. Use the driving controls to travel.')};
  const onSocietyUpdated=(event:Event)=>{const detail=(event as CustomEvent<{people:{id:string;status:string}[]}>).detail;if(!detail?.people)return;const e=engine.current;if(e){for(const person of detail.people){const resident=e.characters.find(item=>item.root.userData.characterId===person.id);if(resident)resident.root.userData.societyStatus=person.status}}setWorldInteraction('Society changes saved. Resident routines will reflect updated friendships and family circles.')};
  window.addEventListener('adeverse:wardrobe-unlock',onWardrobeUnlock);window.addEventListener('adeverse:vehicle-selected',onVehicleSelected);window.addEventListener('adeverse:society-updated',onSocietyUpdated);
  return()=>{window.removeEventListener('adeverse:wardrobe-unlock',onWardrobeUnlock);window.removeEventListener('adeverse:vehicle-selected',onVehicleSelected);window.removeEventListener('adeverse:society-updated',onSocietyUpdated)};
 },[]);
 useEffect(()=>{
  const e=engine.current;if(!e)return
  const night=worldTime==='night',sunset=worldTime==='sunset'
  const sky=night?0x071225:sunset?0x563d4a:0x8fc7e8
  e.scene.background=new THREE.Color(sky)
  if(e.scene.fog instanceof THREE.FogExp2){e.scene.fog.color.set(worldWeather==='mist'?0xaab9c5:sky);e.scene.fog.density=worldWeather==='mist'?.006:.0022}
  e.hemi.intensity=night?.42:sunset?1.15:2.1;e.hemi.color.set(night?0x526b9a:sunset?0xffb18a:0xbad9ff)
  e.sun.intensity=night?.12:sunset?1.7:3.1;e.sun.color.set(night?0x7897d4:sunset?0xff9a62:0xffd5a1)
  e.sun.position.set(sunset?18:-18,night?10:28,14)
  e.rain.visible=worldWeather==='rain'
  const stars=e.scene.getObjectByName('adeverse-starfield');if(stars)stars.visible=night
 },[worldTime,worldWeather])

 useEffect(()=>{
  const e=engine.current;if(!e)return
  if(worldMode==='imperfect'){
   e.scene.fog=new THREE.FogExp2(worldTime==='night'?0x111827:0x66534b,.0028)
   e.hemi.intensity=worldTime==='night'?.3:.92
   e.sun.intensity=worldTime==='night'?.08:1.45
  }else{
   const sky=worldTime==='night'?0x071225:worldTime==='sunset'?0x563d4a:0x8fc7e8
   e.scene.fog=new THREE.FogExp2(worldWeather==='mist'?0xaab9c5:sky,worldWeather==='mist'?.006:.0022)
   e.hemi.intensity=worldTime==='night'?.42:worldTime==='sunset'?1.15:2.1
   e.sun.intensity=worldTime==='night'?.12:worldTime==='sunset'?1.7:3.1
  }
 },[worldMode,worldTime,worldWeather])


 useEffect(()=>{
  const e=engine.current
  if(e){
   e.controls.enabled=true
   if(walkMode){e.camera.position.set(e.player.position.x+5,e.player.position.y+3.5,e.player.position.z+6);e.controls.target.set(e.player.position.x,e.player.position.y+1,e.player.position.z)}
  }
  if(!walkMode)return
  const keys=new Set<string>()
  const down=(ev:KeyboardEvent)=>{if(['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(ev.key)){ev.preventDefault();keys.add(ev.key.toLowerCase())}}
  const up=(ev:KeyboardEvent)=>keys.delete(ev.key.toLowerCase())
  let frame=0
  const tick=()=>{const e=engine.current;if(e){const speed=transportMode==='walk'?(sprint?.2:.12):transportMode==='car'?.22:transportMode==='motorcycle'?.29:.42;let dx=0,dz=0;
   if(transportMode==='walk'){if(keys.has('w')||keys.has('arrowup'))dz-=speed;if(keys.has('s')||keys.has('arrowdown'))dz+=speed;if(keys.has('a')||keys.has('arrowleft'))dx-=speed;if(keys.has('d')||keys.has('arrowright'))dx+=speed;if(dx||dz)move(dx,dz)}
   else{const turning=(keys.has('a')||keys.has('arrowleft')?-1:0)+(keys.has('d')||keys.has('arrowright')?1:0);if(turning)e.player.rotation.y+=turning*(transportMode==='airplane'?.025:.035);const throttle=(keys.has('w')||keys.has('arrowup')?1:0)-(keys.has('s')||keys.has('arrowdown')?1:0);if(throttle){dx=Math.sin(e.player.rotation.y)*speed*throttle;dz=Math.cos(e.player.rotation.y)*speed*throttle;move(dx,dz)}if(transportMode==='airplane'){if(keys.has(' '))e.player.position.y=Math.min(18,e.player.position.y+.12);if(keys.has('shift'))e.player.position.y=Math.max(0,e.player.position.y-.12)}}
  }frame=requestAnimationFrame(tick)}
  window.addEventListener('keydown',down);window.addEventListener('keyup',up);tick()
  return()=>{cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up)}
 },[walkMode,transportMode,insidePlace])

 return <section className={expanded?'virtual-universe expanded':'virtual-universe'}>


  <header className="vu-top"><button className="vu-back" onClick={onClose}><ArrowLeft size={17}/> Back to ADEVERSE</button><div className="vu-brand"><span>✦</span><div><strong>ADEVERSE VIRTUAL UNIVERSE</strong><small>WORLD BUILDING · PHASE 02</small></div></div><div className="vu-top-actions"><OrientationControl/><button onClick={()=>setQuality(q=>q==='high'?'balanced':'high')}>{quality==='high'?'High detail':'Balanced'}</button><button aria-label={expanded?'Exit fullscreen':'Expand universe'} onClick={()=>setExpanded(v=>!v)}>{expanded?<Minimize2 size={16}/>:<Maximize2 size={16}/>}</button><button aria-label="Close universe" onClick={onClose}><X size={17}/></button></div></header>
  <div className="vu-stage"><div className="vu-canvas-host" ref={host}/>
   <div className="vu-overlay-top"><span><i/> WORLD ONLINE</span><span>YOUR PRIVATE DIGITAL WORLD</span></div>
   <div className="vu-map-label"><Compass size={14}/> {WORLD_REGIONS.find(r=>r.id===activeRegion)?.name.toUpperCase()||'ADEVERSE ISLAND'} <small>· OPEN WORLD</small></div>
   <div className="vu-region-travel"><div className="vu-region-title"><strong>OPEN WORLD · REGIONS</strong><small>Travel beyond the island</small></div><div className="vu-region-buttons">{WORLD_REGIONS.map(region=><button key={region.id} className={activeRegion===region.id?'active':''} onClick={()=>travelToRegion(region.id)}><b>{region.icon}</b><span>{region.name}</span><small>{region.subtitle}</small></button>)}</div><p>{WORLD_REGIONS.find(r=>r.id===activeRegion)?.description}</p></div>
   <div className="vu-reference-hud-top">
    <div className="vu-reference-brand"><span>A</span><div><strong>ADEVERSE</strong><small><i/> {insidePlace?insidePlace.title+' · '+activeRoom:'Founder Residence · World View'}</small></div></div>
    <div className="vu-reference-tools"><div className="vu-weather-switch" aria-label="World time and weather"><button className={worldTime==='day'?'active':''} onClick={()=>{setWorldTime('day');setWorldWeather('clear')}} title="Day">☀</button><button className={worldTime==='sunset'?'active':''} onClick={()=>setWorldTime('sunset')} title="Sunset">🌅</button><button className={worldTime==='night'?'active':''} onClick={()=>setWorldTime('night')} title="Night">☾</button><button className={worldWeather==='rain'?'active':''} onClick={()=>setWorldWeather(worldWeather==='rain'?'clear':'rain')} title="Rain">🌧</button></div>
     <button className={'vu-world-mode '+(worldMode==='perfect'?'perfect':'imperfect')} onClick={()=>setWorldMode(v=>v==='perfect'?'imperfect':'perfect')}><i/>{worldMode==='perfect'?'Perfect World':'Imperfect World'}</button>
     <button className="vu-guide-button" onClick={()=>setGuideOpen(v=>!v)}>ⓘ <span>Guide</span></button>
    </div>
   </div>
   {guideOpen&&<aside className="vu-guide-card"><button onClick={()=>setGuideOpen(false)} aria-label="Close guide">×</button><strong>HOW TO EXPLORE</strong><p>Drag the world to rotate the camera. Pinch or scroll to zoom. Use the movement pad to walk, Run to sprint, Cam to switch perspective, Jump to hop and Use to interact with nearby objects.</p><p>Tap a building to inspect it, then choose Enter. Open World Menu for travel, wardrobe, rooms and activities.</p></aside>}
   <div className="vu-reference-actions"><span className="vu-camera-indicator">◉ {cameraMode==='third'?'Third-person':'First-person'}</span><button onClick={()=>setSprint(v=>!v)} className={sprint?'active':''}>🏃 <small>{sprint?'Running':'Run'}</small></button><button onClick={switchCameraMode}>🎥 <small>Cam</small></button><button onClick={jumpAvatar}>⬆ <small>Jump</small></button><button onClick={()=>{if(selected)enterPlace(selected);else if(insidePlace)exitInterior();else setWorldInteraction('Tap a building or interactive object first, then use the action button.')}}>⚡ <small>Use</small></button></div>
   <div className="vu-controls-hint">{walkMode?'W A S D / ARROW KEYS TO MOVE':'DRAG TO ORBIT · SCROLL TO ZOOM · DOUBLE-TAP PEOPLE OR BUILDINGS'}</div>
   <div className="vu-action-rail"><button className={walkMode?'active':''} onClick={()=>setWalkMode(v=>!v)}><Move3D size={16}/>{walkMode?'Walk mode on':'Walk mode'}</button><button onClick={switchCameraMode}>{cameraMode==='third'?'First-person view':'Third-person view'}</button><button onClick={()=>{const e=engine.current;if(e){e.camera.position.set(17,14,19);e.controls.target.set(0,1,0);e.controls.update()}setSelected(null);setCameraMode('third')}}><RotateCcw size={16}/> Reset view</button></div>
   {activeCharacter&&<aside className="vu-chat-card"><button className="vu-chat-close" onClick={()=>setActiveCharacter(null)}><X size={15}/></button><span className="vu-card-kicker">AI-POWERED VIRTUAL CHARACTER</span><h3>{activeCharacter.name}</h3><span className="vu-mood-chip">● {relationshipProfile.emotion} · {characterMood}</span><small>{activeCharacter.role} · {activeCharacter.personality}</small><div className="vu-relationship-stats"><span>Trust <b>{Math.round(relationshipProfile.trust)}%</b></span><span>Closeness <b>{Math.round(relationshipProfile.closeness)}%</b></span><span>Interactions <b>{relationshipProfile.interactionCount}</b></span></div>{relationshipProfile.memories.length>0&&<div className="vu-relationship-memories"><strong>RECENT USER EMOTION SIGNALS</strong>{relationshipProfile.memories.slice(-3).reverse().map((memory,i)=><div key={memory.at+i}><span>YOU · {memory.emotion}</span><p>{memory.text}</p></div>)}</div>}<div className="vu-chat-log">{chatMessages.map((m,i)=><div key={i} className={m.from==='You'?'vu-chat-message mine':m.from==='System'?'vu-chat-message system':'vu-chat-message'}><b>{m.from}</b><p>{m.text}</p>{m.from===activeCharacter.name&&<button onClick={()=>speak(m.text)}>🔊 Listen</button>}</div>)}</div><form onSubmit={e=>{e.preventDefault();sendMessage(chatDraft)}} className="vu-chat-compose"><button type="button" onClick={startVoiceInput}>🎙</button><input value={chatDraft} maxLength={12000} aria-label={'Message '+activeCharacter.name} onChange={e=>setChatDraft(e.target.value)} placeholder={aiChatBusy?'Your companion is thinking…':'Write a message...'}/><button type="submit" disabled={aiChatBusy}>{aiChatBusy?'Thinking…':'Send'}</button></form><p className="vu-chat-disclaimer">AI-generated conversation with account-backed chat history when signed in and the service is available. Characters are fictional, not conscious people. Browser speech tools provide speech input and read-aloud, not live voice calls.</p></aside>}
   {interactionPrompt&&<div className="vu-interaction-prompt"><span>{interactionPrompt}</span><button onClick={stopAvatarAction}>Stand up / Finish</button></div>}
   {insidePlace&&<div className="vu-interior-banner"><span>INSIDE · {insidePlace.title.toUpperCase()} · {activeRoom.toUpperCase()} <small>WASD / ARROWS / JOYSTICK · WALK TO THE ENTRANCE TO EXIT</small></span><button onClick={exitInterior}><ArrowLeft size={15}/> Exit building</button></div>}
   {selected&&<aside className="vu-place-card"><button className="vu-card-close" onClick={()=>setSelected(null)}><X size={15}/></button><span className="vu-card-kicker"><MapPin size={12}/> WORLD LANDMARK</span><h3>{selected.title}</h3><small>{selected.subtitle}</small><p>{selected.description}</p><button className="vu-enter-place" onClick={()=>enterPlace(selected)}>Enter with your avatar <ArrowLeft size={14}/></button>{['nigeria','uk','france','uae'].includes(selected.id)&&<><button className="vu-enter-place" onClick={()=>{setMeetingPlace(selected.id);try{localStorage.setItem('adeverse-social-meeting-place',selected.id)}catch{}}}>{meetingPlace===selected.id?'Your meeting place ✓':'Set as meeting place'} <ArrowLeft size={14}/></button>{meetingPlace===selected.id&&<small className="vu-meeting-confirm">Saved as your preferred virtual meeting destination.</small>}</>}</aside>}
   <div className="vu-joystick" onPointerDown={beginJoystick} onPointerMove={dragJoystick} onPointerUp={endJoystick} onPointerCancel={endJoystick} onLostPointerCapture={endJoystick} onContextMenu={e=>e.preventDefault()} aria-label="Drag joystick to move and steer"><div className="vu-joystick-ring" ref={joystickPad}><span className="vu-joystick-direction north">▲</span><span className="vu-joystick-direction south">▼</span><span className="vu-joystick-direction west">◀</span><span className="vu-joystick-direction east">▶</span><div className="vu-joystick-knob" ref={joystickKnob}/></div><span className="vu-joystick-caption">MOVE</span>{transportMode==='airplane'&&<div className="vu-aircraft-touch"><button onPointerDown={e=>e.stopPropagation()} onClick={()=>mobileAltitude(1)}>＋ Climb</button><button onPointerDown={e=>e.stopPropagation()} onClick={()=>mobileAltitude(-1)}>－ Descend</button></div>}</div>
  </div>
  <section className={menuOpen?'vu-menu-drawer open':'vu-menu-drawer'}>
   <button className="vu-menu-handle" aria-expanded={menuOpen} onClick={()=>setMenuOpen(v=>!v)}>
    <span className="vu-menu-grip"/>
    <span className="vu-menu-handle-copy"><strong>{menuOpen?'WORLD MENU · CLOSE WHEN YOU ARE DONE':'WORLD MENU'}</strong><small>{menuOpen?'Your places, rooms, people and destinations':'Tap or swipe up to access all controls'}</small></span>
    <span className="vu-menu-toggle">{menuOpen?<ChevronDown size={19}/>:<ChevronUp size={19}/>}</span>
   </button>
   <div className="vu-menu-content">
    <div className="vu-transport-panel"><strong>WORLD ENVIRONMENT</strong><div><button className={worldTime==='day'?'active':''} onClick={()=>setWorldTime('day')}>☀ Day</button><button className={worldTime==='sunset'?'active':''} onClick={()=>setWorldTime('sunset')}>🌇 Sunset</button><button className={worldTime==='night'?'active':''} onClick={()=>setWorldTime('night')}>☾ Night</button></div><div><button className={worldWeather==='clear'?'active':''} onClick={()=>setWorldWeather('clear')}>Clear</button><button className={worldWeather==='rain'?'active':''} onClick={()=>setWorldWeather('rain')}>Rain</button><button className={worldWeather==='mist'?'active':''} onClick={()=>setWorldWeather('mist')}>Mist</button></div><small>Change the lighting, sky, stars, rainfall and atmospheric fog across the island.</small></div>
    <div className="vu-transport-panel"><strong>TRANSPORT & TRAVEL</strong><div>{(['walk','car','motorcycle','airplane'] as const).map(mode=><button key={mode} className={transportMode===mode?'active':''} onClick={()=>{setTransportMode(mode);setWalkMode(true);if(mode==='airplane'){const e=engine.current;if(e){e.player.position.set(-18,0,20);e.player.userData.floorBaseY=0;e.camera.position.set(-11,6,28);e.controls.target.copy(e.player.position);e.controls.update()}}}}>{mode==='walk'?'Walk':mode==='car'?'Car':mode==='motorcycle'?'Motorcycle':'Airplane'}</button>)}</div><small>{transportMode==='walk'?'Walk: W/A/S/D or arrow keys.':transportMode==='airplane'?'Aircraft: W/S accelerate or reverse, A/D steer, Space climb, Shift descend.':'Driving: W/S accelerate or reverse, A/D steer. Arrow keys also work.'} Select Walk to leave the vehicle.</small></div>
   <div className="vu-world-interaction">{worldInteraction}</div>
   <div className="vu-avatar-panel">
    <div className="vu-avatar-title"><span>{insidePlace?.id==='residence'&&activeRoom==='Wardrobe'?'FOUNDER RESIDENCE · DRESSING ROOM':'YOUR AVATAR'}</span><strong>{insidePlace?.id==='residence'&&activeRoom==='Wardrobe'?'Wardrobe & Appearance Studio':'Founder avatar'}</strong></div>
    {insidePlace?.id==='residence'&&activeRoom==='Wardrobe'&&<div className="vu-wardrobe-preview"><div><b>FULL-BODY PREVIEW</b><small>Turn your avatar to inspect the outfit from different angles.</small></div><div className="vu-wardrobe-rotate"><button type="button" onClick={()=>{const e=engine.current;if(e){e.player.rotation.y-=Math.PI/8;setAvatarAction('standing')}}}>↶ Rotate left</button><button type="button" onClick={()=>{const e=engine.current;if(e){e.player.rotation.y+=Math.PI/8;setAvatarAction('standing')}}}>Rotate right ↷</button><button type="button" onClick={()=>{const e=engine.current;if(e){e.player.rotation.y=0;e.camera.position.set(e.player.position.x+3,e.player.position.y+2.2,e.player.position.z+4);e.controls.target.set(e.player.position.x,1.05,e.player.position.z);e.controls.update()}setAvatarAction('standing');setWalkMode(false)}}>Front view</button></div><small>Outfit presets are stored on this device. Use the outfit selector for complete looks, or change any individual piece to mix and match.</small></div>}
    <div className="vu-avatar-actions"><button type="button" onClick={()=>{const e=engine.current;if(e){e.controls.target.copy(e.player.position).y+=1.1;e.camera.position.set(e.player.position.x+3,e.player.position.y+2.3,e.player.position.z+4);e.controls.update()}}}>Focus me</button>
     <button className={avatarAction==='standing'?'active':''} onClick={()=>{setAvatarAction('standing');setWalkMode(false)}}>Stand</button>
     <button className={avatarAction==='sitting'?'active':''} onClick={()=>{setAvatarAction('sitting');setWalkMode(false)}}>Sit</button>
     <button className={avatarAction==='eating'?'active':''} onClick={()=>{setAvatarAction('eating');setWalkMode(false)}}>Eat</button>
     <button className={avatarAction==='sleeping'?'active':''} onClick={()=>{setAvatarAction('sleeping');setWalkMode(false)}}>Sleep</button>
     <button className={avatarAction==='swimming'?'active':''} onClick={()=>{setAvatarAction('swimming');setWorldInteraction('Swimming animation activated. Move your avatar into the pool area first.')}}>Swim</button>
    </div>
    <label className="vu-avatar-select">Clothing category <select value={avatarCategory} onChange={e=>{setAvatarCategory(e.target.value);setWardrobeMode('outfit');const defaults:Record<string,string>={casual:'casual',office:'office',laboratory:'lab',occasion:'occasion',traditional:'traditional',sports:'sports',sleepwear:'sleepwear',travel:'winter',medical:'scrubs',culinary:'chef',academic:'academic-gown',swimming:'swimwear'};setAvatarOutfit(defaults[e.target.value]||'casual')}}><option value="casual">Casual wear</option><option value="office">Office & business</option><option value="laboratory">Laboratory & PPE</option><option value="medical">Medical & clinical</option><option value="academic">Academic attire</option><option value="traditional">Traditional & cultural</option><option value="sports">Sportswear</option><option value="occasion">Occasion, wedding & party</option><option value="sleepwear">Sleepwear</option><option value="swimming">Swimming & beachwear</option><option value="travel">Travel & outdoor</option><option value="culinary">Kitchen & chef wear</option></select></label>
    <label className="vu-avatar-select">Choose outfit <select value={avatarOutfit} onChange={e=>{setAvatarOutfit(e.target.value);setWardrobeMode('outfit')}}>
    <option value="casual">Everyday hoodie</option><option value="polo">Casual polo</option><option value="denim">Denim outfit</option><option value="smart-casual">Smart casual</option>
    <option value="office">Business suit</option><option value="business-casual">Business casual</option><option value="tuxedo">Black-tie tuxedo</option><option value="wedding">Wedding formal</option>
    <option value="lab">Laboratory coat</option><option value="lab-ppe">Laboratory protective wear</option><option value="scrubs">Medical scrubs</option><option value="chef">Chef uniform</option>
    <option value="academic-gown">Academic gown</option><option value="traditional">Traditional attire</option><option value="agbada">Agbada-inspired attire</option><option value="kaftan">Kaftan</option>
    <option value="sports">Sports kit</option><option value="occasion">Evening occasion wear</option><option value="sleepwear">Sleepwear</option><option value="swimwear">Swimwear</option><option value="winter">Cold-weather outfit</option><option value="beach">Beach outfit</option><option value="uniform">Formal uniform</option></select></label>
    <label className="vu-avatar-select">Top / shirt <select value={avatarTop} onChange={e=>{setAvatarTop(e.target.value);setWardrobeMode('mix')}}><option value="t-shirt">T-shirt</option><option value="polo-shirt">Polo shirt</option><option value="dress-shirt">Dress shirt</option><option value="hoodie">Hoodie</option><option value="blazer">Blazer / jacket</option><option value="lab-coat">Laboratory coat</option><option value="scrubs-top">Medical scrubs top</option><option value="agbada-top">Agbada top</option><option value="kaftan-top">Kaftan top</option><option value="sports-jersey">Sports jersey</option><option value="sweater">Sweater</option></select></label>
    <label className="vu-avatar-select">Trousers / bottoms <select value={avatarBottom} onChange={e=>{setAvatarBottom(e.target.value);setWardrobeMode('mix')}}><option value="jeans">Jeans</option><option value="formal-trousers">Formal trousers</option><option value="chinos">Chinos</option><option value="joggers">Joggers</option><option value="shorts">Shorts</option><option value="scrub-trousers">Scrub trousers</option><option value="traditional-trousers">Traditional trousers</option></select></label>
    <label className="vu-avatar-select">Footwear <select value={avatarFootwear} onChange={e=>{setAvatarFootwear(e.target.value);setWardrobeMode('mix')}}><option value="sneakers">Sneakers</option><option value="formal-shoes">Formal shoes</option><option value="boots">Boots</option><option value="sandals">Sandals</option></select></label>
    <label className="vu-avatar-check"><input type="checkbox" checked={showGlasses} onChange={e=>setShowGlasses(e.target.checked)}/> Glasses</label>
    <label className="vu-avatar-select">Accessory <select value={avatarAccessory} onChange={e=>setAvatarAccessory(e.target.value)}><option value="none">None</option><option value="cap">Baseball cap</option><option value="necklace">Gold necklace</option><option value="earrings">Earrings</option></select></label>
    <button onClick={()=>{const name=window.prompt('Name this outfit');if(name){const next=[...outfitPresets,name+'|'+wardrobeMode+'|'+avatarOutfit+'|'+avatarAccessory+'|'+avatarTop+'|'+avatarBottom+'|'+avatarFootwear];setOutfitPresets(next);localStorage.setItem('adeverse-outfit-presets',JSON.stringify(next))}}}>Save current outfit</button>
    {outfitPresets.map((p,i)=><div className="vu-outfit-preset" key={i}><button onClick={()=>{const parts=p.split('|');if(parts.length>=7){const [,mode,outfit,accessory,top,bottom,footwear]=parts;setWardrobeMode(mode==='mix'?'mix':'outfit');setAvatarOutfit(outfit);setAvatarAccessory(accessory);setAvatarTop(top);setAvatarBottom(bottom);setAvatarFootwear(footwear)}else{const [,outfit,accessory,top,bottom,footwear]=parts;setWardrobeMode('outfit');setAvatarOutfit(outfit);setAvatarAccessory(accessory);if(top)setAvatarTop(top);if(bottom)setAvatarBottom(bottom);if(footwear)setAvatarFootwear(footwear)}}}>{p.split('|')[0]}</button><button aria-label={'Delete '+p.split('|')[0]} onClick={()=>{const next=outfitPresets.filter((_,index)=>index!==i);setOutfitPresets(next);localStorage.setItem('adeverse-outfit-presets',JSON.stringify(next))}}>×</button></div>)}
    <small>Save complete outfits or mix-and-match combinations. Presets stay on this device.</small>
    </div>
   {insidePlace?.id==='research'&&/(Laboratory|Microscopy|Experiment)/.test(activeRoom)&&<div className="vu-lab-panel"><div><span>VIRTUAL SCIENCE LAB</span><strong>Specimen & Experiment Bench</strong></div><label>Specimen<select value={labSample} onChange={e=>setLabSample(e.target.value)}><option value="pond-water">Pond water</option><option value="soil">Soil suspension</option><option value="yeast">Yeast culture (teaching sample)</option><option value="onion">Onion epidermis</option><option value="milk">Milk sample</option></select></label><label>Procedure<select value={labAction} onChange={e=>setLabAction(e.target.value)}><option value="microscopy">Microscopy observation</option><option value="staining">Simple staining simulation</option><option value="mixture">Prepare a mixture</option><option value="culture">Culture interpretation</option><option value="identification">Sample identification</option></select></label><label>Virtual reagent<select value={labReagent} onChange={e=>setLabReagent(e.target.value)}><option value="distilled-water">Distilled water</option><option value="saline">Saline solution</option><option value="iodine">Iodine stain (virtual)</option><option value="methylene-blue">Methylene blue stain (virtual)</option></select></label><button onClick={()=>{const samples:Record<string,string>={'pond-water':'Pond water','soil':'Soil suspension','yeast':'Yeast teaching culture','onion':'Onion epidermis','milk':'Milk sample'};const results:Record<string,string>={microscopy:'Microscopy simulation: review the virtual field for cells, debris and movement. This is a teaching illustration, not a real diagnostic result.',staining:'Staining simulation: the virtual slide shows differential contrast. Compare cell shape and arrangement; stain response alone is not a clinical identification.',mixture:'Mixture simulation: combine the selected teaching specimen with a virtual diluent and observe dispersion, turbidity and settling. No real chemical recipe is provided.',culture:'Culture interpretation: inspect the simulated growth pattern and record colony morphology. This is not a pathogen identification or clinical result.',identification:'Identification exercise: compare visible features with the learning reference and record a provisional educational classification.'};const reagentNames:Record<string,string>={'distilled-water':'Distilled water','saline':'Saline solution','iodine':'Iodine stain','methylene-blue':'Methylene blue'};const output=samples[labSample]+' · '+reagentNames[labReagent]+' · '+results[labAction];setLabResult(output);setLabHistory(h=>[output,...h].slice(0,6));window.dispatchEvent(new CustomEvent('adeverse:world-expense',{detail:{amount:12,category:'Science & laboratory',description:'Virtual laboratory consumables'}}))}}>Run virtual experiment</button><p>{labResult}</p>{labHistory.length>0&&<div className="vu-lab-history"><strong>RECENT EXPERIMENTS</strong>{labHistory.map((item,i)=><span key={i}>{i+1}. {item}</span>)}</div>}<small>Educational simulation only. Results are illustrative, not real laboratory measurements, medical diagnoses or validated protocols.</small></div>}
   {insidePlace&&<div className="vu-guest-invite"><strong>BRING SOMEONE INSIDE</strong><div><select value={guestToInvite} onChange={e=>setGuestToInvite(e.target.value)}>{characters.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select><button onClick={inviteGuestInside}>Invite resident</button></div><small>Moves the selected virtual resident into this room with you. Natural AI conversations will arrive in the later AI phase.</small></div>}
   {insidePlace&&<div className="vu-room-dock"><strong>{insidePlace.id==='residence'?'YOUR HOUSE · EXPLORE ROOMS':insidePlace.title.toUpperCase()+' · EXPLORE SPACES'}</strong><div>{roomsFor(insidePlace).map(room=><button key={room} className={activeRoom===room?'active':''} onClick={()=>changeRoom(room)}><small>{room.includes('Upper Floor')?'UPPER FLOOR':room.includes('Staircase')?'STAIRS':room.includes('Ground Floor')?'GROUND FLOOR':'ROOM'}</small>{room.replace('Upper Floor ','')}</button>)}</div></div>}
   <div className="vu-landmarks"><div className="vu-landmarks-heading"><div><span>YOUR WORLD · SOCIAL & CONNECTION DISTRICT INCLUDED</span><h2>Explore the landmarks</h2></div><small>SELECT A PLACE TO FOCUS THE CAMERA</small></div><div className="vu-landmark-grid">{places.map(p=><button key={p.id} onClick={()=>focus(p)} className={selected?.id===p.id?'selected':''}><span style={{background:'#'+p.colour.toString(16).padStart(6,'0')}}/><div><strong>{p.title}</strong><small>{p.subtitle}</small></div><ArrowLeft size={14}/></button>)}</div></div>

   <section className="vu-social-district">
    <div className="vu-social-heading"><div><span>MEET · CONNECT · EXPLORE</span><h2>Social & Connection District</h2><p>Four country-inspired meeting destinations. Choose one to make it your preferred virtual meetup place.</p></div><div className="vu-social-badge">4 COUNTRIES · ONE WORLD</div></div>
    <div className="vu-country-grid">
     <button className={meetingPlace==='nigeria'?'vu-country-card active':'vu-country-card'} onClick={()=>visitSocial(places[6])}><span className="vu-country-flag">🇳🇬</span><div><small>Nigeria</small><strong>Lagos Social Garden</strong><p>Courtyard café · garden seating · music corner</p></div><ArrowLeft size={15}/></button>
     <button className={meetingPlace==='uk'?'vu-country-card active':'vu-country-card'} onClick={()=>visitSocial(places[7])}><span className="vu-country-flag">🇬🇧</span><div><small>United Kingdom</small><strong>London Riverside Café</strong><p>Riverside promenade · café tables · bridge</p></div><ArrowLeft size={15}/></button>
     <button className={meetingPlace==='france'?'vu-country-card active':'vu-country-card'} onClick={()=>visitSocial(places[8])}><span className="vu-country-flag">🇫🇷</span><div><small>France</small><strong>Paris Arts Square</strong><p>Art sculpture · gallery square · flower planters</p></div><ArrowLeft size={15}/></button>
     <button className={meetingPlace==='uae'?'vu-country-card active':'vu-country-card'} onClick={()=>visitSocial(places[9])}><span className="vu-country-flag">🇦🇪</span><div><small>United Arab Emirates</small><strong>Dubai Marina Lounge</strong><p>Marina boardwalk · skyline · waterfront terrace</p></div><ArrowLeft size={15}/></button>
    </div>
    <div className="vu-social-next"><div><strong>Virtual girlfriend & friends</strong><p>Meeting spaces are being built now. Fictional AI companions, real-time conversations, voice and relationship progression will be added in the later AI phase.</p></div><span>AI PHASE · PLANNED</span></div>
   </section>

   <VirtualConnectionLounge people={characters} onOpen={c=>{openCharacterChat(c);logWorldActivity('Social','Opened conversation with '+c.name)}} />

   <VirtualSocietyPanel />

   <VirtualEconomyPanel />

   <section className="vu-life-systems">
    <div className="vu-life-heading"><div><span>FIVE NEW WORLD SYSTEMS</span><h2>Live your ADEVERSE day</h2><p>Choose an activity. Your private activity journal keeps a short local record on this device.</p></div><span className="vu-life-badge">INTERACTIVE FOUNDATION</span></div>
    <div className="vu-life-grid">
     <article className="vu-life-card"><span>01 · HOME & LIFESTYLE</span><h3>At home</h3><p>Use your residence for everyday activities.</p><div className="vu-life-actions"><button onClick={()=>{setAvatarAction('sitting');logWorldActivity('Home','Relaxing in the residence')}}>🛋 Relax</button><button onClick={()=>{setAvatarAction('eating');window.dispatchEvent(new CustomEvent('adeverse:world-expense',{detail:{amount:35,category:'Food & lifestyle',description:'A meal at home'}}));logWorldActivity('Home','Having a meal')}}>🍽 Eat</button><button onClick={()=>{setAvatarAction('sleeping');logWorldActivity('Home','Resting in the bedroom')}}>🛏 Rest</button><button onClick={()=>{setAvatarAction('standing');logWorldActivity('Home','Ready to continue the day')}}>↗ Stand up</button></div><small>{insidePlace?.id==='residence'?'You are inside your residence.':'Tip: enter Founder Residence for a more contextual home experience.'}</small></article>
     <article className="vu-life-card"><span>02 · NATURE & OUTDOORS</span><h3>Explore nature</h3><p>Switch the world atmosphere or explore the water.</p><div className="vu-life-actions"><button onClick={()=>{setWorldTime('sunset');logWorldActivity('Nature','Watching the sunset')}}>🌇 Sunset walk</button><button onClick={()=>{setWorldWeather('rain');logWorldActivity('Nature','Exploring during rainfall')}}>🌧 Rainy day</button><button onClick={()=>{setAvatarAction('swimming');logWorldActivity('Nature','Swimming activity started')}}>🏊 Swim</button><button onClick={()=>{setWorldWeather('clear');setWorldTime('day');logWorldActivity('Nature','Clear daytime exploration')}}>🌤 Clear day</button></div></article>
     <article className="vu-life-card"><span>03 · RECREATION</span><h3>Take a break</h3><p>Start a recreational session in the virtual world.</p><div className="vu-life-actions"><button onClick={()=>logWorldActivity('Recreation','Chess and strategy session opened')}>♟ Chess</button><button onClick={()=>logWorldActivity('Recreation','Cinema night selected')}>🎬 Cinema</button><button onClick={()=>logWorldActivity('Recreation','Music lounge session selected')}>🎵 Music</button><button onClick={()=>logWorldActivity('Recreation','Mystery investigation session selected')}>🔎 Mystery</button></div></article>
     <article className="vu-life-card"><span>04 · SOCIAL LIFE</span><h3>Meet people</h3><p>Choose a resident to greet or open a conversation preview.</p><div className="vu-life-actions">{characters.map(c=><button key={c.id} onClick={()=>{openCharacterChat(c);logWorldActivity('Social','Meeting '+c.name)}}>👋 {c.name}</button>)}</div><small>These residents are fictional characters. Their conversations remain scripted until the later AI phase.</small></article>
     <article className="vu-life-card"><span>05 · TRAVEL & DISCOVERY</span><h3>Choose a destination</h3><p>Focus the world camera on another district or facility.</p><div className="vu-life-actions">{places.slice(0,6).map(p=><button key={p.id} onClick={()=>{focus(p);logWorldActivity('Travel','Destination selected: '+p.title)}}>📍 {p.title.replace('Founder ','')}</button>)}</div><small>Use the transport controls above to select your current travel mode.</small></article>
    </div>
    <div className="vu-activity-journal"><div><strong>YOUR WORLD ACTIVITY JOURNAL</strong><small>Recent activity · saved locally on this device</small></div><button onClick={()=>{setWorldActivityLog([]);try{localStorage.removeItem('adeverse-world-activity-log')}catch{};setWorldInteraction('Your activity journal has been cleared.')}}>Clear journal</button><div className="vu-activity-entries">{worldActivityLog.length?worldActivityLog.slice(0,6).map((entry,i)=><p key={i}>{entry}</p>):<p>Your ADEVERSE activity history will appear here as you explore.</p>}</div></div>
   </section>
   <div className="vu-character-strip"><div><span>MEET THE FIRST RESIDENTS</span><h2>People of ADEVERSE</h2><p>Double-tap a person in the 3D scene to open a conversation preview.</p></div><div className="vu-character-list">{characters.map(c=><button key={c.id} onClick={()=>{openCharacterChat(c);setSelected(null);const e=engine.current;if(e){e.controls.target.set(...c.position);e.camera.position.set(c.position[0]+5,4,c.position[2]+7)}}}><strong>{c.name}</strong><small>{c.role}</small></button>)}</div></div>
   <footer className="vu-footer"><span><Sparkles size={13}/> THE WORLD WITHIN YOUR WORLD</span><span>OPEN WORLD · 4 REGION FOUNDATION</span><span>PRIVATE · OWNER CONTROLLED</span></footer>
   </div>
  </section>
 </section>
}
