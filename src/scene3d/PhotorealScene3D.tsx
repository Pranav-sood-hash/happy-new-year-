import { Component, Suspense, type ReactNode, useEffect, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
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

export type PhotorealMode = 'world' | 'envelope' | 'lantern' | 'countdown' | 'finale'
export type FireworksMode = 'none' | 'distant' | 'bloom' | 'finale'

export interface PhotorealSceneProps {
  mode: PhotorealMode
  scrollProgress?: number
  revealStage?: number
  fireworksMode?: FireworksMode
  envelopeTiltX?: number
  envelopeTiltY?: number
  envelopeOpeningStep?: 0 | 1 | 2 | 3
  envelopePhotos?: string[]
  lanternFold?: number
  lanternDip?: number
  lanternSwell?: number
  lanternRise?: number
  lanternMidnight?: number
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

function CameraController({
  mode,
  scrollProgress,
  lanternDip,
  lanternRise,
  lanternMidnight,
  reducedMotion,
}: {
  mode: PhotorealMode
  scrollProgress: number
  lanternDip: number
  lanternRise: number
  lanternMidnight: number
  reducedMotion: boolean
}) {
  const { camera } = useThree()
  const posTarget = useRef(new THREE.Vector3(0, 6.2, 22))
  const lookTarget = useRef(new THREE.Vector3(0, 2.2, -14))
  const currentLook = useRef(new THREE.Vector3(0, 2.2, -14))

  useEffect(() => {
    if (mode === 'world') {
      const zoomP = Math.min(1, Math.max(0, (scrollProgress - 0.25) / 0.75))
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
      posTarget.current.set(0, 1.62, 9.6)
      lookTarget.current.set(0, 1.5, 5.2)
    } else if (mode === 'lantern') {
      const camY = reducedMotion
        ? 1.8 + lanternRise * 8
        : 1.75 - lanternDip * 1.15 + lanternRise * 13.8 + lanternMidnight * 9.5
      const camZ = 6.9 - lanternRise * 2.5
      posTarget.current.set(0, camY, camZ)
      lookTarget.current.set(
        0,
        1.6 + lanternDip * 1.1 + lanternRise * 14.5 + lanternMidnight * 14,
        2.2 - lanternRise * 4.5
      )
    } else if (mode === 'countdown') {
      posTarget.current.set(0, 18, 8)
      lookTarget.current.set(0, 26, -12)
    } else {
      posTarget.current.set(0, 2.2, 8.2)
      lookTarget.current.set(0, 3.1, -14)
    }

    if (reducedMotion) {
      camera.position.copy(posTarget.current)
      currentLook.current.copy(lookTarget.current)
      camera.lookAt(currentLook.current)
    }
  }, [
    camera,
    lanternDip,
    lanternMidnight,
    lanternRise,
    mode,
    reducedMotion,
    scrollProgress,
  ])

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05)
    camera.position.lerp(posTarget.current, reducedMotion ? 1 : step * 4.5)
    currentLook.current.lerp(lookTarget.current, reducedMotion ? 1 : step * 4.5)
    camera.lookAt(currentLook.current)
  })

  return null
}

