import {
  Component,
  Suspense,
  type MutableRefObject,
  type ReactNode,
  useEffect,
  useRef,
} from 'react'
import { Canvas, advance, useFrame, useThree } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import { motionState, type Active3DMode } from '../motion/sceneClock'
import { useAppStore } from '../store/useAppStore'
import { AtmosphereRig } from './AtmosphereRig'
import { MountainTerrain } from './MountainTerrain'
import { InstancedForest } from './InstancedForest'
import { LakeWater } from './LakeWater'
import { CabinAndDock } from './CabinAndDock'
import {
  Fireworks3D,
  FloatingSkyLanterns3D,
  GoldRain3D,
  NightStarDome,
  Snowfall3D,
} from './EffectsAndParticles'
import { Envelope3DModel, HeroSkyLantern3D } from './EnvelopeModel'
import { PostEffects } from './PostEffects'

export interface PhotorealSceneProps {
  mode: Active3DMode
  paused?: boolean
  envelopePhotos?: string[]
}

class WebGLErrorBoundary extends Component<
  { fallback?: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed) return this.props.fallback ?? null
    return this.props.children
  }
}

function GsapTickerBridge({ active }: { active: boolean }) {
  const rootState = useThree((s) => s)
  const compiledRef = useRef(false)

  useEffect(() => {
    if (!compiledRef.current) {
      compiledRef.current = true
      try {
        rootState.gl.compile(rootState.scene, rootState.camera)
      } catch {
        compiledRef.current = true
      }
    }
  }, [rootState])

  useEffect(() => {
    if (!active) return
    const tick = (timeSeconds: number) => {
      advance(timeSeconds * 1000, true, rootState.get())
    }
    gsap.ticker.add(tick)
    return () => {
      gsap.ticker.remove(tick)
    }
  }, [active, rootState])

  return null
}

function AutoFpsGovernor({ active }: { active: boolean }) {
  const quality = useAppStore((s) => s.quality)
  const setQuality = useAppStore((s) => s.setQuality)
  const elapsedRef = useRef(0)
  const windowFramesRef = useRef(0)
  const windowTimeRef = useRef(0)
  const lowStreakRef = useRef(0)
  const downgradedRef = useRef(false)

  useEffect(() => {
    elapsedRef.current = 0
    windowFramesRef.current = 0
    windowTimeRef.current = 0
    lowStreakRef.current = 0
  }, [active])

  useFrame((_, delta) => {
    if (!active || quality !== 'high' || downgradedRef.current) return
    const step = Math.min(delta, 0.25)
    elapsedRef.current += step
    if (elapsedRef.current < 2.5) return

    windowFramesRef.current += 1
    windowTimeRef.current += step
    if (windowTimeRef.current >= 1.5) {
      const fps = windowFramesRef.current / windowTimeRef.current
      windowFramesRef.current = 0
      windowTimeRef.current = 0
      if (fps < 45) {
        lowStreakRef.current += 1
        if (lowStreakRef.current >= 2) {
          downgradedRef.current = true
          setQuality('low')
        }
      } else {
        lowStreakRef.current = 0
      }
    }
  })

  return null
}

