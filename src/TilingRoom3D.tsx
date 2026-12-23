import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { RotateCcw } from 'lucide-react'

type Props = {
  length: number
  width: number
  height: number
  tileSize: string
  colour: string
  groutColour: string
  material: string
  finish: string
  pattern: string
  surface: 'Floor' | 'Wall'
  preparedCells: number[]
  adhesiveCells: number[]
  installedTiles: number[]
  groutedCells: number[]
  cutTiles: number[]
  cutWidths: Record<number, number>
  cutWidthCm: number
  tileRotations: Record<number, number>
  onCellSelect: (index: number) => void
}

function makeTileTexture(kind: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 256
  canvas.height = 256
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#b9b3a8'
  ctx.fillRect(0, 0, 256, 256)
  let seed = 23
  const random = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280 }
  for (let i = 0; i < 3200; i++) {
    const alpha = random() * (kind === 'Natural marble' || kind === 'Travertine' ? .13 : .055)
    ctx.fillStyle = random() > .5 ? 'rgba(255,255,255,' + alpha + ')' : 'rgba(30,27,22,' + alpha + ')'
    const x = random() * 256, y = random() * 256, s = 1 + random() * 3
    ctx.fillRect(x, y, s, s)
  }
  if (kind === 'Natural marble' || kind === 'Travertine' || kind === 'Granite') {
    for (let i = 0; i < (kind === 'Granite' ? 45 : 9); i++) {
      ctx.beginPath()
      const x = random() * 256, y = random() * 256
      ctx.moveTo(x, y)
      ctx.bezierCurveTo(x + random() * 90 - 45, y + 60, x + random() * 130 - 65, y + 150, x + random() * 80 - 40, 256)
      ctx.strokeStyle = 'rgba(65,58,48,' + (kind === 'Granite' ? .08 : .12 + random() * .12) + ')'
      ctx.lineWidth = kind === 'Granite' ? 1 : 1 + random() * 2
      ctx.stroke()
    }
  }
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 8
  return texture
}

