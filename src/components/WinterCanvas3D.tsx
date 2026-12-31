import { Component, type ReactNode, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useAppStore } from '../store/useAppStore'

export type CanvasMode = 'world' | 'lantern' | 'midnight' | 'countdown' | 'finale'
export type FireworksMode = 'none' | 'distant' | 'bloom' | 'finale'

export interface WinterCanvas3DProps {
  mode: CanvasMode
  snowIntensity?: number
  waterReflectionIntensity?: number
  lanternDensity?: number
  fireworksMode?: FireworksMode
  starBoost?: number
  goldRain?: boolean
  waterTopOffset?: number
}

interface ErrorBoundaryState {
  failed: boolean
}

class CanvasErrorBoundary extends Component<{ children: ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true }
  }

  render() {
    if (this.state.failed) return null
    return this.props.children
  }
}

const getDeviceScale = (): number => {
  if (typeof window === 'undefined') return 1
  const mobile = window.innerWidth < 768
  const cores = navigator.hardwareConcurrency || 4
  if (mobile && cores <= 4) return 0.45
  if (mobile || cores <= 4) return 0.65
  return 1
}

function SnowLayer({
  count,
  depthMin,
  depthMax,
  speed,
  size,
  opacity,
  reducedMotion,
}: {
  count: number
  depthMin: number
  depthMax: number
  speed: number
  size: number
  opacity: number
  reducedMotion: boolean
}) {
  const pointsRef = useRef<THREE.Points>(null)

  const { positions, phases } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const ph = new Float32Array(count)
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * 26
      pos[i * 3 + 1] = (Math.random() - 0.5) * 16
      pos[i * 3 + 2] = depthMin + Math.random() * (depthMax - depthMin)
      ph[i] = Math.random() * Math.PI * 2
    }
    return { positions: pos, phases: ph }
  }, [count, depthMin, depthMax])

  useFrame((state, delta) => {
    const pts = pointsRef.current
    if (!pts || reducedMotion) return
    const arr = pts.geometry.attributes.position.array as Float32Array
    const t = state.clock.elapsedTime
    const step = Math.min(delta, 0.05)
    for (let i = 0; i < count; i += 1) {
      arr[i * 3 + 1] -= speed * step
      arr[i * 3] += Math.sin(t * 0.7 + phases[i]) * 0.16 * step
      if (arr[i * 3 + 1] < -8) {
        arr[i * 3 + 1] = 8
        arr[i * 3] = (Math.random() - 0.5) * 26
      }
    }
    pts.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#F5E9D3"
        size={size}
        transparent
        opacity={opacity}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}

function DeepStars({
  count,
  intensity,
  reducedMotion,
}: {
  count: number
  intensity: number
  reducedMotion: boolean
}) {
  const matRef = useRef<THREE.PointsMaterial>(null)
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * 34
      pos[i * 3 + 1] = -1 + Math.random() * 13
      pos[i * 3 + 2] = -8 - Math.random() * 6
    }
    return pos
  }, [count])

  useFrame((state) => {
    if (!matRef.current) return
    const twinkle = reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(state.clock.elapsedTime * 1.6)
    matRef.current.opacity = Math.min(1, intensity * twinkle)
  })

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={matRef}
        color="#E8C98A"
        size={0.07}
        transparent
        opacity={intensity}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}