function CameraController({
  mode,
  reducedMotion,
  timeOfDayRef,
}: {
  mode: Active3DMode
  reducedMotion: boolean
  timeOfDayRef: MutableRefObject<number>
}) {
  const { camera } = useThree()
  const posTarget = useRef(new THREE.Vector3(0, 6.2, 22))
  const lookTarget = useRef(new THREE.Vector3(0, 2.2, -14))
  const currentLook = useRef(new THREE.Vector3(0, 2.2, -14))
  const initialized = useRef(false)
  const prevModeRef = useRef<Active3DMode | null>(null)

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05)

    const targetMood =
      mode === 'world'
        ? Math.min(0.68, motionState.scrollProgress * 0.68)
        : 1.0
    timeOfDayRef.current = reducedMotion
      ? targetMood
      : THREE.MathUtils.damp(timeOfDayRef.current, targetMood, 3.8, step)

    if (mode === 'world' || mode === 'idle') {
      const zoomP = Math.min(1, Math.max(0, (motionState.scrollProgress - 0.25) / 0.75))
      posTarget.current.set(
        0,
        THREE.MathUtils.lerp(6.4, 2.3, zoomP),
        THREE.MathUtils.lerp(22.5, 10.6, zoomP)
      )
      lookTarget.current.set(
        0,
        THREE.MathUtils.lerp(2.6, 1.15, zoomP),
        THREE.MathUtils.lerp(-14, 1.6, zoomP)
      )
    } else if (mode === 'envelope') {
      posTarget.current.set(0, 1.48, 9.6)
      lookTarget.current.set(0, 1.48, 5.2)
    } else if (mode === 'lantern') {
      const dip = motionState.lanternDip
      const lift = motionState.lanternLift
      const midnight = motionState.lanternMidnight
      const camY = reducedMotion
        ? 1.5 + lift * 8
        : 1.55 - dip * 1.45 + lift * 14.5 + midnight * 9.5
      const camZ = 9.0 - dip * 1.4 - lift * 3.8
      posTarget.current.set(0, camY, camZ)
      lookTarget.current.set(
        0,
        1.5 + dip * 0.9 + lift * 15.0 + midnight * 14,
        4.6 - lift * 3.8
      )
    } else if (mode === 'countdown') {
      posTarget.current.set(0, 23.9, 4.4)
      lookTarget.current.set(0, 31.2, -10)
    } else {
      posTarget.current.set(0, 2.2, 8.2)
      lookTarget.current.set(0, 3.1, -14)
    }

    const snapNeeded =
      !initialized.current ||
      reducedMotion ||
      (prevModeRef.current === 'idle' && (mode === 'lantern' || mode === 'envelope')) ||
      prevModeRef.current === null

    if (snapNeeded) {
      camera.position.copy(posTarget.current)
      currentLook.current.copy(lookTarget.current)
      initialized.current = true
    } else {
      camera.position.x = THREE.MathUtils.damp(camera.position.x, posTarget.current.x, 4.8, step)
      camera.position.y = THREE.MathUtils.damp(camera.position.y, posTarget.current.y, 4.8, step)
      camera.position.z = THREE.MathUtils.damp(camera.position.z, posTarget.current.z, 4.8, step)
      currentLook.current.x = THREE.MathUtils.damp(currentLook.current.x, lookTarget.current.x, 4.8, step)
      currentLook.current.y = THREE.MathUtils.damp(currentLook.current.y, lookTarget.current.y, 4.8, step)
      currentLook.current.z = THREE.MathUtils.damp(currentLook.current.z, lookTarget.current.z, 4.8, step)
    }
    prevModeRef.current = mode
    camera.lookAt(currentLook.current)
  })

  return null
}

