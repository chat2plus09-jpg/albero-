import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, RoundedBox } from '@react-three/drei'
import * as THREE from 'three'

// Texture disegnata su canvas: nessun file esterno
function paint(base: string, planks: boolean) {
  const c = document.createElement('canvas'); c.width = c.height = 1024
  const x = c.getContext('2d')!
  x.fillStyle = base; x.fillRect(0, 0, 1024, 1024)
  if (planks) for (let col = 0; col < 16; col++) {
    for (let y = -Math.random() * 500; y < 1024; y += 1400) {
      x.fillStyle = `hsl(24,${42 + Math.random() * 6}%,${26 + Math.random() * 5}%)`; x.fillRect(col * 64, y, 63.5, 1399)
      for (let i = 0; i < 70; i++) { x.fillStyle = `rgba(30,12,3,${Math.random() * 0.25})`; x.fillRect(col * 64 + Math.random() * 62, y + Math.random() * 400, 1 + Math.random() * 2, 40 + Math.random() * 160) }
    }
  } else for (let i = 0; i < 25000; i++) { x.fillStyle = `rgba(${i % 2 ? '255,240,220' : '40,15,5'},.05)`; x.fillRect(Math.random() * 1024, Math.random() * 1024, 3, 3) }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8
  return t
}

function Box({ p, s, c, glow = 0 }: { p: [number, number, number]; s: [number, number, number]; c: string; glow?: number }) {
  return <RoundedBox args={s} position={p} radius={Math.min(...s) * 0.3} smoothness={4} castShadow receiveShadow><meshStandardMaterial color={c} roughness={0.7} emissive={c} emissiveIntensity={glow} /></RoundedBox>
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
      {/* finestra ad arco sulla notte, con neve e tende */}
      <group position={[2.4, 2.7, -3.97]}>
        <mesh><planeGeometry args={[1.8, 2]} /><meshBasicMaterial color="#14244a" /></mesh>
        <mesh position={[0, 1, 0]}><circleGeometry args={[0.9, 32, 0, Math.PI]} /><meshBasicMaterial color="#14244a" /></mesh>
        <mesh position={[0, 1, 0.02]}><torusGeometry args={[0.93, 0.06, 8, 32, Math.PI]} /><meshStandardMaterial color="#efe3d2" /></mesh>
        {Array.from({ length: 70 }, (_, i) => <mesh key={i} position={[((i * 0.618) % 1) * 1.6 - 0.8, ((i * 0.414) % 1) * 2.2 - 0.9, 0.02]}><circleGeometry args={[0.008 + (i % 3) * 0.004, 6]} /><meshBasicMaterial color="#dfe8ff" /></mesh>)}
        {[-1, 1].map(k => [0, 1, 2, 3].map(n => <mesh key={k + '-' + n} position={[k * (0.95 + n * 0.11), 0.35, 0.1]} castShadow><capsuleGeometry args={[0.085, 2.8, 6, 12]} /><meshStandardMaterial color={n % 2 ? '#6e1420' : '#84202c'} roughness={1} /></mesh>))}
      </group>
      <ContactShadows position-y={0.005} opacity={0.6} scale={9} blur={2.2} far={3} resolution={512} />
      <Environment resolution={128} frames={1}>
        <Lightformer position={[0, 5, 3]} scale={[8, 3, 1]} intensity={1.5} color="#fff0dc" />
        <Lightformer position={[-5, 2, 0]} rotation-y={Math.PI / 2} scale={[4, 3, 1]} intensity={1.2} color="#ff9a55" />
        <Lightformer position={[5, 3, 1]} rotation-y={-Math.PI / 2} scale={[3, 3, 1]} color="#8fb0ff" />
      </Environment>
    </>
  )
}
