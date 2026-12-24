import { lazy, Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import { Tree } from './Tree'
import Room from './Room'
import { PIECES, Tool, useStore } from './store'

const Items = lazy(() => import('./Items'))
const TOOLS: [Tool, string][] = [['pallina', 'Pallina'], ['stella', 'Stella'], ['regalo', 'Regalo']]
const COLORS = [['#c8102e', 'Rosso'], ['#e8b923', 'Oro'], ['#1f6fd1', 'Blu'], ['#e9edf2', 'Argento']]

export default function App() {
  const s = useStore()
  const done = s.opened.every(Boolean)
  const open = s.opened.filter(Boolean).length
  const [tutorial, setTutorial] = useState(() => {
    try { return matchMedia('(pointer: coarse)').matches && !localStorage.getItem('tutorial') } catch { return false }
  })
  const closeTutorial = () => { setTutorial(false); try { localStorage.setItem('tutorial', '1') } catch { /* memoria non disponibile */ } }
  const guide = s.parts < 8 ? 'Trascina al centro: ' + PIECES[s.parts] : !done ? 'Tieni premuti i rami e trascina verso l’esterno' : 'Ora decora il tuo albero'
  const mark = (ok: boolean) => (ok ? '✓' : '○')
  return (
    <main>
      <header aria-live="polite">
        <strong>{s.hint || guide}</strong>
        <span>{mark(s.parts > 0)} Base · {mark(s.parts > 3)} Palo · {mark(s.parts === 8)} Rami · {mark(done)} Aperti {open}/4</span>
      </header>
      {tutorial && (
        <div className="tutorial">
          <p>1 dito: ruota<br />2 dita: zoom e sposta<br />Trascina un pezzo per montarlo<br />Tieni premuto sui rami per aprirli</p>
          <button className="primary" onClick={closeTutorial}>Ho capito</button>
        </div>
      )}
      <Canvas shadows dpr={[1, 2]} gl={{ antialias: window.devicePixelRatio < 2 }} camera={{ position: [0, 4.3, 8.4], fov: 55 }}>
        <color attach="background" args={['#1c120e']} />
        <hemisphereLight args={['#ffe6c8', '#2a1810', 0.5]} />
        <directionalLight position={[3, 7, 5]} intensity={1.8} color="#ffe4c0" castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0005} shadow-normalBias={0.02} />
        <Room />
        {/* piano invisibile per posare i regali */}
        <mesh rotation-x={-Math.PI / 2} position-y={0.01}
          onClick={e => { if (done && s.tool === 'regalo' && e.delta <= 8) s.add([e.point.x, 1, e.point.z]) }}>
          <circleGeometry args={[4, 24]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
        <Tree />
        <Suspense fallback={null}><Items /></Suspense>
        <OrbitControls makeDefault target={[0, 2, 0]} minDistance={4} maxDistance={13} minAzimuthAngle={-0.8} maxAzimuthAngle={0.8} maxPolarAngle={1.55}
          touches={{ ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN }} />
      </Canvas>
      <section className="sheet">
        {done && (
          <>
            <p>Tocca l’albero (o il pavimento per i regali). Tieni premuto per togliere.</p>
            <div className="row">{TOOLS.map(([t, n]) => <button key={t} aria-pressed={s.tool === t} onClick={() => s.setTool(t)}>{n}</button>)}</div>
            <div className="row">{COLORS.map(([c, n]) => <button key={c} className="dot" style={{ background: c }} aria-label={n} aria-pressed={s.color === c} onClick={() => s.setColor(c)} />)}</div>
          </>
        )}
        <div className="row"><button onClick={s.undo}>Annulla</button><button onClick={s.reset}>Ricomincia</button>{!done && <button onClick={s.finish}>Monta tutto</button>}<a href="/classico.html">Fotocamera</a></div>
      </section>
    </main>
  )
}
