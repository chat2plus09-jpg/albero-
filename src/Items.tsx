import { useEffect, useRef } from 'react'
import { ThreeEvent } from '@react-three/fiber'
import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier'
import { Item, useStore } from './store'

// Pressione lunga (600 ms) per togliere un oggetto
function useLongPress(id: number) {
  const timer = useRef(0), start = useRef([0, 0])
  const cancel = () => window.clearTimeout(timer.current)
  useEffect(() => cancel, [])
  return {
    onPointerDown: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation(); cancel(); start.current = [e.clientX, e.clientY]
      timer.current = window.setTimeout(() => useStore.getState().remove(id), 600)
    },
    onPointerMove: (e: ThreeEvent<PointerEvent>) => { if (Math.hypot(e.clientX - start.current[0], e.clientY - start.current[1]) > 8) cancel() },
    onPointerUp: cancel, onPointerCancel: cancel, onPointerLeave: cancel,
    onClick: (e: ThreeEvent<MouseEvent>) => e.stopPropagation(),
  }
}

function Ornament({ item }: { item: Item }) {
  const press = useLongPress(item.id)
  return (
    <mesh position={item.pos} {...press}>
      {item.tool === 'stella' ? <octahedronGeometry args={[0.16]} /> : <sphereGeometry args={[0.12, 16, 12]} />}
      <meshPhysicalMaterial color={item.color} metalness={0.75} roughness={0.14} clearcoat={1} emissive={item.color} emissiveIntensity={item.tool === 'stella' ? 0.5 : 0.1} />
    </mesh>
  )
}

function Gift({ item }: { item: Item }) {
  const press = useLongPress(item.id)
  return (
    <RigidBody position={item.pos} colliders="cuboid">
      <mesh {...press} castShadow>
        <boxGeometry args={[0.45, 0.35, 0.45]} />
        <meshStandardMaterial color={item.color} roughness={0.4} />
        <mesh><boxGeometry args={[0.08, 0.36, 0.46]} /><meshStandardMaterial color="#e8b923" metalness={0.7} roughness={0.3} /></mesh>
      </mesh>
    </RigidBody>
  )
}

export default function Items() {
  const items = useStore(s => s.items)
  return (
    <>
      {items.filter(i => i.tool !== 'regalo').map(i => <Ornament key={i.id} item={i} />)}
      <Physics>
        <CuboidCollider args={[5, 0.1, 5]} position={[0, -0.1, 0]} />
        {items.filter(i => i.tool === 'regalo').map(i => <Gift key={i.id} item={i} />)}
      </Physics>
    </>
  )
}
