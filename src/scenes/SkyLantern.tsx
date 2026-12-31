import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { APP_CONFIG } from '../config'
import { audioManager } from '../audio/audioManager'
import { useAppStore } from '../store/useAppStore'
import { WinterLandscapeSvg } from '../components/WinterLandscapeSvg'
import { MidnightTransition } from './MidnightTransition'

const WinterCanvas3D = lazy(() => import('../components/WinterCanvas3D'))

export function SkyLantern() {
  const setScene = useAppStore((s) => s.setScene)
  const draft = useAppStore((s) => s.draft)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const tabHidden = useAppStore((s) => s.tabHidden)

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  )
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
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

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

  const lanternScale =
    1 - phase.midnight * 0.88 + (reducedMotion ? 0 : phase.swell * 0.14)
  const lanternY = reducedMotion
    ? -phase.rise * 26
    : phase.dip * 10 - phase.rise * 42 - phase.midnight * 26
  const lanternOpacity = Math.max(0, 1 - Math.max(0, (phase.midnight - 0.72) / 0.28))
  const letterFoldOpacity = Math.max(0, 1 - phase.swell * 1.15)
  const lanternBodyOpacity = Math.min(1, phase.swell * 1.2) * lanternOpacity
  const cameraTiltX = reducedMotion ? 0 : phase.dip * 22 * (1 - phase.midnight * 0.6)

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
      <div
        style={{
          position: 'absolute',
          inset: 0,
          opacity: Math.max(0, 1 - phase.midnight * 1.05),
        }}
      >
        <WinterLandscapeSvg
          isMobile={isMobile}
          state={{
            mountains: 1,
            snowPeaks: 1,
            pines: 1,
            lake: 1,
            cabin: 1,
            dock: 1,
            lanternsLit: 1,
            pineSpread: 1,
            zoom: 1.24 - phase.rise * 0.18,
            landscapeSink: phase.rise * 0.7 + phase.midnight * 1.3,
            skyDarken: phase.midnight,
          }}
        />
      </div>

      <Suspense fallback={null}>
        <WinterCanvas3D
          mode={phase.midnight > 0.2 ? 'midnight' : 'lantern'}
          snowIntensity={Math.max(0, 0.35 - phase.midnight * 0.35)}
          waterReflectionIntensity={Math.max(0, 0.55 - phase.rise * 0.55)}
          lanternDensity={phase.swell > 0.3 ? Math.max(0.2, 1 - phase.midnight * 0.65) : 0}
          starBoost={0.35 + phase.midnight * 0.65}
          waterTopOffset={-2.2 - phase.rise * 1.8}
        />
      </Suspense>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'grid',
          placeItems: 'center',
          perspective: 1000,
          zIndex: 7,
          pointerEvents: 'none',
        }}
      >
        <div
          style={{
            position: 'relative',
            transform: `translateY(${lanternY}vh) rotateX(${cameraTiltX}deg) scale(${Math.max(0.08, lanternScale)})`,
            transformStyle: 'preserve-3d',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          {letterFoldOpacity > 0.02 && (
            <div
              style={{
                width: isMobile ? 220 : 280,
                height: isMobile ? 270 : 340,
                position: 'relative',
                opacity: letterFoldOpacity,
                transformStyle: 'preserve-3d',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: 0,
                  height: '34%',
                  backgroundColor: '#F5E9D3',
                  border: '1px solid rgba(107, 74, 53, 0.25)',
                  transformOrigin: 'bottom center',
                  transform: `rotateX(${-phase.fold * 168}deg)`,
                  boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  top: '33%',
                  height: '34%',
                  backgroundColor: '#FAF2E1',
                  border: '1px solid rgba(107, 74, 53, 0.28)',
                  padding: '12px 16px',
                  display: 'grid',
                  placeItems: 'center',
                  textAlign: 'center',
                  overflow: 'hidden',
                }}
              >
                <p
                  style={{
                    margin: 0,
                    fontFamily: 'var(--font-hand-caveat)',
                    fontSize: '1rem',
                    color: '#3A281E',
                    display: '-webkit-box',
                    WebkitLineClamp: 3,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {draft.message}
                </p>
              </div>
              <div
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  height: '34%',
                  backgroundColor: '#EFE0C4',
                  border: '1px solid rgba(107, 74, 53, 0.25)',
                  transformOrigin: 'top center',
                  transform: `rotateX(${phase.fold * 168}deg)`,
                  boxShadow: '0 4px 14px rgba(0,0,0,0.2)',
                }}
              />
            </div>
          )}

          {lanternBodyOpacity > 0.02 && (
            <div
              style={{
                position: 'absolute',
                opacity: lanternBodyOpacity,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  width: 240,
                  height: 290,
                  borderRadius: '50%',
                  background:
                    'radial-gradient(circle, rgba(242, 166, 90, 0.52) 0%, rgba(232, 201, 138, 0.14) 55%, transparent 74%)',
                  filter: 'blur(14px)',
                }}
              />
              <svg width="160" height="225" viewBox="0 0 160 225" style={{ overflow: 'visible' }}>
                <defs>
                  <linearGradient id="hero-lantern-paper" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#D67C3A" />
                    <stop offset="48%" stopColor="#F2A65A" />
                    <stop offset="88%" stopColor="#F8D89E" />
                    <stop offset="100%" stopColor="#FFF4DB" />
                  </linearGradient>
                  <linearGradient id="lantern-trail" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F2A65A" stopOpacity="0.6" />
                    <stop offset="100%" stopColor="#F2A65A" stopOpacity="0" />
                  </linearGradient>
                </defs>
                {phase.rise > 0.05 && (
                  <path
                    d="M66 172 L94 172 L86 245 L74 245 Z"
                    fill="url(#lantern-trail)"
                    opacity={Math.min(0.8, phase.rise)}
                  />
                )}
                <path
                  d="M36 22 C52 6 108 6 124 22 L144 96 L112 168 L48 168 L16 96 Z"
                  fill="url(#hero-lantern-paper)"
                  stroke="#E8C98A"
                  strokeOpacity="0.55"
                  strokeWidth="1.5"
                />
                <line x1="80" y1="10" x2="80" y2="168" stroke="#9E3B32" strokeOpacity="0.22" strokeWidth="1" />
                <line x1="48" y1="15" x2="54" y2="168" stroke="#9E3B32" strokeOpacity="0.16" strokeWidth="1" />
                <line x1="112" y1="15" x2="106" y2="168" stroke="#9E3B32" strokeOpacity="0.16" strokeWidth="1" />
                <ellipse cx="80" cy="168" rx="32" ry="7" fill="#4A2D1D" stroke="#E8C98A" strokeWidth="1.2" />
                <ellipse cx="80" cy="164" rx="11" ry="15" fill="#FFF7E2" />
                <ellipse cx="80" cy="166" rx="6" ry="9" fill="#F2A65A" />
              </svg>
            </div>
          )}
        </div>
      </div>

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
          }}
        >
          {APP_CONFIG.lantern.caption}
        </p>
      )}

      <MidnightTransition progress={phase.midnight} />
    </main>
  )
}
