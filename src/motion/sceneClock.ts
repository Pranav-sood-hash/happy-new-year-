import gsap from 'gsap'
import * as THREE from 'three'

export type Active3DMode = 'idle' | 'world' | 'envelope' | 'lantern' | 'countdown' | 'finale'
export type ActiveFireworksMode = 'none' | 'distant' | 'bloom' | 'finale'

export interface MorphCheckTelemetry {
  progress: number
  cameraY: number
  objectY: number
  heightPct: number
  widthPct: number
  aboveWater: boolean
  inBounds: boolean
  centered: boolean
  rayClear: boolean
  blockerName: string
  minX: number
  maxX: number
  minY: number
  maxY: number
  failureCount: number
  lastFailure: string
}

export interface MotionClockState {
  scrollProgress: number
  revealStage: number
  envelopeTiltX: number
  envelopeTiltY: number
  envelopeOpeningStep: 0 | 1 | 2 | 3
  lanternProgress: number
  lanternCardClose: number
  lanternDip: number
  lanternMorph: number
  lanternFlame: number
  lanternLift: number
  lanternMidnight: number
  debugMorphActive: boolean
  debugMorphPaused: boolean
  snapCameraOnce: boolean
  fireworksMode: ActiveFireworksMode
  morphTelemetry: MorphCheckTelemetry
}

export const WATER_SURFACE_Y = 0
export const MIN_CAMERA_WATER_CLEARANCE = 1.2

gsap.ticker.lagSmoothing(0)

export const isDebugMorphQuery = (): boolean => {
  if (typeof window === 'undefined') return false
  return new URLSearchParams(window.location.search).get('debug') === 'morph'
}

export const motionState: MotionClockState = {
  scrollProgress: 0,
  revealStage: 0,
  envelopeTiltX: 0,
  envelopeTiltY: 0,
  envelopeOpeningStep: 0,
  lanternProgress: 0,
  lanternCardClose: 0,
  lanternDip: 0,
  lanternMorph: 0,
  lanternFlame: 0,
  lanternLift: 0,
  lanternMidnight: 0,
  debugMorphActive: isDebugMorphQuery(),
  debugMorphPaused: false,
  snapCameraOnce: false,
  fireworksMode: 'none',
  morphTelemetry: {
    progress: 0,
    cameraY: 4.9,
    objectY: 5.4,
    heightPct: 45,
    widthPct: 50,
    aboveWater: true,
    inBounds: true,
    centered: true,
    rayClear: true,
    blockerName: '',
    minX: -0.3,
    maxX: 0.3,
    minY: -0.45,
    maxY: 0.45,
    failureCount: 0,
    lastFailure: '',
  },
}

export const applyLanternProgress = (u: number, midnight = 0): void => {
  const c = THREE.MathUtils.clamp(u, 0, 1)
  motionState.lanternProgress = c
  motionState.lanternCardClose = THREE.MathUtils.clamp(c / 0.16, 0, 1)
  motionState.lanternDip = 0
  motionState.lanternMorph = THREE.MathUtils.smoothstep(c, 0.22, 0.72)
  motionState.lanternFlame = THREE.MathUtils.smoothstep(c, 0.72, 0.86)
  motionState.lanternLift = THREE.MathUtils.smoothstep(c, 0.86, 1.0)
  motionState.lanternMidnight = THREE.MathUtils.clamp(midnight, 0, 1)
}

export interface ConversionKinematics {
  u: number
  cardClose: number
  preLift: number
  morph: number
  flame: number
  lift: number
  midnight: number
  objY: number
  objZ: number
  lookY: number
  heroRotY: number
  orbitAngle: number
  dist: number
  camX: number
  camY: number
  camZ: number
}