function WaterReflectionPlane({
  intensity,
  paletteMode,
  waterTopOffset,
  reducedMotion,
}: {
  intensity: number
  paletteMode: 'warm' | 'finale'
  waterTopOffset: number
  reducedMotion: boolean
}) {
  const meshRef = useRef<THREE.Mesh>(null)
  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uIntensity: { value: intensity },
      uColorA: { value: new THREE.Color('#F2A65A') },
      uColorB: { value: new THREE.Color('#E8C98A') },
      uColorC: { value: new THREE.Color(paletteMode === 'finale' ? '#D98A9C' : '#0B1026') },
    }),
    []
  )

  useFrame((state) => {
    if (!meshRef.current) return
    uniforms.uTime.value = reducedMotion ? 1.2 : state.clock.elapsedTime
    uniforms.uIntensity.value = intensity
    uniforms.uColorC.value.set(paletteMode === 'finale' ? '#D98A9C' : '#18244B')
  })

  const vertexShader = `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `

  const fragmentShader = `
    uniform float uTime;
    uniform float uIntensity;
    uniform vec3 uColorA;
    uniform vec3 uColorB;
    uniform vec3 uColorC;
    varying vec2 vUv;

    void main() {
      float wave1 = sin(vUv.y * 46.0 - uTime * 2.1 + sin(vUv.x * 11.0 + uTime * 0.7) * 1.4);
      float wave2 = cos(vUv.y * 74.0 + uTime * 1.5 - vUv.x * 9.0);
      float ripple = smoothstep(0.35, 0.96, wave1 * 0.5 + wave2 * 0.5 + 0.32);

      float centerColumn = exp(-pow((vUv.x - 0.62) * 3.8, 2.0));
      float leftColumn = exp(-pow((vUv.x - 0.34) * 5.2, 2.0));
      float depthFade = smoothstep(0.0, 0.25, 1.0 - vUv.y) * smoothstep(0.02, 0.95, vUv.y);

      vec3 col = mix(uColorB, uColorA, sin(uTime * 0.6 + vUv.x * 5.0) * 0.5 + 0.5);
      col = mix(col, uColorC, 0.28 * leftColumn);

      float shimmer = ripple * (centerColumn * 0.95 + leftColumn * 0.55 + 0.14) * depthFade;
      gl_FragColor = vec4(col, shimmer * uIntensity * 0.52);
    }
  `

  return (
    <mesh ref={meshRef} position={[0, waterTopOffset, -2]}>
      <planeGeometry args={[24, 5.4, 1, 1]} />
      <shaderMaterial
        uniforms={uniforms}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  )
}

interface LanternData {
  x: number
  y: number
  z: number
  scale: number
  speed: number
  swayPhase: number
  swayAmp: number
}

function SkyLanternsLayer({
  density,
  shrinking,
  reducedMotion,
}: {
  density: number
  shrinking: boolean
  reducedMotion: boolean
}) {
  const groupRef = useRef<THREE.Group>(null)
  const count = Math.max(8, Math.round(28 * density))

  const lanterns = useMemo<LanternData[]>(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (Math.random() - 0.5) * 18,
        y: -5.5 + (i / count) * 11,
        z: -1 - Math.random() * 11,
        scale: 0.22 + Math.random() * 0.42,
        speed: 0.28 + Math.random() * 0.42,
        swayPhase: Math.random() * Math.PI * 2,
        swayAmp: 0.18 + Math.random() * 0.35,
      })),
    [count]
  )

  useFrame((state, delta) => {
    const grp = groupRef.current
    if (!grp) return
    const t = state.clock.elapsedTime
    const step = Math.min(delta, 0.05)
    grp.children.forEach((child, idx) => {
      const data = lanterns[idx]
      if (!data) return
      if (!reducedMotion) {
        data.y += data.speed * (shrinking ? 1.25 : 1) * step
        if (data.y > 7.5) {
          data.y = -6.2
          data.x = (Math.random() - 0.5) * 18
        }
      }
      child.position.set(
        data.x + (reducedMotion ? 0 : Math.sin(t * 0.6 + data.swayPhase) * data.swayAmp),
        data.y,
        data.z
      )
      const shrinkFactor = shrinking ? Math.max(0.28, 1 - Math.max(0, data.y + 3) * 0.07) : 1
      child.scale.setScalar(data.scale * shrinkFactor)
    })
  })

  return (
    <group ref={groupRef}>
      {lanterns.map((l, idx) => (
        <group key={idx} position={[l.x, l.y, l.z]} scale={l.scale}>
          <mesh>
            <cylinderGeometry args={[0.34, 0.24, 0.64, 10, 1, true]} />
            <meshBasicMaterial
              color="#F2A65A"
              transparent
              opacity={0.78}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, -0.22, 0]}>
            <sphereGeometry args={[0.14, 8, 8]} />
            <meshBasicMaterial color="#FFF3D6" />
          </mesh>
        </group>
      ))}
    </group>
  )
}

interface FireworkRocket {
  cx: number
  cy: number
  cz: number
  age: number
  life: number
  color: THREE.Color
  dirs: Float32Array
  speeds: Float32Array
  active: boolean
}

