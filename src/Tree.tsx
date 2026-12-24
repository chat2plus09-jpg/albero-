import { ReactNode, useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame, useThree, ThreeEvent } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore, vibra } from './store'
import { grip } from './Player'
import { clack } from './sound'

const SECTIONS = [{ y: 0.45, h: 1.15 }, { y: 1.45, h: 1.1 }, { y: 2.4, h: 1 }, { y: 3.25, h: 1.05 }]
// Posto di ogni pezzo sul pavimento: base, 3 pali, 4 sezioni
const SLOTS = [[-0.95, 1.5], [-0.6, 2.7], [0, 2.9], [0.6, 2.7], [1.6, 1.8], [-2, 0], [2, 0], [-1.4, -1.5]]
const radius = (y: number) => Math.max(0.12, 1.55 * (1 - (y - 0.45) / 4))
const needle = new THREE.ConeGeometry(0.008, 0.17, 3)
const COUNT = 7000

// amount: apertura da 0 (chiuso) a 1 (aperto)
function Section({ index, amount }: { index: number; amount: { current: number } }) {
  const { y, h } = SECTIONS[index]
  const group = useRef<THREE.Group>(null!)
  const mesh = useRef<THREE.InstancedMesh>(null!)
  const opened = useStore(s => s.opened[index])
  useLayoutEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color(), up = new THREE.Vector3(0, 1, 0)
    const perBranch = 100
    for (let i = 0; i < COUNT; i++) {
      const b = Math.floor(i / perBranch), t = (i % perBranch) / perBranch
      const by = (b / (COUNT / perBranch)) * h, side0 = (i % 3) - 1, a = b * 2.4 + side0 * t * (1 - t) * 0.9, r = radius(y + by) * t * (0.9 + (b % 5) * 0.04)
      o.position.set(Math.cos(a) * r, by - t * 0.28 + t * t * 0.22 + (Math.random() - 0.5) * 0.07, Math.sin(a) * r)
      const side = i % 2 ? 1 : -1
      const dir = new THREE.Vector3(Math.cos(a + side), Math.random() - 0.4, Math.sin(a + side))
      o.quaternion.setFromUnitVectors(up, dir.normalize())
      o.updateMatrix()
      mesh.current.setMatrixAt(i, o.matrix)
      mesh.current.setColorAt(i, c.setHSL(0.37, 0.5, 0.07 + t * t * 0.2 + Math.random() * 0.07))
    }
    mesh.current.instanceMatrix.needsUpdate = true
    mesh.current.instanceColor!.needsUpdate = true
    mesh.current.computeBoundingSphere()
  }, [y, h])
  useFrame((_, dt) => {
    const s = THREE.MathUtils.damp(group.current.scale.x, 0.35 + 0.65 * (opened ? 1 : amount.current), 9, dt)
    group.current.scale.set(s, 1, s)
  })
  return (
    <group ref={group} scale={[0.35, 1, 0.35]}>
      <instancedMesh ref={mesh} castShadow args={[needle, undefined, COUNT]} raycast={() => null}>
        <meshStandardMaterial roughness={0.65} />
      </instancedMesh>
      <mesh position-y={h / 2}>
        <cylinderGeometry args={[0.04, 0.06, h, 8]} />
        <meshStandardMaterial color="#4a3426" />
      </mesh>
    </group>
  )
}

