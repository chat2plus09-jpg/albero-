import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'
import * as THREE from 'three'

// Texture disegnata su canvas: nessun file esterno
function paint(base: string, planks: boolean) {
  const c = document.createElement('canvas'); c.width = c.height = 1024
  const x = c.getContext('2d')!
  x.fillStyle = base; x.fillRect(0, 0, 1024, 1024)
  if (planks) for (let col = 0; col < 8; col++) {
    for (let y = -Math.random() * 500; y < 1024; y += 512) {
      x.fillStyle = `hsl(24,${40 + Math.random() * 15}%,${22 + Math.random() * 12}%)`; x.fillRect(col * 128, y, 126, 509)
      for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(30,12,3,${Math.random() * 0.25})`; x.fillRect(col * 128 + Math.random() * 124, y + Math.random() * 400, 1 + Math.random() * 2, 40 + Math.random() * 160) }
    }
  } else for (let i = 0; i < 25000; i++) { x.fillStyle = `rgba(${i % 2 ? '255,240,220' : '40,15,5'},.05)`; x.fillRect(Math.random() * 1024, Math.random() * 1024, 3, 3) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8
  return t
}

function Box({ p, s, c, glow = 0 }: { p: [number, number, number]; s: [number, number, number]; c: string; glow?: number }) {
  return <mesh position={p} castShadow receiveShadow><boxGeometry args={s} /><meshStandardMaterial color={c} roughness={0.7} emissive={c} emissiveIntensity={glow} /></mesh>
}

export default function Room() {
  const [wood, wall] = useMemo(() => [paint('#4a2a18', true), paint('#8e4a3c', false)], [])
  const fire = useRef<THREE.PointLight>(null!)
  useFrame(({ clock }) => { fire.current.intensity = 7 + Math.sin(clock.elapsedTime * 11) + Math.sin(clock.elapsedTime * 23) })
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} position-y={-0.01} receiveShadow raycast={() => null}>
        <planeGeometry args={[12, 12]} /><meshStandardMaterial map={wood} roughness={0.45} />
      </mesh>
      <mesh position={[0, 4, -4]} receiveShadow><planeGeometry args={[12, 8]} /><meshStandardMaterial map={wall} roughness={0.95} /></mesh>
      {[-1, 1].map(s => <mesh key={s} position={[s * 6, 4, 0]} rotation-y={-s * Math.PI / 2}><planeGeometry args={[12, 8]} /><meshStandardMaterial map={wall} /></mesh>)}
      <mesh rotation-x={-Math.PI / 2} position-y={0.002} receiveShadow raycast={() => null}><circleGeometry args={[1.9, 48]} /><meshStandardMaterial color="#7a1626" roughness={1} /></mesh>
      {/* camino */}
      <Box p={[-2.6, 0.9, -3.7]} s={[2, 1.8, 0.5]} c="#d8cbb8" />
      <Box p={[-2.6, 0.6, -3.42]} s={[1.1, 1, 0.1]} c="#0d0705" />
      <Box p={[-2.6, 1.88, -3.6]} s={[2.3, 0.16, 0.7]} c="#4a2a18" />
      {[-0.25, 0, 0.25].map((d, i) => <mesh key={d} position={[-2.6 + d, i === 1 ? 0.45 : 0.35, -3.33]}><coneGeometry args={[0.14, i === 1 ? 0.6 : 0.4, 8]} /><meshBasicMaterial color={i === 1 ? '#ffd45a' : '#ff6a1f'} toneMapped={false} /></mesh>)}
      <pointLight ref={fire} position={[-2.6, 0.8, -3]} color="#ff7a2a" distance={8} />
      {/* finestra sulla notte */}
      <Box p={[2.5, 3, -3.97]} s={[2.3, 2.3, 0.04]} c="#efe3d2" />
      <Box p={[2.5, 3, -3.93]} s={[2.05, 2.05, 0.02]} c="#13234d" glow={0.6} />
      <Box p={[2.5, 3, -3.9]} s={[0.07, 2.1, 0.03]} c="#efe3d2" />
      <Box p={[2.5, 3, -3.9]} s={[2.1, 0.07, 0.03]} c="#efe3d2" />
      <ContactShadows position-y={0.005} opacity={0.6} scale={9} blur={2.2} far={3} resolution={512} />
      <Environment resolution={128} frames={1}>
        <Lightformer position={[0, 5, 3]} scale={[8, 3, 1]} intensity={1.5} color="#fff0dc" />
        <Lightformer position={[-5, 2, 0]} rotation-y={Math.PI / 2} scale={[4, 3, 1]} intensity={1.2} color="#ff9a55" />
        <Lightformer position={[5, 3, 1]} rotation-y={-Math.PI / 2} scale={[3, 3, 1]} color="#8fb0ff" />
      </Environment>
    </>
  )
}