export default function TilingRoom3D(props: Props) {
  const host = useRef<HTMLDivElement>(null)
  const [selected, setSelected] = useState('No tile selected')
  const [tileCount, setTileCount] = useState(0)
  const [view, setView] = useState<'room' | 'floor' | 'walls'>('room')
  const [resetKey, setResetKey] = useState(0)
  const propsRef = useRef(props)
  const tileMeshesRef = useRef<THREE.Mesh[]>([])
  propsRef.current = props

  useEffect(() => {
    const element = host.current
    if (!element) return
    let disposed = false
    const scene = new THREE.Scene()
    scene.background = new THREE.Color('#c7c5bd')
    scene.fog = new THREE.Fog('#c7c5bd', 13, 28)

    const camera = new THREE.PerspectiveCamera(42, 1, .1, 100)
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFSoftShadowMap
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    element.appendChild(renderer.domElement)

    const controls = new OrbitControls(camera, renderer.domElement)
    controls.enableDamping = true
    controls.dampingFactor = .06
    controls.maxPolarAngle = Math.PI * .49
    controls.minDistance = 2.4
    controls.maxDistance = 18
    controls.target.set(0, .9, 0)

    scene.add(new THREE.HemisphereLight(0xf1eee5, 0x68665e, 2.0))
    const key = new THREE.DirectionalLight(0xfff0d8, 3.1)
    key.position.set(-4, 8, 5)
    key.castShadow = true
    key.shadow.mapSize.set(1536, 1536)
    key.shadow.camera.left = -8; key.shadow.camera.right = 8
    key.shadow.camera.top = 8; key.shadow.camera.bottom = -8
    scene.add(key)
    const fill = new THREE.DirectionalLight(0xdce8ff, 1.1)
    fill.position.set(5, 4, -4)
    scene.add(fill)

    const roomW = Math.max(2, Math.min(12, props.width || 3.6))
    const roomD = Math.max(2, Math.min(12, props.length || 4.2))
    const roomH = Math.max(2.2, Math.min(5, props.height || 2.8))
    const [a, b] = props.tileSize.match(/\d+/g)?.map(Number) ?? [60, 60]
    const tileW = Math.max(.1, a / 100)
    const tileH = Math.max(.1, b / 100)
    const gap = .003
    const tileDepth = .012
    const grout = new THREE.MeshStandardMaterial({ color: props.groutColour, roughness: .92 })
    const substrate = new THREE.MeshStandardMaterial({ color: '#aaa69c', roughness: .95 })
    const roomGroup = new THREE.Group()
    scene.add(roomGroup)

    const floorBase = new THREE.Mesh(new THREE.BoxGeometry(roomW, .09, roomD), substrate)
    floorBase.position.set(0, -.055, 0); floorBase.receiveShadow = true
    roomGroup.add(floorBase)
    const backBase = new THREE.Mesh(new THREE.BoxGeometry(roomW, roomH, .09), substrate)
    backBase.position.set(0, roomH / 2, -roomD / 2); backBase.receiveShadow = true
    roomGroup.add(backBase)
    const leftBase = new THREE.Mesh(new THREE.BoxGeometry(.09, roomH, roomD), substrate)
    leftBase.position.set(-roomW / 2, roomH / 2, 0); leftBase.receiveShadow = true
    roomGroup.add(leftBase)
    const rightBase = new THREE.Mesh(new THREE.BoxGeometry(.09, roomH, roomD), substrate)
    rightBase.position.set(roomW / 2, roomH / 2, 0); rightBase.receiveShadow = true
    roomGroup.add(rightBase)

    // Grout beds sit flush with the tile edges so the joint colour remains visible.
    const floorGroutBed = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomD), grout)
    floorGroutBed.rotation.x = -Math.PI / 2
    floorGroutBed.position.y = .006
    roomGroup.add(floorGroutBed)
    const backGroutBed = new THREE.Mesh(new THREE.PlaneGeometry(roomW, roomH), grout)
    backGroutBed.position.set(0, roomH / 2, -roomD / 2 + .049)
    roomGroup.add(backGroutBed)
    const leftGroutBed = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), grout)
    leftGroutBed.rotation.y = Math.PI / 2
    leftGroutBed.position.set(-roomW / 2 + .049, roomH / 2, 0)
    roomGroup.add(leftGroutBed)
    const rightGroutBed = new THREE.Mesh(new THREE.PlaneGeometry(roomD, roomH), grout)
    rightGroutBed.rotation.y = -Math.PI / 2
    rightGroutBed.position.set(roomW / 2 - .049, roomH / 2, 0)
    roomGroup.add(rightGroutBed)

    const texture = makeTileTexture(props.material)
    const roughness = props.finish === 'Polished' || props.finish === 'Gloss' ? .18 : props.finish === 'Satin' ? .38 : props.finish === 'Textured' ? .88 : .62
    const tileMeshes: THREE.Mesh[] = []
    const addTile = (x: number, y: number, z: number, w: number, h: number, rotation = 0, plane: 'floor' | 'wall' = 'floor') => {
      const current = propsRef.current
      const geometry = plane === 'floor' ? new THREE.BoxGeometry(w, tileDepth, h) : new THREE.BoxGeometry(w, h, tileDepth)
      const sideWall = plane === 'wall' && Math.abs(rotation) > .1
      const col = Math.max(0, Math.min(9, Math.floor((sideWall ? (z + roomD / 2) / roomD : (x + roomW / 2) / roomW) * 10)))
      const row = plane === 'floor' ? Math.max(0, Math.min(9, Math.floor(((z + roomD / 2) / roomD) * 10))) : Math.max(0, Math.min(9, Math.floor((y / roomH) * 10)))
      const cellIndex = row * 10 + col
      const installed = current.installedTiles.includes(cellIndex)
      const prepared = current.preparedCells.includes(cellIndex)
      const adhesive = current.adhesiveCells.includes(cellIndex)
      const grouted = current.groutedCells.includes(cellIndex)
      const cut = current.cutTiles.includes(cellIndex)
      const stateColour = installed ? current.colour : adhesive ? '#bd965b' : prepared ? '#9b8b70' : '#77766f'
      const stateMaterial = new THREE.MeshStandardMaterial({
        color: stateColour, map: installed ? texture : null,
        roughness: installed ? roughness : .92,
        metalness: 0,
        bumpMap: installed ? texture : null,
        bumpScale: installed ? (current.finish === 'Textured' ? .035 : .012) : 0,
        emissive: grouted ? new THREE.Color(current.groutColour) : new THREE.Color('#000000'),
        emissiveIntensity: grouted ? .055 : 0
      })
      const mesh = new THREE.Mesh(geometry, stateMaterial)
      mesh.castShadow = true; mesh.receiveShadow = true
      mesh.userData.cellIndex = cellIndex
      mesh.userData.tileTexture = texture
      mesh.userData.tileRoughness = roughness
      mesh.userData.plane = plane
      mesh.userData.sideWall = sideWall
      mesh.userData.installed = installed
      mesh.userData.grouted = grouted
      mesh.userData.cut = cut
      if (plane === 'floor' && current.tileRotations[cellIndex]) mesh.rotation.y = (current.tileRotations[cellIndex] * Math.PI) / 180
      if (cut) mesh.scale.set(Math.max(.08, Math.min(1, Number(current.cutWidths[cellIndex] ?? current.cutWidthCm) / (tileW * 100))), 1, 1)
      if (plane === 'floor') {
        mesh.position.set(x, .012, z)
        mesh.rotation.y = rotation
      } else {
        mesh.position.set(x, y, z)
        mesh.rotation.y = rotation
      }
      mesh.userData.baseRotation = rotation
      mesh.userData.tileNumber = tileMeshes.length + 1
      roomGroup.add(mesh); tileMeshes.push(mesh)
    }

    const buildFloor = () => {
      const cols = Math.ceil(roomW / tileW) + 1
      const rows = Math.ceil(roomD / tileH) + 1
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
        const offset = props.pattern === 'Brick bond' || props.pattern === 'Running bond' ? (row % 2) * tileW / 2 : 0
        const x = -roomW / 2 + col * tileW + tileW / 2 - offset
        const z = -roomD / 2 + row * tileH + tileH / 2
        if (x - tileW / 2 < -roomW / 2 - .001 || x + tileW / 2 > roomW / 2 + .001 || z - tileH / 2 < -roomD / 2 - .001 || z + tileH / 2 > roomD / 2 + .001) continue
        addTile(x, 0, z, Math.max(.04, tileW - gap), Math.max(.04, tileH - gap), props.pattern === 'Diagonal' ? Math.PI / 4 : 0)
      }
    }
    const buildWall = (wall: 'back' | 'left' | 'right') => {
      const horizontal = wall === 'back' ? roomW : roomD
      const cols = Math.ceil(horizontal / tileW) + 1
      const rows = Math.ceil(roomH / tileH) + 1
      for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
        const offset = props.pattern === 'Brick bond' || props.pattern === 'Running bond' ? (row % 2) * tileW / 2 : 0
        const u = -horizontal / 2 + col * tileW + tileW / 2 - offset
        const y = row * tileH + tileH / 2
        if (u - tileW / 2 < -horizontal / 2 - .001 || u + tileW / 2 > horizontal / 2 + .001 || y - tileH / 2 < -.001 || y + tileH / 2 > roomH + .001) continue
        if (wall === 'back') addTile(u, y, -roomD / 2 + .055, tileW - gap, tileH - gap, 0, 'wall')
        else addTile(wall === 'left' ? -roomW / 2 + .055 : roomW / 2 - .055, y, u, tileW - gap, tileH - gap, Math.PI / 2, 'wall')
      }
    }
    if (view !== 'walls') buildFloor()
    if (view !== 'floor') { buildWall('back'); buildWall('left'); buildWall('right') }

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ color: '#77766f', roughness: 1 }))
    ground.rotation.x = -Math.PI / 2; ground.position.y = -.12; ground.receiveShadow = true
    scene.add(ground)

    const trim = new THREE.MeshStandardMaterial({ color: '#e2dfd6', roughness: .7 })
    const addTrim = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), trim)
      mesh.position.set(x, y, z); mesh.castShadow = true; roomGroup.add(mesh)
    }
    addTrim(0, roomH + .04, -roomD / 2, roomW, .08, .12)
    addTrim(-roomW / 2, roomH + .04, 0, .12, .08, roomD)
    addTrim(roomW / 2, roomH + .04, 0, .12, .08, roomD)

    const raycaster = new THREE.Raycaster()
    const pointer = new THREE.Vector2()
    const onPointer = (event: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect()
      pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
      pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
      raycaster.setFromCamera(pointer, camera)
      const activePlane = propsRef.current.surface === 'Floor' ? 'floor' : 'wall'
      const hit = raycaster.intersectObjects(tileMeshes.filter(mesh => mesh.userData.plane === activePlane), false)[0]
      if (hit) { const current = propsRef.current; setSelected('Section ' + (Number(hit.object.userData.cellIndex) + 1) + ' · ' + (hit.object.userData.installed ? 'Tile installed' : 'Training surface')); current.onCellSelect(Number(hit.object.userData.cellIndex)) } else setSelected('No tile selected')
    }
    renderer.domElement.addEventListener('pointerdown', onPointer)

    const resize = () => {
      if (!element || disposed) return
      const width = Math.max(1, element.clientWidth)
      const height = Math.max(280, element.clientHeight)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }
    const observer = new ResizeObserver(resize)
    observer.observe(element); resize()
    camera.position.set(roomW * 1.35, roomH * 1.2, roomD * 1.55)
    controls.target.set(0, roomH * .38, 0)
    controls.update()

    let frame = 0
    const animate = () => {
      if (disposed) return
      frame = requestAnimationFrame(animate)
      controls.update()
      renderer.render(scene, camera)
    }
    animate()
    tileMeshesRef.current = tileMeshes
    setTileCount(tileMeshes.length)

    return () => {
      tileMeshesRef.current = []
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      renderer.domElement.removeEventListener('pointerdown', onPointer)
      controls.dispose()
      tileMeshes.forEach(mesh => { mesh.geometry.dispose(); const material = mesh.material; if (Array.isArray(material)) material.forEach(m => m.dispose()); else material.dispose() })
      texture.dispose()
      grout.dispose(); substrate.dispose(); trim.dispose()
      scene.traverse(object => {
        if (object instanceof THREE.Mesh && object.geometry) object.geometry.dispose()
      })
      renderer.dispose()
      if (renderer.domElement.parentElement === element) element.removeChild(renderer.domElement)
    }
  }, [props.length, props.width, props.height, props.tileSize, props.colour, props.groutColour, props.material, props.finish, props.pattern, props.surface, view, resetKey])

  useEffect(() => {
    const tileWidthCm = Number(props.tileSize.match(/\\d+/)?.[0] ?? 60)
    for (const mesh of tileMeshesRef.current) {
      const cell = Number(mesh.userData.cellIndex)
      const installed = props.installedTiles.includes(cell)
      const prepared = props.preparedCells.includes(cell)
      const adhesive = props.adhesiveCells.includes(cell)
      const grouted = props.groutedCells.includes(cell)
      const cut = props.cutTiles.includes(cell)
      const material = mesh.material as THREE.MeshStandardMaterial
      material.color.set(installed ? props.colour : adhesive ? '#bd965b' : prepared ? '#9b8b70' : '#77766f')
      material.map = installed ? mesh.userData.tileTexture as THREE.Texture : null
      material.bumpMap = installed ? mesh.userData.tileTexture as THREE.Texture : null
      material.roughness = installed ? Number(mesh.userData.tileRoughness) : .92
      material.bumpScale = installed ? (props.finish === 'Textured' ? .035 : .012) : 0
      material.emissive.set(grouted ? props.groutColour : '#000000')
      material.emissiveIntensity = grouted ? .055 : 0
      material.needsUpdate = true
      mesh.userData.installed = installed
      mesh.userData.grouted = grouted
      mesh.userData.cut = cut
      mesh.scale.x = cut ? Math.max(.08, Math.min(1, Number(props.cutWidths[cell] ?? props.cutWidthCm) / tileWidthCm)) : 1
      const extraRotation = ((props.tileRotations[cell] ?? 0) * Math.PI) / 180
      if (mesh.userData.plane === 'floor') mesh.rotation.y = Number(mesh.userData.baseRotation ?? 0) + extraRotation
      else if (mesh.userData.sideWall) mesh.rotation.x = extraRotation
      else mesh.rotation.z = extraRotation
    }
  }, [props.preparedCells, props.adhesiveCells, props.installedTiles, props.groutedCells, props.cutTiles, props.cutWidths, props.cutWidthCm, props.tileRotations, props.colour, props.groutColour, props.finish, props.tileSize])

  return <section className="tiling-3d-panel">
    <div className="tiling-3d-heading"><div><span>REAL 3D SITE VIEW · MEASURED GEOMETRY</span><strong>Room installation environment</strong></div><div className="tiling-3d-actions"><button type="button" onClick={() => setView('room')} className={view === 'room' ? 'active' : ''}>Full room</button><button type="button" onClick={() => setView('floor')} className={view === 'floor' ? 'active' : ''}>Floor</button><button type="button" onClick={() => setView('walls')} className={view === 'walls' ? 'active' : ''}>Walls</button></div></div>
    <div className="tiling-3d-canvas" ref={host} aria-label="Interactive three dimensional tiled room. Drag to orbit and use the wheel to zoom." />
    <div className="tiling-3d-info"><span>{tileCount.toLocaleString()} tile meshes generated</span><span>{props.width.toFixed(2)} m × {props.length.toFixed(2)} m × {props.height.toFixed(2)} m</span><span>{selected}</span></div>
    <div className="tiling-3d-foot"><span>Drag to orbit · Scroll to zoom · Tap the active surface to perform the selected stage action</span><button type="button" onClick={() => { setView('room'); setResetKey(value => value + 1) }}><RotateCcw size={13}/> Reset view</button></div>
  </section>
}
