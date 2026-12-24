import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore } from './store'

// Punto in cui si trovano le mani mentre tengono qualcosa
export const grip = { on: false, p: new THREE.Vector3(), w: 0.4 }

// Visuale in prima persona: trascina per camminare attorno e guardare su/giù, 2 dita per avvicinarti
export function Player() {
  const { gl, set } = useThree()
  const state = useRef({ enabled: true, angle: 0, pitch: 0, dist: 5.2, pts: new Map<number, [number, number]>() })
  useEffect(() => {
    const s = state.current, el = gl.domElement
    set({ controls: s as never })
    const gap = () => { const [a, b] = [...s.pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]) }
    const down = (e: PointerEvent) => { s.pts.set(e.pointerId, [e.clientX, e.clientY]) }
    const move = (e: PointerEvent) => {
      const old = s.pts.get(e.pointerId)
      if (!old) return
      const before = s.pts.size === 2 ? gap() : 0
      s.pts.set(e.pointerId, [e.clientX, e.clientY])
      if (!s.enabled) return
      if (s.pts.size === 2) s.dist = THREE.MathUtils.clamp(s.dist - (gap() - before) * 0.012, 3, 6.5)
      else {
        s.angle = THREE.MathUtils.clamp(s.angle - (e.clientX - old[0]) * 0.005, -1.1, 1.1)
        s.pitch = THREE.MathUtils.clamp(s.pitch + (e.clientY - old[1]) * 0.008, -1.2, 2.2)
      }
    }
    const up = (e: PointerEvent) => { s.pts.delete(e.pointerId) }
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move)
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up)
    return () => {
      el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move)
      el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up)
    }
  }, [gl, set])
  useFrame(({ camera, clock }) => {
    const s = state.current, parts = useStore.getState().parts
    const bob = Math.sin(clock.elapsedTime * 1.6) * 0.015 // respiro
    camera.position.set(Math.sin(s.angle) * s.dist, 3.9 + bob, Math.cos(s.angle) * s.dist)
    camera.lookAt(0, 1 + parts * 0.14 + s.pitch, 0)
  })
  return null
}

function Hand({ side }: { side: 1 | -1 }) {
  const skin = <meshStandardMaterial color="#c98d6c" roughness={0.65} />
  return (
    <group scale={[side, 1, 1]}>
      <mesh rotation-z={0.3}><capsuleGeometry args={[0.085, 0.1, 6, 12]} />{skin}</mesh>
      {[0, 1, 2, 3].map(i => (
        <mesh key={i} position={[-0.11, 0.1 - i * 0.062, -0.05]} rotation={[0, 0.5, 1.45]}><capsuleGeometry args={[0.027, 0.14, 4, 8]} />{skin}</mesh>
      ))}
      <mesh position={[-0.08, 0.14, 0.05]} rotation-z={0.8}><capsuleGeometry args={[0.033, 0.11, 4, 8]} />{skin}</mesh>
      {/* avambraccio con la manica */}
      <mesh position={[0.2, -0.33, 0.22]} rotation={[-0.55, 0, 0.55]}><capsuleGeometry args={[0.11, 0.6, 6, 12]} /><meshStandardMaterial color="#7d1f2d" roughness={0.95} /></mesh>
    </group>
  )
}

export function Hands() {
  const group = useRef<THREE.Group>(null!)
  useFrame(({ camera }) => {
    const g = group.current
    g.visible = grip.on
    if (!grip.on) return
    g.position.copy(grip.p); g.quaternion.copy(camera.quaternion)
    g.children[0].position.x = -grip.w; g.children[1].position.x = grip.w
  })
  return <group ref={group} visible={false}><group><Hand side={-1} /></group><group><Hand side={1} /></group></group>
}
