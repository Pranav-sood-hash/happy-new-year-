import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { APP_CONFIG } from '../config'
import { audioManager } from '../audio/audioManager'
import { motionState, resetLanternMotion } from '../motion/sceneClock'
import { useAppStore } from '../store/useAppStore'
import { MidnightTransition } from './MidnightTransition'

export function SkyLantern() {
  const setScene = useAppStore((s) => s.setScene)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const tabHidden = useAppStore((s) => s.tabHidden)

  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const [showCaption, setShowCaption] = useState(false)
  const [midnightCaption, setMidnightCaption] = useState(0)

  useEffect(() => {
    resetLanternMotion()
    audioManager.setSceneMix('lantern')

    const state = {
      cardClose: 0,
      dip: 0,
      morph: 0,
      flame: 0,
      lift: 0,
      midnight: 0,
      quiet: 0,
    }

    let lastCaption = false
    let lastMidnightBucket = 0
    let advanced = false

    const tl = gsap.timeline({
      onUpdate: () => {
        motionState.lanternCardClose = state.cardClose
        motionState.lanternDip = state.dip
        motionState.lanternMorph = state.morph
        motionState.lanternFlame = state.flame
        motionState.lanternLift = state.lift
        motionState.lanternMidnight = state.midnight

        const nextCaption = state.flame > 0.25 && state.midnight < 0.35
        if (nextCaption !== lastCaption) {
          lastCaption = nextCaption
          setShowCaption(nextCaption)
        }

        const bucket =
          state.midnight > 0.85 ? 2 : state.midnight > 0.25 ? 1 : 0
        if (bucket !== lastMidnightBucket) {
          lastMidnightBucket = bucket
          setMidnightCaption(bucket === 1 ? 0.5 : bucket === 2 ? 0.92 : 0)
        }

        if (!advanced && state.quiet > 0.15) {
          advanced = true
          setScene('countdown')
        }
      },
      onComplete: () => {
        if (!advanced) {
          advanced = true
          setScene('countdown')
        }
      },
    })
    timelineRef.current = tl

    if (reducedMotion) {
      tl.to(state, { cardClose: 1, duration: 0.6, ease: 'power2.inOut' })
        .to(state, { morph: 1, flame: 1, duration: 1.2, ease: 'power2.inOut' })
        .to(state, { lift: 0.55, midnight: 1, duration: 2.0, ease: 'power2.inOut' })
        .to(state, { quiet: 1, duration: 1.0 })
    } else {
      tl.to(state, { cardClose: 1, duration: 0.8, ease: 'power2.inOut' })
        .to(state, { dip: 1, duration: 0.8, ease: 'power2.inOut' })
        .to(state, { morph: 1, duration: 1.2, ease: 'power3.inOut' })
        .to(state, { flame: 1, duration: 0.6, ease: 'expo.out' })
        .to(state, { lift: 1, duration: 2.8, ease: 'power2.inOut' }, '>-0.1')
        .to(state, { midnight: 1, duration: 2.2, ease: 'power3.inOut' }, '>-1.1')
        .to(state, { quiet: 1, duration: 1.0 })
    }

    if (tabHidden) {
      tl.pause()
    }

    return () => {
      timelineRef.current = null
      tl.kill()
      resetLanternMotion()
    }
  }, [reducedMotion, setScene])

  useEffect(() => {
    if (!timelineRef.current) return
    if (tabHidden) {
      timelineRef.current.pause()
    } else {
      timelineRef.current.resume()
    }
  }, [tabHidden])

  return (
    <main
      className="scene-shell"
      data-scene="lantern"
      style={{
        overflow: 'hidden',
        position: 'relative',
        backgroundColor: 'transparent',
      }}
    >
      <p
        style={{
          position: 'absolute',
          bottom: '10%',
          left: '50%',
          transform: `translate3d(-50%, ${showCaption ? 0 : 8}px, 0)`,
          margin: 0,
          zIndex: 9,
          fontFamily: 'var(--font-display)',
          fontStyle: 'italic',
          fontSize: 'clamp(1.05rem, 2.5vw, 1.38rem)',
          letterSpacing: '0.08em',
          color: 'var(--color-gold)',
          opacity: showCaption ? 1 : 0,
          transition:
            'opacity 0.6s cubic-bezier(0.22, 1, 0.36, 1), transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)',
          textAlign: 'center',
          width: 'min(86vw, 440px)',
          textShadow: '0 2px 14px rgba(5, 6, 10, 0.9)',
          pointerEvents: 'none',
        }}
      >
        {APP_CONFIG.lantern.caption}
      </p>

      <MidnightTransition progress={midnightCaption} />
    </main>
  )
}