function FireworksLayer({
  mode,
  scaleFactor,
  reducedMotion,
}: {
  mode: FireworksMode
  scaleFactor: number
  reducedMotion: boolean
}) {
  const maxRockets = mode === 'distant' ? 2 : mode === 'bloom' ? 3 : 6
  const sparksPerRocket = Math.round((mode === 'distant' ? 36 : 72) * scaleFactor)
  const totalPoints = maxRockets * sparksPerRocket

  const pointsRef = useRef<THREE.Points>(null)
  const bloomTriggered = useRef(false)
  const timerRef = useRef(0)

  const { positions, colors, rockets } = useMemo(() => {
    const pos = new Float32Array(totalPoints * 3)
    const col = new Float32Array(totalPoints * 3)
    const palette =
      mode === 'finale'
        ? [
            new THREE.Color('#E8C98A'),
            new THREE.Color('#F2A65A'),
            new THREE.Color('#D98A9C'),
            new THREE.Color('#9F8AD9'),
            new THREE.Color('#F5E9D3'),
          ]
        : [
            new THREE.Color('#E8C98A'),
            new THREE.Color('#F2A65A'),
            new THREE.Color('#F5E9D3'),
          ]

    const list: FireworkRocket[] = Array.from({ length: maxRockets }, () => {
      const dirs = new Float32Array(sparksPerRocket * 3)
      const speeds = new Float32Array(sparksPerRocket)
      for (let j = 0; j < sparksPerRocket; j += 1) {
        const theta = Math.random() * Math.PI * 2
        const phi = Math.acos(2 * Math.random() - 1)
        dirs[j * 3] = Math.sin(phi) * Math.cos(theta)
        dirs[j * 3 + 1] = Math.sin(phi) * Math.sin(theta)
        dirs[j * 3 + 2] = Math.cos(phi)
        speeds[j] = (mode === 'distant' ? 1.1 : 2.3) * (0.45 + Math.random() * 0.65)
      }
      return {
        cx: 0,
        cy: 2,
        cz: -4,
        age: 10,
        life: 1.8,
        color: palette[Math.floor(Math.random() * palette.length)],
        dirs,
        speeds,
        active: false,
      }
    })

    return { positions: pos, colors: col, rockets: list, palette }
  }, [maxRockets, sparksPerRocket, totalPoints, mode])

  const spawnRocket = (rocket: FireworkRocket, forceCenter = false) => {
    const palette =
      mode === 'finale'
        ? ['#E8C98A', '#F2A65A', '#D98A9C', '#9F8AD9', '#F5E9D3']
        : ['#E8C98A', '#F2A65A', '#F5E9D3']
    rocket.cx = forceCenter
      ? (Math.random() - 0.5) * 3.5
      : mode === 'distant'
      ? 1.5 + (Math.random() - 0.5) * 6
      : (Math.random() - 0.5) * 11
    rocket.cy = mode === 'distant' ? 2.1 + Math.random() * 1.4 : 1.0 + Math.random() * 2.8
    rocket.cz = mode === 'distant' ? -7.5 : -3.5 - Math.random() * 3.5
    rocket.age = 0
    rocket.life = mode === 'distant' ? 1.45 : 1.75
    rocket.active = true
    rocket.color.set(palette[Math.floor(Math.random() * palette.length)])
  }

  useFrame((_, delta) => {
    const pts = pointsRef.current
    if (!pts) return
    const step = Math.min(delta, 0.05)
    timerRef.current += step

    if (mode === 'bloom' && !bloomTriggered.current) {
      bloomTriggered.current = true
      rockets.forEach((r, idx) => {
        spawnRocket(r, true)
        r.age = idx * 0.08
      })
    } else if (mode === 'distant' || mode === 'finale') {
      const interval = mode === 'distant' ? 1.8 : 0.62
      if (timerRef.current >= interval) {
        timerRef.current = 0
        const idle = rockets.find((r) => !r.active)
        if (idle) spawnRocket(idle, false)
      }
    }

    const posAttr = pts.geometry.attributes.position.array as Float32Array
    const colAttr = pts.geometry.attributes.color.array as Float32Array

    rockets.forEach((rocket, rIdx) => {
      const base = rIdx * sparksPerRocket
      if (!rocket.active) {
        for (let j = 0; j < sparksPerRocket; j += 1) {
          const pIdx = (base + j) * 3
          posAttr[pIdx] = 999
          posAttr[pIdx + 1] = 999
          posAttr[pIdx + 2] = 999
          colAttr[pIdx] = 0
          colAttr[pIdx + 1] = 0
          colAttr[pIdx + 2] = 0
        }
        return
      }

      rocket.age += reducedMotion ? step * 0.5 : step
      const progress = rocket.age / rocket.life
      if (progress >= 1) {
        rocket.active = false
        return
      }

      const fade = reducedMotion
        ? Math.sin(progress * Math.PI) * 0.55
        : Math.max(0, 1 - Math.pow(progress, 1.5))
      const drag = 1 - progress * 0.42
      const gravity = reducedMotion ? 0 : 0.65 * rocket.age * rocket.age

      for (let j = 0; j < sparksPerRocket; j += 1) {
        const pIdx = (base + j) * 3
        const dIdx = j * 3
        const dist = rocket.speeds[j] * rocket.age * drag
        posAttr[pIdx] = rocket.cx + rocket.dirs[dIdx] * dist
        posAttr[pIdx + 1] = rocket.cy + rocket.dirs[dIdx + 1] * dist - gravity
        posAttr[pIdx + 2] = rocket.cz + rocket.dirs[dIdx + 2] * dist
        colAttr[pIdx] = rocket.color.r * fade
        colAttr[pIdx + 1] = rocket.color.g * fade
        colAttr[pIdx + 2] = rocket.color.b * fade
      }
    })

    pts.geometry.attributes.position.needsUpdate = true
    pts.geometry.attributes.color.needsUpdate = true
  })

  if (mode === 'none') return null

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        size={mode === 'distant' ? 0.08 : 0.12}
        vertexColors
        transparent
        opacity={0.95}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  )
}

