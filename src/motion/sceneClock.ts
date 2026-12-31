import gsap from 'gsap'

export type Active3DMode = 'idle' | 'world' | 'envelope' | 'lantern' | 'countdown' | 'finale'
export type ActiveFireworksMode = 'none' | 'distant' | 'bloom' | 'finale'

export interface MotionClockState {
  scrollProgress: number
  revealStage: number
  envelopeTiltX: number
  envelopeTiltY: number
  envelopeOpeningStep: 0 | 1 | 2 | 3
  lanternCardClose: number
  lanternDip: number
  lanternMorph: number
  lanternFlame: number
  lanternLift: number
  lanternMidnight: number
  fireworksMode: ActiveFireworksMode
}

gsap.ticker.lagSmoothing(0)

export const motionState: MotionClockState = {
  scrollProgress: 0,
  revealStage: 0,
  envelopeTiltX: 0,
  envelopeTiltY: 0,
  envelopeOpeningStep: 0,
  lanternCardClose: 0,
  lanternDip: 0,
  lanternMorph: 0,
  lanternFlame: 0,
  lanternLift: 0,
  lanternMidnight: 0,
  fireworksMode: 'none',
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
  motionState.lanternCardClose = 0
  motionState.lanternDip = 0
  motionState.lanternMorph = 0
  motionState.lanternFlame = 0
  motionState.lanternLift = 0
  motionState.lanternMidnight = 0
  motionState.fireworksMode = 'none'
}
