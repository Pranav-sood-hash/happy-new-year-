import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { APP_CONFIG } from '../config'
import { audioManager } from '../audio/audioManager'
import { useAppStore } from '../store/useAppStore'
import { MidnightTransition } from './MidnightTransition'

const WinterCanvas3D = lazy(() => import('../components/WinterCanvas3D'))

export function SkyLantern() {
  const setScene = useAppStore((s) => s.setScene)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const tabHidden = useAppStore((s) => s.tabHidden)

  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const [phase, setPhase] = useState({
    fold: 0,
    dip: 0,
    swell: 0,
    rise: 0,
    midnight: 0,
    quiet: 0,
  })

  useEffect(() => {
    audioManager.setSceneMix('lantern')
    const state = {
      fold: 0,
      dip: 0,
      swell: 0,
      rise: 0,
      midnight: 0,
      quiet: 0,
    }

    const tl = gsap.timeline({
      onUpdate: () => {
        setPhase({ ...state })
      },
      onComplete: () => {
        setScene('countdown')
      },
    })
    timelineRef.current = tl

    if (reducedMotion) {
      tl.to(state, { fold: 1, swell: 1, duration: 1.2, ease: 'power1.inOut' })
        .to(state, { rise: 0.55, midnight: 1, duration: 2.2, ease: 'power1.inOut' })
        .to(state, { quiet: 1, duration: 1.0 })
    } else {
      tl.to(state, { fold: 1, duration: 1.5, ease: 'power2.inOut' })
        .to(state, { dip: 1, swell: 1, duration: 1.35, ease: 'power2.out' }, '>-0.15')
        .to(state, { rise: 1, duration: 4.1, ease: 'power1.inOut' }, '>-0.1')
        .to(state, { midnight: 1, duration: 2.5, ease: 'power2.inOut' }, '>-1.2')
        .to(state, { quiet: 1, duration: 1.0 })
    }

    if (tabHidden) {
      tl.pause()
    }

    return () => {
      timelineRef.current = null
      tl.kill()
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
        backgroundColor: 'var(--color-black)',
      }}
    >
      <Suspense fallback={null}>
        <WinterCanvas3D
          mode="lantern"
          lanternFold={phase.fold}
          lanternDip={phase.dip}
          lanternSwell={phase.swell}
          lanternRise={phase.rise}
          lanternMidnight={phase.midnight}
        />
      </Suspense>

      {phase.swell > 0.25 && phase.midnight < 0.4 && (
        <p
          style={{
            position: 'absolute',
            bottom: '10%',
            left: '50%',
            transform: 'translateX(-50%)',
            margin: 0,
            zIndex: 9,
            fontFamily: 'var(--font-display)',
            fontStyle: 'italic',
            fontSize: 'clamp(1.05rem, 2.5vw, 1.38rem)',
            letterSpacing: '0.08em',
            color: 'var(--color-gold)',
            opacity: Math.min(1, (phase.swell - 0.25) * 2) * (1 - phase.midnight * 2.5),
            textAlign: 'center',
            width: 'min(86vw, 440px)',
            textShadow: '0 2px 14px rgba(5, 6, 10, 0.9)',
          }}
        >
          {APP_CONFIG.lantern.caption}
        </p>
      )}

      <MidnightTransition progress={phase.midnight} />
    </main>
  )
}
