import { useEffect, useRef } from 'react'
import * as THREE from 'three'
export default function MedicalPathway3D({mode='disease',variant=0}:{mode?:'disease'|'transmission';variant?:number}){
 const host=useRef<HTMLDivElement>(null)
 useEffect(()=>{
  const el=host.current;if(!el)return
  const scene=new THREE.Scene();scene.background=new THREE.Color(0x071d2c)
  const camera=new THREE.PerspectiveCamera(40,1,.1,100);camera.position.set(0,.1,8)
  const renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));el.appendChild(renderer.domElement)
  scene.add(new THREE.HemisphereLight(0xcaf6ff,0x183247,2))
  const light=new THREE.PointLight(0x53d9c6,28);light.position.set(3,4,5);scene.add(light)
  const bodyMat=new THREE.MeshStandardMaterial({color:0x80aeb7,transparent:true,opacity:.23,roughness:.5})
  const torso=new THREE.Mesh(new THREE.CapsuleGeometry(.78,2.0,8,20),bodyMat);torso.scale.set(.9,1,.58);scene.add(torso)
  const head=new THREE.Mesh(new THREE.SphereGeometry(.48,24,18),bodyMat);head.position.y=1.85;scene.add(head)
  const organMat=new THREE.MeshStandardMaterial({color:0xe47d80,emissive:0x3c1015})
  const organPositions=[[-.32,.72,.34],[.28,.72,.34],[0,.25,.4],[0,-.48,.3]]
  organPositions.forEach((p,i)=>{const organ=new THREE.Mesh(new THREE.SphereGeometry(i===2?.25:.2,18,14),organMat);organ.position.set(p[0],p[1],p[2]);organ.scale.set(i===2?1.4:1,1.2,.7);scene.add(organ)})
  let points:THREE.Vector3[]
  if(mode==='disease'){
   const paths=[
    [[0,2.1,.1],[0,1.4,.3],[.15,.8,.4],[0,.25,.45]],
    [[-.7,1.3,.2],[-.4,.8,.35],[0,.3,.4],[.3,-.3,.35]],
    [[-.2,1.8,.2],[-.1,1.1,.4],[.25,.4,.4],[.1,-.4,.3]],
    [[0,1.3,.3],[.2,.8,.4],[-.2,.3,.4],[0,-.5,.3]],
    [[0,1.2,.3],[0,.6,.4],[0,0,.45],[0,-.5,.3]]
   ];points=paths[variant%paths.length].map(p=>new THREE.Vector3(p[0],p[1],p[2]))
  }else{
   const routes=[
    [[-2,0,.1],[-1,.1,.2],[0,.2,.3],[1,.1,.2],[2,0,.1]],
    [[-2,.7,.1],[-1,.45,.2],[0,.1,.3],[1,-.3,.2],[2,-.55,.1]],
    [[-2,.2,.1],[-1,.45,.2],[0,.6,.3],[1,.45,.2],[2,.2,.1]],
    [[-2,-.5,.1],[-1,-.25,.2],[0,.05,.3],[1,.35,.2],[2,.55,.1]],
    [[-2,-.8,.1],[-1,-.5,.2],[0,-.2,.3],[1,.1,.2],[2,.4,.1]],
    [[-2,.9,.1],[-1,.55,.2],[0,.2,.3],[1,-.2,.2],[2,-.7,.1]]
   ];points=routes[variant%routes.length].map(p=>new THREE.Vector3(p[0],p[1],p[2]))
  }
  const curve=new THREE.CatmullRomCurve3(points)
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve,70,.025,8,false),new THREE.MeshBasicMaterial({color:mode==='disease'?0xffa16b:0x4ce0c0})))
  points.forEach((p,i)=>{const n=new THREE.Mesh(new THREE.SphereGeometry(.1,16,12),new THREE.MeshStandardMaterial({color:i===0?0xffb36b:0x53d9c6,emissive:0x124b48}));n.position.copy(p);scene.add(n)})
  const particle=new THREE.Mesh(new THREE.SphereGeometry(.075,12,10),new THREE.MeshBasicMaterial({color:0xffdc70}));scene.add(particle)
  let progress=0,frame=0
  const resize=()=>{const w=Math.max(280,el.clientWidth),h=Math.max(190,el.clientHeight);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false)}
  const observer=new ResizeObserver(resize);observer.observe(el);resize()
  const animate=()=>{frame=requestAnimationFrame(animate);progress=(progress+.0028)%1;particle.position.copy(curve.getPoint(progress));torso.rotation.y=Math.sin(progress*6)*.035;renderer.render(scene,camera)}
  animate()
  return()=>{cancelAnimationFrame(frame);observer.disconnect();scene.traverse(o=>{if(o instanceof THREE.Mesh){o.geometry.dispose();const m=o.material;if(Array.isArray(m))m.forEach(x=>x.dispose());else m.dispose()}});renderer.dispose();if(el.contains(renderer.domElement))el.removeChild(renderer.domElement)}
 },[mode,variant])
 return <div className="m3d-pathway-3d" ref={host} aria-label="Animated three dimensional educational pathway model"/>
}