function SceneContents(props: PhotorealSceneProps) {
  const quality = useAppStore((s) => s.quality)
  const reducedMotion = useAppStore((s) => s.reducedMotion)

  const scrollProgress = props.scrollProgress ?? 0
  const revealStage = props.revealStage ?? 6

  const timeOfDay =
    props.mode === 'world'
      ? Math.min(0.68, scrollProgress * 0.68)
      : 1.0

  const pineSpread =
    props.mode === 'world' ? Math.min(1, Math.max(0, scrollProgress / 0.3)) : 1
  const dockProgress =
    props.mode === 'world'
      ? Math.min(1, Math.max(0, (scrollProgress - 0.6) / 0.4))
      : 1
  const lanternsLit = props.mode === 'world' ? dockProgress : 1

  const showLandscape =
    props.mode !== 'countdown' && (props.mode !== 'lantern' || (props.lanternMidnight ?? 0) < 0.85)
  const starVisibility =
    props.mode === 'world'
      ? Math.max(0.08, (timeOfDay - 0.35) * 1.4)
      : props.mode === 'lantern'
      ? 0.55 + (props.lanternMidnight ?? 0) * 0.45
      : 0.95

  const snowCount =
    props.mode === 'world'
      ? quality === 'high'
        ? 420
        : 200
      : props.mode === 'envelope'
      ? quality === 'high'
        ? 180
        : 90
      : 0

  const lanternCount =
    props.mode === 'lantern' && (props.lanternSwell ?? 0) > 0.25
      ? quality === 'high'
        ? 28
        : 14
      : 0

  return (
    <>
      <CameraController
        mode={props.mode}
        scrollProgress={scrollProgress}
        lanternDip={props.lanternDip ?? 0}
        lanternRise={props.lanternRise ?? 0}
        lanternMidnight={props.lanternMidnight ?? 0}
        reducedMotion={reducedMotion}
      />

      <Suspense fallback={null}>
        <AtmosphereRig
          timeOfDay={timeOfDay}
          quality={quality}
          reducedMotion={reducedMotion}
        />
      </Suspense>

      <NightStarDome
        count={quality === 'high' ? 420 : 210}
        visibility={starVisibility}
        reducedMotion={reducedMotion}
      />

      {showLandscape && (
        <group>
          {revealStage >= 1 && (
            <MountainTerrain quality={quality} timeOfDay={timeOfDay} />
          )}
          {revealStage >= 3 && (
            <InstancedForest quality={quality} pineSpread={pineSpread} />
          )}
          {revealStage >= 4 && (
            <LakeWater
              quality={quality}
              timeOfDay={timeOfDay}
              reducedMotion={reducedMotion}
            />
          )}
          <CabinAndDock
            quality={quality}
            dockProgress={dockProgress}
            lanternsLit={lanternsLit}
            cabinVisible={revealStage >= 5}
            showCouple={props.mode === 'finale'}
            reducedMotion={reducedMotion}
          />
        </group>
      )}

      {snowCount > 0 && (
        <Snowfall3D count={snowCount} reducedMotion={reducedMotion} />
      )}

      {props.mode === 'envelope' && (
        <Envelope3DModel
          tiltX={props.envelopeTiltX ?? 0}
          tiltY={props.envelopeTiltY ?? 0}
          openingStep={props.envelopeOpeningStep ?? 0}
          reducedMotion={reducedMotion}
          photoUrls={props.envelopePhotos ?? []}
        />
      )}

      {props.mode === 'lantern' && (
        <HeroSkyLantern3D
          fold={props.lanternFold ?? 0}
          swell={props.lanternSwell ?? 0}
          rise={props.lanternRise ?? 0}
          midnight={props.lanternMidnight ?? 0}
          reducedMotion={reducedMotion}
        />
      )}

      {lanternCount > 0 && (
        <FloatingSkyLanterns3D
          count={lanternCount}
          shrinking={(props.lanternMidnight ?? 0) > 0.2}
          reducedMotion={reducedMotion}
        />
      )}

      {props.fireworksMode && props.fireworksMode !== 'none' && (
        <Fireworks3D
          mode={props.fireworksMode}
          quality={quality}
          reducedMotion={reducedMotion}
        />
      )}

      {props.mode === 'finale' && (
        <GoldRain3D
          count={quality === 'high' ? 180 : 90}
          reducedMotion={reducedMotion}
        />
      )}

      <PostEffects
        quality={quality}
        reducedMotion={reducedMotion}
        timeOfDay={timeOfDay}
        bloomIntensity={props.mode === 'finale' ? 0.5 : 0.36}
        enableDof={props.mode === 'envelope'}
        focusDistance={0.018}
        focalLength={0.028}
        bokehScale={1.25}
      />
    </>
  )
}

export default function PhotorealScene3D(props: PhotorealSceneProps) {
  const quality = useAppStore((s) => s.quality)
  const tabHidden = useAppStore((s) => s.tabHidden)

  const exposure =
    props.mode === 'world' && (props.scrollProgress ?? 0) < 0.4
      ? 1.08
      : props.mode === 'world'
      ? 0.96
      : 0.92

  return (
    <WebGLErrorBoundary>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 2,
        }}
      >
        <Canvas
          shadows
          dpr={quality === 'high' ? [1, 1.5] : [1, 1.2]}
          camera={{ position: [0, 6.2, 22.5], fov: 46, near: 0.2, far: 260 }}
          frameloop={tabHidden ? 'never' : 'always'}
          gl={{
            antialias: quality === 'high',
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: exposure,
          }}
        >
          <SceneContents {...props} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  )
}