function GoldRainLayer({ count, reducedMotion }: { count: number; reducedMotion: boolean }) {
  const pointsRef = useRef<THREE.Points>(null)
  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * 22
      pos[i * 3 + 1] = (Math.random() - 0.5) * 14
      pos[i * 3 + 2] = -2 - Math.random() * 5
    }
    return pos
  }, [count])

  useFrame((state, delta) => {
    const pts = pointsRef.current
    if (!pts || reducedMotion) return
    const arr = pts.geometry.attributes.position.array as Float32Array
    const step = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    for (let i = 0; i < count; i += 1) {
      arr[i * 3 + 1] -= 0.72 * step
      arr[i * 3] += Math.sin(t + i) * 0.14 * step
      if (arr[i * 3 + 1] < -7) {
        arr[i * 3 + 1] = 7
        arr[i * 3] = (Math.random() - 0.5) * 22
      }
    }
    pts.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        color="#E8C98A"
        size={0.09}
        transparent
        opacity={0.78}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  )
}

export default function WinterCanvas3D({
  mode,
  snowIntensity = 0,
  waterReflectionIntensity = 0,
  lanternDensity = 0,
  fireworksMode = 'none',
  starBoost = 0,
  goldRain = false,
  waterTopOffset = -2.2,
}: WinterCanvas3DProps) {
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const tabHidden = useAppStore((s) => s.tabHidden)
  const scaleFactor = useMemo(() => getDeviceScale(), [])

  return (
    <CanvasErrorBoundary>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 4,
        }}
      >
        <Canvas
          dpr={[1, 1.5]}
          camera={{ position: [0, 0, 7.5], fov: 48 }}
          frameloop={tabHidden ? 'never' : 'always'}
          gl={{ alpha: true, antialias: true, powerPreference: 'high-performance' }}
        >
          {starBoost > 0 && (
            <DeepStars
              count={Math.round(180 * scaleFactor)}
              intensity={starBoost}
              reducedMotion={reducedMotion}
            />
          )}

          {snowIntensity > 0 && (
            <>
              <SnowLayer
                count={Math.round(110 * snowIntensity * scaleFactor)}
                depthMin={-5}
                depthMax={-1}
                speed={0.45}
                size={0.055}
                opacity={0.5}
                reducedMotion={reducedMotion}
              />
              <SnowLayer
                count={Math.round(70 * snowIntensity * scaleFactor)}
                depthMin={0}
                depthMax={4}
                speed={0.82}
                size={0.095}
                opacity={0.78}
                reducedMotion={reducedMotion}
              />
            </>
          )}

          {waterReflectionIntensity > 0 && (
            <WaterReflectionPlane
              intensity={waterReflectionIntensity}
              paletteMode={mode === 'finale' ? 'finale' : 'warm'}
              waterTopOffset={waterTopOffset}
              reducedMotion={reducedMotion}
            />
          )}

          {lanternDensity > 0 && (
            <SkyLanternsLayer
              density={lanternDensity * scaleFactor}
              shrinking={mode === 'midnight'}
              reducedMotion={reducedMotion}
            />
          )}

          {fireworksMode !== 'none' && (
            <FireworksLayer
              mode={fireworksMode}
              scaleFactor={scaleFactor}
              reducedMotion={reducedMotion}
            />
          )}

          {goldRain && (
            <GoldRainLayer
              count={Math.round(110 * scaleFactor)}
              reducedMotion={reducedMotion}
            />
          )}
        </Canvas>
      </div>
    </CanvasErrorBoundary>
  )
}