// Pezzo trascinabile: si aggancia se rilasciato vicino al centro, nell'ordine giusto
function Piece({ index, y, hit, children }: { index: number; y: number; hit: [number, number]; children: ReactNode }) {
  const group = useRef<THREE.Group>(null!)
  const held = useRef<number | null>(null)
  const mounted = useStore(s => s.parts > index)
  const controls = useThree(s => s.controls) as unknown as { enabled: boolean } | null
  const home = useRef(new THREE.Vector3(SLOTS[index][0], 0, SLOTS[index][1]))
  const target = useRef(home.current.clone())
  useEffect(() => {
    if (mounted) target.current.set(0, y, 0)
    else target.current.copy(home.current)
  }, [mounted, y])
  useFrame((_, dt) => {
    if (held.current === null) group.current.position.lerp(target.current, 1 - Math.exp(-10 * dt))
  })
  const release = (e: ThreeEvent<PointerEvent>) => {
    if (held.current !== e.pointerId) return
    held.current = null; grip.on = false
    if (controls) controls.enabled = true
    if (e.ray.distanceToPoint(new THREE.Vector3(0, y + hit[1] / 2, 0)) < 0.9 && useStore.getState().attach(index)) clack(350)
  }
  return (
    <group ref={group} position={[SLOTS[index][0], 0, SLOTS[index][1]]}>
      {children}
      {!mounted && (
        <mesh position-y={hit[1] / 2}
          onPointerDown={e => {
            e.stopPropagation()
            if (held.current !== null) return
            held.current = e.pointerId; vibra(30); clack(900)
            if (controls) controls.enabled = false
            ;(e.target as Element).setPointerCapture(e.pointerId)
          }}
          onPointerMove={e => {
            if (held.current !== e.pointerId) return
            // il pezzo resta tra le mani, a un braccio di distanza
            e.ray.at(3, grip.p)
            grip.on = true; grip.w = Math.min(0.55, hit[0])
            group.current.position.set(grip.p.x, grip.p.y - hit[1] / 2, grip.p.z)
          }}
          onPointerUp={release} onPointerCancel={release}>
          <cylinderGeometry args={[hit[0], hit[0], hit[1], 10]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      )}
    </group>
  )
}

// Pressione lunga e trascinamento verso l'esterno per aprire i rami
function Branches({ index }: { index: number }) {
  const { y, h } = SECTIONS[index]
  const amount = useRef(0)
  const press = useRef<{ id: number; x: number; side: number; active: boolean; timer: number } | null>(null)
  const closed = useStore(s => !s.opened[index])
  const mounted = useStore(s => s.parts > index + 4)
  const controls = useThree(s => s.controls) as unknown as { enabled: boolean } | null
  const end = (e: ThreeEvent<PointerEvent>) => {
    const p = press.current
    if (!p || p.id !== e.pointerId) return
    window.clearTimeout(p.timer); press.current = null; grip.on = false
    if (controls) controls.enabled = true
    if (p.active && amount.current > 0.6) { useStore.getState().openBranch(index); clack(2500) }
    else { amount.current = 0; useStore.getState().say('Tieni premuto, poi trascina verso l’esterno') }
  }
  return (
    <Piece index={index + 4} y={y} hit={[0.6, h]}>
      <Section index={index} amount={amount} />
      {mounted && closed && (
        <mesh position-y={h / 2}
          onPointerDown={e => {
            e.stopPropagation()
            const el = e.target as Element
            el.setPointerCapture(e.pointerId)
            const p = { id: e.pointerId, x: e.clientX, side: e.clientX < window.innerWidth / 2 ? -1 : 1, active: false, timer: 0 }
            p.timer = window.setTimeout(() => { p.active = true; vibra(30); if (controls) controls.enabled = false }, 300)
            press.current = p
          }}
          onPointerMove={e => {
            const p = press.current
            if (!p || p.id !== e.pointerId) return
            if (p.active) { amount.current = THREE.MathUtils.clamp(((e.clientX - p.x) * p.side) / 100, 0, 1); e.ray.at(3.6, grip.p); grip.on = true; grip.w = 0.3 + amount.current * 0.5 }
            else if (Math.abs(e.clientX - p.x) > 10) window.clearTimeout(p.timer)
          }}
          onPointerUp={end} onPointerCancel={end}>
          <cylinderGeometry args={[0.8, 0.8, h, 12]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      )}
    </Piece>
  )
}

// Filo di luci a spirale più la stella in cima
function Lights() {
  const bulbs = useRef<THREE.Group>(null!)
  useFrame(({ clock }) => bulbs.current.children.forEach((b, i) => b.scale.setScalar(1 + 0.3 * Math.sin(clock.elapsedTime * 2 + i * 1.7))))
  return (
    <group>
      <group ref={bulbs}>
        {Array.from({ length: 140 }, (_, i) => {
          const y = 0.6 + (i / 140) * 3.6, a = i * 0.47, r = radius(y) * 1.02
          return <mesh key={i} position={[Math.cos(a) * r, y, Math.sin(a) * r]} raycast={() => null}><sphereGeometry args={[0.032, 6, 6]} /><meshBasicMaterial color={[6, 3.6, 1.4]} toneMapped={false} /></mesh>
        })}
      </group>
      <pointLight position={[0, 1.6, 1]} color="#ffb45a" intensity={3} distance={4} />
      <mesh position-y={4.45} raycast={() => null}><octahedronGeometry args={[0.24]} /><meshStandardMaterial color="#ffd060" emissive="#ffb020" emissiveIntensity={1.6} metalness={0.8} roughness={0.2} /></mesh>
    </group>
  )
}

export function Tree() {
  const ready = useStore(s => s.opened.every(Boolean))
  const tap = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation()
    const { tool, add } = useStore.getState()
    if (!ready || e.delta > 8 || tool === 'regalo') return
    const p = e.point
    const k = 1 + 0.08 / Math.max(0.1, Math.hypot(p.x, p.z))
    add([p.x * k, p.y, p.z * k])
  }
  return (
    <group>
      <Piece index={0} y={0} hit={[0.8, 0.5]}>
        {[0, Math.PI / 2].map(r => (
          <mesh key={r} position-y={0.08} rotation-y={r} castShadow>
            <boxGeometry args={[1.3, 0.08, 0.14]} />
            <meshStandardMaterial color="#2f4038" metalness={0.7} roughness={0.35} />
          </mesh>
        ))}
      </Piece>
      {[0, 1, 2].map(n => (
        <Piece key={n} index={n + 1} y={0.1 + n * 1.35} hit={[0.3, 1.4]}>
          <mesh position-y={0.68} castShadow>
            <cylinderGeometry args={[0.07 - n * 0.01, 0.08 - n * 0.01, 1.35, 10]} />
            <meshStandardMaterial color="#6d7268" metalness={0.7} roughness={0.4} />
          </mesh>
        </Piece>
      ))}
      {SECTIONS.map((_, i) => <Branches key={i} index={i} />)}
      {ready && <Lights />}
      {/* scatola d'imballo */}
      <group position={[1.2, 0, -2.2]}>
        <mesh position-y={0.25} castShadow>
          <boxGeometry args={[1.8, 0.5, 0.9]} />
          <meshStandardMaterial color="#b88f5a" />
        </mesh>
      </group>
      {ready && (
        <mesh position-y={2.25} onClick={tap}>
          <coneGeometry args={[1.5, 3.8, 24]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      )}
    </group>
  )
}
