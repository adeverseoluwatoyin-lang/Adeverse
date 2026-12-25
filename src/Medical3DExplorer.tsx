import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'

const parts = [
  { id: 'brain', name: 'Brain', system: 'Nervous system', note: 'Coordinates sensation, movement, cognition and many automatic body functions.', color: 0xd98d9b, pos: [0, 2.2, 0.1], size: [0.58, 0.48, 0.36] },
  { id: 'left-lung', name: 'Lungs', system: 'Respiratory system', note: 'Alveoli exchange oxygen and carbon dioxide with pulmonary capillary blood.', color: 0xe89caa, pos: [-0.4, 1.05, 0], size: [0.38, 0.7, 0.28] },
  { id: 'right-lung', name: 'Lungs', system: 'Respiratory system', note: 'Alveoli exchange oxygen and carbon dioxide with pulmonary capillary blood.', color: 0xe89caa, pos: [0.4, 1.05, 0], size: [0.38, 0.7, 0.28] },
  { id: 'heart', name: 'Heart', system: 'Cardiovascular system', note: 'The right heart pumps blood to the lungs; the left heart pumps blood around the body.', color: 0xc94e59, pos: [0, 0.75, 0.38], size: [0.27, 0.36, 0.23] },
  { id: 'liver', name: 'Liver', system: 'Digestive and metabolic system', note: 'Processes absorbed nutrients, produces bile and performs many metabolic functions.', color: 0x95634e, pos: [-0.38, 0.05, 0.05], size: [0.6, 0.28, 0.25] },
  { id: 'stomach', name: 'Stomach', system: 'Digestive system', note: 'Stores and mixes food with gastric secretions before gradual delivery to the small intestine.', color: 0xd58b68, pos: [0.38, -0.05, 0.12], size: [0.32, 0.4, 0.24] },
  { id: 'kidneys', name: 'Kidneys', system: 'Urinary system', note: 'Nephrons filter plasma and regulate fluid, electrolyte and acid-base balance.', color: 0x9c5262, pos: [-0.35, -0.65, -0.02], size: [0.22, 0.34, 0.2] },
  { id: 'intestine', name: 'Small intestine', system: 'Digestive system', note: 'Completes much chemical digestion and absorbs most dietary nutrients.', color: 0xd6a65c, pos: [0.1, -1.0, 0.25], size: [0.44, 0.32, 0.2] },
  { id: 'spinal-cord', name: 'Spinal cord', system: 'Nervous system', note: 'Carries signals between the brain and much of the body and coordinates important spinal reflexes.', color: 0xe6c2a4, pos: [0, 1.1, -0.28], size: [0.09, 1.25, 0.08] },
  { id: 'spleen', name: 'Spleen', system: 'Lymphatic and immune system', note: 'Filters blood, removes aged red blood cells and supports immune responses to blood-borne antigens.', color: 0x8d5368, pos: [-0.55, 0.25, 0.1], size: [0.18, 0.3, 0.15] },
  { id: 'pancreas', name: 'Pancreas', system: 'Digestive and endocrine system', note: 'Produces digestive enzymes and hormones including insulin and glucagon, which contribute to glucose regulation.', color: 0xd9a477, pos: [0.08, -0.28, 0.28], size: [0.48, 0.12, 0.13] },
  { id: 'bladder', name: 'Urinary bladder', system: 'Urinary system', note: 'A muscular hollow organ that stores urine before it is expelled through the urethra.', color: 0xd8a8ad, pos: [0.05, -1.55, 0.15], size: [0.25, 0.22, 0.2] },
  { id: 'thyroid', name: 'Thyroid gland', system: 'Endocrine system', note: 'Produces thyroid hormones that influence metabolic activity, growth and development.', color: 0xc77b88, pos: [0, 1.65, 0.24], size: [0.22, 0.1, 0.12] },
  { id: 'bone', name: 'Spinal vertebrae', system: 'Musculoskeletal system', note: 'Vertebrae form the bony column that supports the trunk and protects the spinal cord.', color: 0xe8dfc9, pos: [0, 0.25, -0.36], size: [0.14, 1.15, 0.08] },
] as const