function SceneContents({
  mode,
  paused,
  envelopePhotos,
}: PhotorealSceneProps) {
  const quality = useAppStore((s) => s.quality)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const tabHidden = useAppStore((s) => s.tabHidden)

  const timeOfDayRef = useRef(mode === 'world' || mode === 'idle' ? 0 : 1)
  const landscapeGroupRef = useRef<THREE.Group>(null)
  const lanternsGroupRef = useRef<THREE.Group>(null)

  const isWorldMode = mode === 'world' || mode === 'idle'
  const activeTick = !paused && !tabHidden

  useFrame(() => {
    if (landscapeGroupRef.current) {
      const hideLandscape =
        mode === 'countdown' || (mode === 'lantern' && motionState.lanternMidnight >= 0.86)
      landscapeGroupRef.current.visible = !hideLandscape
    }
    if (lanternsGroupRef.current) {
      const reveal = THREE.MathUtils.smoothstep(motionState.lanternLift, 0.01, 0.34)
      lanternsGroupRef.current.visible = mode === 'lantern' && reveal > 0.005
      lanternsGroupRef.current.position.y = THREE.MathUtils.lerp(-4.2, 0, reveal)
      lanternsGroupRef.current.scale.setScalar(THREE.MathUtils.lerp(0.84, 1, reveal))
    }
  })

  const snowCount =
    mode === 'world'
      ? quality === 'high'
        ? 420
        : 200
      : mode === 'envelope'
      ? quality === 'high'
        ? 180
        : 90
      : 0

  const lanternCount = quality === 'high' ? 28 : 14

  return (
    <>
      <GsapTickerBridge active={activeTick} />
      <AutoFpsGovernor active={activeTick && mode !== 'idle'} />

      <CameraController
        mode={mode}
        reducedMotion={reducedMotion}
        timeOfDayRef={timeOfDayRef}
      />

      <Suspense fallback={null}>
        <AtmosphereRig
          timeOfDayRef={timeOfDayRef}
          quality={quality}
          reducedMotion={reducedMotion}
        />
      </Suspense>

      <NightStarDome
        count={quality === 'high' ? 420 : 210}
        visibility={mode === 'world' ? 0.45 : 0.95}
        reducedMotion={reducedMotion}
      />

      <group ref={landscapeGroupRef}>
        <MountainTerrain quality={quality} timeOfDayRef={timeOfDayRef} />
        <InstancedForest quality={quality} isWorldMode={isWorldMode} />
        <LakeWater
          quality={quality}
          timeOfDayRef={timeOfDayRef}
          reducedMotion={reducedMotion}
        />
        <CabinAndDock
          quality={quality}
          isWorldMode={isWorldMode}
          showCouple={mode === 'finale'}
          reducedMotion={reducedMotion}
        />
      </group>

      {snowCount > 0 && (
        <Snowfall3D count={snowCount} reducedMotion={reducedMotion} />
      )}

      {mode === 'envelope' && (
        <Envelope3DModel
          reducedMotion={reducedMotion}
          photoUrls={envelopePhotos ?? []}
        />
      )}

      {mode === 'lantern' && <HeroSkyLantern3D reducedMotion={reducedMotion} />}

      <group ref={lanternsGroupRef} visible={mode === 'lantern'}>
        <FloatingSkyLanterns3D
          count={lanternCount}
          shrinking={mode === 'lantern'}
          reducedMotion={reducedMotion}
        />
      </group>

      <Fireworks3D quality={quality} reducedMotion={reducedMotion} />

      {mode === 'finale' && (
        <GoldRain3D
          count={quality === 'high' ? 180 : 90}
          reducedMotion={reducedMotion}
        />
      )}

      <PostEffects
        quality={quality}
        reducedMotion={reducedMotion}
        timeOfDayRef={timeOfDayRef}
        bloomIntensity={mode === 'finale' ? 0.5 : mode === 'envelope' ? 0.18 : 0.36}
        enableDof={mode === 'envelope'}
        focusDistance={0.0162}
        focalLength={0.022}
        bokehScale={3.4}
      />
    </>
  )
}

export default function PhotorealScene3D(props: PhotorealSceneProps) {
  const quality = useAppStore((s) => s.quality)

  return (
    <WebGLErrorBoundary>
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 2,
          opacity: props.paused ? 0 : 1,
          transition: 'opacity 0.9s cubic-bezier(0.22, 1, 0.36, 1)',
        }}
      >
        <Canvas
          shadows
          dpr={quality === 'high' ? [1, 1.5] : [1, 1.2]}
          camera={{ position: [0, 6.2, 22.5], fov: 46, near: 0.2, far: 260 }}
          frameloop="never"
          gl={{
            antialias: quality === 'high',
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.0,
          }}
        >
          <SceneContents {...props} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  )
}
