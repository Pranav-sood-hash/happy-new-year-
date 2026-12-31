import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { APP_CONFIG } from '../config'
import { audioManager } from '../audio/audioManager'
import {
  applyLanternProgress,
  isDebugMorphQuery,
  motionState,
  resetLanternMotion,
} from '../motion/sceneClock'
import { useAppStore } from '../store/useAppStore'
import { MidnightTransition } from './MidnightTransition'

const DEBUG_STEPS = [0, 20, 40, 60, 80, 100]

export function SkyLantern() {
  const setScene = useAppStore((s) => s.setScene)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const tabHidden = useAppStore((s) => s.tabHidden)

  const debugMorph = isDebugMorphQuery()
  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const [showCaption, setShowCaption] = useState(false)
  const [midnightCaption, setMidnightCaption] = useState(0)
  const [debugPct, setDebugPct] = useState(0)
  const [debugPaused, setDebugPaused] = useState(false)
  const [hudStats, setHudStats] = useState(() => ({ ...motionState.morphTelemetry }))

  useEffect(() => {
    resetLanternMotion()
    motionState.debugMorphActive = debugMorph
    motionState.debugMorphPaused = false
    audioManager.setSceneMix('lantern')

    const state = {
      u: 0,
      midnight: 0,
      quiet: 0,
    }

    let lastCaption = false
    let lastMidnightBucket = 0
    let advanced = false

    const syncState = () => {
      applyLanternProgress(state.u, state.midnight)

      const nextCaption =
        !debugMorph && motionState.lanternFlame > 0.25 && state.midnight < 0.35
      if (nextCaption !== lastCaption) {
        lastCaption = nextCaption
        setShowCaption(nextCaption)
      }

      const bucket = state.midnight > 0.85 ? 2 : state.midnight > 0.25 ? 1 : 0
      if (bucket !== lastMidnightBucket) {
        lastMidnightBucket = bucket
        setMidnightCaption(bucket === 1 ? 0.5 : bucket === 2 ? 0.92 : 0)
      }

      if (debugMorph) {
        setDebugPct(Math.round(state.u * 100))
      }

      if (!debugMorph && !advanced && state.quiet > 0.15) {
        advanced = true
        setScene('countdown')
      }
    }

    const tl = gsap.timeline({
      onUpdate: syncState,
      onComplete: () => {
        if (debugMorph) {
          tl.pause(0)
          return
        }
        if (!advanced) {
          advanced = true
          setScene('countdown')
        }
      },
    })
    timelineRef.current = tl

    if (debugMorph) {
      tl.to(state, { u: 1, duration: 4.8, ease: 'none' })
      tl.pause(0)
      setDebugPaused(true)
      motionState.debugMorphPaused = true
      applyLanternProgress(0, 0)
    } else if (reducedMotion) {
      tl.to(state, { u: 1, duration: 3.4, ease: 'power2.inOut' })
        .to(state, { midnight: 1, duration: 1.6, ease: 'power2.inOut' })
        .to(state, { quiet: 1, duration: 0.9 })
    } else {
      tl.to(state, { u: 1, duration: 4.4, ease: 'none' })
        .to(state, { midnight: 1, duration: 2.2, ease: 'power3.inOut' }, '>-0.4')
        .to(state, { quiet: 1, duration: 1.0 })
    }

    if (tabHidden && !debugMorph) {
      tl.pause()
    }

    return () => {
      timelineRef.current = null
      tl.kill()
      motionState.debugMorphActive = false
      resetLanternMotion()
    }
  }, [debugMorph, reducedMotion, setScene])

  useEffect(() => {
    if (!timelineRef.current || debugMorph) return
    if (tabHidden) {
      timelineRef.current.pause()
    } else {
      timelineRef.current.resume()
    }
  }, [debugMorph, tabHidden])

  useEffect(() => {
    if (!debugMorph) return
    const timer = window.setInterval(() => {
      setHudStats({ ...motionState.morphTelemetry })
    }, 100)
    return () => window.clearInterval(timer)
  }, [debugMorph])

  const seekDebugPct = (pct: number) => {
    const clamped = Math.max(0, Math.min(100, pct))
    setDebugPct(clamped)
    setDebugPaused(true)
    motionState.debugMorphPaused = true
    motionState.snapCameraOnce = true
    if (timelineRef.current) {
      timelineRef.current.pause((clamped / 100) * 4.8)
    }
    applyLanternProgress(clamped / 100, 0)
    window.setTimeout(() => setHudStats({ ...motionState.morphTelemetry }), 60)
  }

  const toggleDebugPlay = () => {
    const tl = timelineRef.current
    if (!tl) return
    if (debugPaused) {
      if (tl.progress() >= 0.99) {
        tl.seek(0)
      }
      setDebugPaused(false)
      motionState.debugMorphPaused = false
      tl.play()
    } else {
      setDebugPaused(true)
      motionState.debugMorphPaused = true
      tl.pause()
    }
  }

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
      {debugMorph && (
        <aside
          aria-label="Morph Visibility Debugger"
          style={{
            position: 'fixed',
            top: 8,
            left: '50%',
            transform: 'translate3d(-50%, 0, 0)',
            zIndex: 40,
            width: 'min(94vw, 560px)',
            padding: '8px 12px',
            backgroundColor: 'rgba(5, 6, 12, 0.84)',
            border: '1px solid rgba(232, 201, 138, 0.42)',
            borderRadius: 8,
            color: '#F5E9D3',
            fontFamily: 'system-ui, sans-serif',
            fontSize: 12,
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            pointerEvents: 'auto',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <strong style={{ color: '#E8C98A', letterSpacing: '0.06em' }}>
              MORPH {debugPct}% | CamY {hudStats.cameraY.toFixed(2)} | ObjY {hudStats.objectY.toFixed(2)} | H {hudStats.heightPct.toFixed(1)}%
            </strong>
            <span
              style={{
                padding: '2px 7px',
                borderRadius: 4,
                fontWeight: 600,
                backgroundColor:
                  hudStats.aboveWater && hudStats.inBounds && hudStats.rayClear
                    ? 'rgba(42, 128, 72, 0.42)'
                    : 'rgba(178, 44, 44, 0.56)',
                color: '#FAF4E8',
              }}
            >
              {hudStats.aboveWater ? 'WTR:OK' : 'WTR:FAIL'}{' '}
              {hudStats.inBounds ? 'BOX:OK' : 'BOX:CLIP'}{' '}
              {hudStats.rayClear ? 'RAY:OK' : 'RAY:BLK'}
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              onClick={toggleDebugPlay}
              style={{
                padding: '4px 10px',
                borderRadius: 4,
                border: '1px solid rgba(232, 201, 138, 0.45)',
                background: 'rgba(232, 201, 138, 0.14)',
                color: '#E8C98A',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {debugPaused ? 'Play' : 'Pause'}
            </button>

            <input
              type="range"
              aria-label="Conversion progress"
              min={0}
              max={100}
              step={1}
              value={debugPct}
              onChange={(e) => seekDebugPct(Number(e.target.value))}
              style={{ flex: 1, accentColor: '#E8C98A' }}
            />
          </div>

          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {DEBUG_STEPS.map((pct) => (
              <button
                key={pct}
                type="button"
                onClick={() => seekDebugPct(pct)}
                style={{
                  padding: '3px 8px',
                  borderRadius: 4,
                  border: '1px solid rgba(232, 201, 138, 0.35)',
                  background:
                    debugPct === pct ? 'rgba(232, 201, 138, 0.34)' : 'rgba(255,255,255,0.06)',
                  color: '#F5E9D3',
                  fontSize: 11,
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                {pct}%
              </button>
            ))}
          </div>
        </aside>
      )}

      <p
        style={{
          position: 'absolute',
          bottom: '5%',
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