export default function Medical3DExplorer() {
  const mount = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState('heart')
  const [autoRotate, setAutoRotate] = useState(true)
  const detail = parts.find(p => p.id === selected) || parts[3]
  useEffect(() => {
    const host = mount.current
    if (!host) return
    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xf0f7f6)
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100)
    camera.position.set(0, 0.1, 8)
    const renderer = new THREE.WebGLRenderer({ antialias: true })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    host.appendChild(renderer.domElement)
    const root = new THREE.Group()
    scene.add(root)
    scene.add(new THREE.AmbientLight(0xffffff, 2))
    const light = new THREE.DirectionalLight(0xffffff, 2)
    light.position.set(4, 5, 7)
    scene.add(light)
    const torso = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshStandardMaterial({ color: 0x78aaa2, transparent: true, opacity: 0.13, depthWrite: false }))
    torso.scale.set(0.95, 1.85, 0.42)
    root.add(torso)
    const meshes: THREE.Mesh[] = []
    parts.forEach(part => {
      const geometry = part.id === 'intestine' ? new THREE.TorusKnotGeometry(0.27, 0.07, 90, 10, 2, 3) : new THREE.SphereGeometry(1, 24, 18)
      const material = new THREE.MeshStandardMaterial({ color: part.color, roughness: 0.55, emissive: part.id === selected ? 0x315e55 : 0x000000, emissiveIntensity: part.id === selected ? 0.45 : 0 })
      const mesh = new THREE.Mesh(geometry, material)
      mesh.position.set(part.pos[0], part.pos[1], part.pos[2])
      mesh.scale.set(part.size[0], part.size[1], part.size[2])
      mesh.userData.organId = part.id
      root.add(mesh)
      meshes.push(mesh)
    })
    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    let dragging = false
    let moved = false
    let lastX = 0
    let lastY = 0
    let frame = 0
    const down = (event: PointerEvent) => { dragging = true; moved = false; lastX = event.clientX; lastY = event.clientY; renderer.domElement.setPointerCapture(event.pointerId) }
    const move = (event: PointerEvent) => {
      if (!dragging) return
      const dx = event.clientX - lastX
      const dy = event.clientY - lastY
      if (Math.abs(dx) + Math.abs(dy) > 4) moved = true
      if (moved) { root.rotation.y += dx * 0.008; root.rotation.x = Math.max(-0.4, Math.min(0.4, root.rotation.x + dy * 0.004)); lastX = event.clientX; lastY = event.clientY }
    }
    const up = (event: PointerEvent) => {
      if (!dragging) return
      dragging = false
      if (moved) return
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.set(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(pointer, camera)
      const hit = raycaster.intersectObjects(meshes)[0]
      if (hit?.object.userData.organId) setSelected(String(hit.object.userData.organId))
    }
    renderer.domElement.addEventListener('pointerdown', down)
    renderer.domElement.addEventListener('pointermove', move)
    renderer.domElement.addEventListener('pointerup', up)
    const resize = () => { const w = Math.max(host.clientWidth, 260); const h = Math.max(host.clientHeight, 360); camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false) }
    const observer = new ResizeObserver(resize)
    observer.observe(host)
    resize()
    const animate = () => { frame = requestAnimationFrame(animate); if (autoRotate && !dragging) root.rotation.y += 0.0025; renderer.render(scene, camera) }
    animate()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      renderer.domElement.removeEventListener('pointerdown', down)
      renderer.domElement.removeEventListener('pointermove', move)
      renderer.domElement.removeEventListener('pointerup', up)
      root.traverse(object => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); const material = object.material; if (Array.isArray(material)) material.forEach(m => m.dispose()); else material.dispose() } })
      renderer.dispose()
      if (host.contains(renderer.domElement)) host.removeChild(renderer.domElement)
    }
  }, [autoRotate, selected])
  const uniqueParts = parts
  return <section className="mh-3d-explorer">
    <div className="mh-3d-heading"><div><span>INTERACTIVE ANATOMY · 3D SCHEMATIC</span><h3>Explore the organ systems</h3><p>Drag to rotate the model. Select an organ to study its function. The highlighted structure is your current selection.</p></div><button onClick={() => setAutoRotate(v => !v)}>{autoRotate ? 'Pause rotation' : 'Resume rotation'}</button></div>
    <div className="mh-3d-layout"><div ref={mount} className="mh-3d-canvas" aria-label="Interactive three-dimensional educational organ schematic" />
      <aside className="mh-3d-details"><span>{detail.system}</span><h4>{detail.name}</h4><p>{detail.note}</p><b>SELECT AN ORGAN</b><div className="mh-organ-list">{uniqueParts.map(part => <button key={part.id} className={selected === part.id ? 'active' : ''} onClick={() => setSelected(part.id)}>{part.name}</button>)}</div><small>Educational schematic: organ size, position and shape are simplified and are not to anatomical scale.</small></aside>
    </div>
  </section>
}