export const computeConversionKinematics = (
  aspect: number,
  fovDeg: number,
  reducedMotion: boolean
): ConversionKinematics => {
  const u = THREE.MathUtils.clamp(motionState.lanternProgress, 0, 1)
  const cardClose = THREE.MathUtils.clamp(u / 0.16, 0, 1)
  const preLift = THREE.MathUtils.smoothstep(u, 0.0, 0.22)
  const morph = THREE.MathUtils.smoothstep(u, 0.22, 0.72)
  const flame = THREE.MathUtils.smoothstep(u, 0.72, 0.86)
  const lift = THREE.MathUtils.smoothstep(u, 0.86, 1.0)
  const midnight = THREE.MathUtils.clamp(motionState.lanternMidnight, 0, 1)

  const bounce = lift > 0 ? Math.sin(Math.min(1, lift) * Math.PI) * 0.25 : 0
  const objY = 5.4 + preLift * 2.8 + lift * 9.5 + bounce + midnight * 9.5
  const objZ = 4.6 - lift * 2.4 - midnight * 2.0

  const isNarrow = aspect < 0.85
  const prepTurnWeight =
    THREE.MathUtils.smoothstep(u, 0.04, 0.18) * (1 - THREE.MathUtils.smoothstep(u, 0.26, 0.45))
  const heroRotY = isNarrow ? -0.92 * prepTurnWeight : 0

  const maxOrbit = isNarrow ? THREE.MathUtils.degToRad(1.2) : THREE.MathUtils.degToRad(15)
  const orbitAngle = reducedMotion ? 0 : Math.sin(u * Math.PI) * maxOrbit

  const cardTop =
    cardClose < 0.96 ? THREE.MathUtils.lerp(1.22, 0, Math.min(1, cardClose * 1.45)) + 0.925 : 1.1
  const envTop = Math.max(1.1, cardTop)
  const objHeight = THREE.MathUtils.lerp(
    envTop + 1.1,
    1.9,
    THREE.MathUtils.smoothstep(morph, 0, 0.5)
  )
  const centerShift = morph < 0.35 ? ((envTop - 1.1) * 0.5) * (1 - morph / 0.35) : 0
  const lookY = objY + centerShift

  let localHalfW = 1.65
  let localHalfD = 0.18
  if (morph <= 0.45) {
    const mu = THREE.MathUtils.smoothstep(morph / 0.45, 0, 1)
    localHalfW = THREE.MathUtils.lerp(1.65, 0.62, mu)
    localHalfD = THREE.MathUtils.lerp(0.18, 0.68, mu)
  } else {
    const mv = THREE.MathUtils.smoothstep((morph - 0.45) / 0.55, 0, 1)
    localHalfW = THREE.MathUtils.lerp(0.62, 0.955, mv)
    localHalfD = THREE.MathUtils.lerp(0.68, 0.955, mv)
  }

  const viewYaw = Math.abs(orbitAngle - heroRotY)
  const projHalfW = localHalfW * Math.cos(viewYaw) + localHalfD * Math.sin(viewYaw)
  const projHalfD = localHalfW * Math.sin(viewYaw) + localHalfD * Math.cos(viewYaw)

  const tanHalfFov = Math.tan(THREE.MathUtils.degToRad(fovDeg) * 0.5)
  const targetHFrac = isNarrow ? 0.44 : 0.46
  const distForH = objHeight / (2 * tanHalfFov * targetHFrac) + projHalfD * 0.52
  const widthBudget = isNarrow ? 0.935 : 0.9
  const distForW =
    (projHalfW * 2) / (2 * tanHalfFov * Math.max(aspect, 0.25) * widthBudget) + projHalfD * 0.91
  const dist = Math.max(distForH, distForW) + midnight * 1.4

  const camX = Math.sin(orbitAngle) * dist
  const camZ = objZ + Math.cos(orbitAngle) * dist
  const camY = Math.max(WATER_SURFACE_Y + MIN_CAMERA_WATER_CLEARANCE, lookY - dist * 0.13)

  return {
    u,
    cardClose,
    preLift,
    morph,
    flame,
    lift,
    midnight,
    objY,
    objZ,
    lookY,
    heroRotY,
    orbitAngle,
    dist,
    camX,
    camY,
    camZ,
  }
}

export const resetWorldMotion = (reducedMotion: boolean): void => {
  motionState.scrollProgress = 0
  motionState.revealStage = reducedMotion ? 6 : 0
  motionState.fireworksMode = reducedMotion ? 'distant' : 'none'
}

export const resetEnvelopeMotion = (): void => {
  motionState.envelopeTiltX = 0
  motionState.envelopeTiltY = 0
  motionState.envelopeOpeningStep = 0
  motionState.fireworksMode = 'none'
}

export const resetLanternMotion = (): void => {
  applyLanternProgress(0, 0)
  motionState.snapCameraOnce = false
  motionState.fireworksMode = 'none'
  motionState.morphTelemetry.failureCount = 0
  motionState.morphTelemetry.lastFailure = ''
}
