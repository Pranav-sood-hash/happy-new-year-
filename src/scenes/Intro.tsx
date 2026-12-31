import { useCallback, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { APP_CONFIG } from '../config'
import { audioManager } from '../audio/audioManager'
import { useAppStore } from '../store/useAppStore'
import { assetPreloader } from '../utils/assetPreloader'

interface IntroStar {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  phase: number
  gold: boolean
}

export function Intro() {
  const setScene = useAppStore((s) => s.setScene)
  const unlockContextOnly = useAppStore((s) => s.unlockContextOnly)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const tabHidden = useAppStore((s) => s.tabHidden)

  const [stage, setStage] = useState<'gate' | 'playing' | 'finishing'>('gate')
  const [showSkip, setShowSkip] = useState(false)
  const [isPortraitPhone, setIsPortraitPhone] = useState(() =>
    typeof window !== 'undefined'
      ? window.innerWidth < window.innerHeight && window.innerWidth < 768
      : false
  )

  const starCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const snapshotCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const videoRef = useRef<HTMLVideoElement | null>(null)
  const bgVideoRef = useRef<HTMLVideoElement | null>(null)
  const stallTimerRef = useRef<number | null>(null)
  const lastTimeRef = useRef(0)
  const songStartedRef = useRef(false)
  const finishedRef = useRef(false)
  const stageRef = useRef(stage)
  const tabHiddenRef = useRef(tabHidden)

  stageRef.current = stage
  tabHiddenRef.current = tabHidden

  useEffect(() => {
    const updateOrientation = () => {
      setIsPortraitPhone(
        window.innerWidth < window.innerHeight && window.innerWidth < 768
      )
    }
    window.addEventListener('resize', updateOrientation)
    return () => window.removeEventListener('resize', updateOrientation)
  }, [])

  const clearStallTimer = useCallback(() => {
    if (stallTimerRef.current !== null) {
      window.clearTimeout(stallTimerRef.current)
      stallTimerRef.current = null
    }
  }, [])

  const unloadVideos = useCallback(() => {
    ;[videoRef.current, bgVideoRef.current].forEach((el) => {
      if (!el) return
      try {
        el.pause()
        el.removeAttribute('src')
        el.load()
      } catch {
        return
      }
    })
  }, [])

  const captureLastFrame = useCallback(() => {
    const video = videoRef.current
    const snap = snapshotCanvasRef.current
    if (!video || !snap || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      return
    }
    const w = window.innerWidth
    const h = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    snap.width = Math.floor(w * dpr)
    snap.height = Math.floor(h * dpr)
    const ctx = snap.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const vw = video.videoWidth
    const vh = video.videoHeight

    try {
      if (isPortraitPhone) {
        const coverScale = Math.max(w / vw, h / vh)
        const cw = vw * coverScale
        const ch = vh * coverScale
        ctx.save()
        ctx.filter = 'blur(20px) brightness(0.42)'
        ctx.drawImage(video, (w - cw) * 0.5, (h - ch) * 0.5, cw, ch)
        ctx.restore()

        const containScale = Math.min(w / vw, h / vh)
        const dw = vw * containScale
        const dh = vh * containScale
        ctx.drawImage(video, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh)
      } else {
        const scale = Math.max(w / vw, h / vh)
        const dw = vw * scale
        const dh = vh * scale
        ctx.drawImage(video, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh)
      }
    } catch {
      ctx.clearRect(0, 0, w, h)
    }
  }, [isPortraitPhone])

  const finishToLoading = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    clearStallTimer()
    if (!songStartedRef.current) {
      songStartedRef.current = true
      void audioManager.startSongWithCrossfade(2000)
    }
    captureLastFrame()
    setStage('finishing')
    unloadVideos()
    window.setTimeout(() => {
      setScene('loading')
    }, 60)
  }, [captureLastFrame, clearStallTimer, setScene, unloadVideos])

  const armStallTimer = useCallback(() => {
    clearStallTimer()
    stallTimerRef.current = window.setTimeout(() => {
      finishToLoading()
    }, 5000)
  }, [clearStallTimer, finishToLoading])

  const handleOpenTap = useCallback(async () => {
    if (stageRef.current !== 'gate') return
    await unlockContextOnly()
    assetPreloader.start()
    setStage('playing')
  }, [unlockContextOnly])

  useEffect(() => {
    if (stage !== 'gate') return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        void handleOpenTap()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleOpenTap, stage])

  useEffect(() => {
    if (stage !== 'playing') return
    const skipTimer = window.setTimeout(() => setShowSkip(true), 2000)
    armStallTimer()

    const video = videoRef.current
    const bgVideo = bgVideoRef.current
    if (video) {
      video.volume = 1
      video.muted = false
      void video.play().catch(() => {
        finishToLoading()
      })
    }
    if (bgVideo) {
      bgVideo.muted = true
      void bgVideo.play().catch(() => {})
    }

    return () => {
      window.clearTimeout(skipTimer)
      clearStallTimer()
    }
  }, [armStallTimer, clearStallTimer, finishToLoading, stage])

  useEffect(() => {
    if (stage !== 'playing') return
    const video = videoRef.current
    const bgVideo = bgVideoRef.current
    if (!video) return
    if (tabHidden) {
      if (!video.paused) video.pause()
      if (bgVideo && !bgVideo.paused) bgVideo.pause()
      clearStallTimer()
    } else if (video.paused && !finishedRef.current) {
      void video.play().catch(() => {})
      if (bgVideo) void bgVideo.play().catch(() => {})
      armStallTimer()
    }
  }, [armStallTimer, clearStallTimer, stage, tabHidden])

  useEffect(() => {
    return () => {
      clearStallTimer()
      unloadVideos()
    }
  }, [clearStallTimer, unloadVideos])

  useEffect(() => {
    const canvas = starCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const count = width < 640 ? 90 : 150

    const resize = () => {
      width = window.innerWidth
      height = window.innerHeight
      canvas.width = Math.floor(width * dpr)
      canvas.height = Math.floor(height * dpr)
      canvas.style.width = `${width}px`
      canvas.style.height = `${height}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const stars: IntroStar[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: i % 5 === 0 ? 1.8 : 0.8 + Math.random() * 1.1,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.08 - Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2,
      gold: i % 2 === 0,
    }))

    let raf = 0
    const draw = () => {
      if (!tabHiddenRef.current) {
        const showParticles = stageRef.current !== 'playing'
        ctx.clearRect(0, 0, width, height)
        if (showParticles) {
          const isBurst = stageRef.current === 'finishing'
          for (const s of stars) {
            if (!reducedMotion) {
              s.x = (s.x + s.vx * (isBurst ? 3.2 : 1) + width) % width
              s.y = (s.y + s.vy * (isBurst ? 4.2 : 1) + height) % height
              s.phase += 0.025
            }
            const twinkle = reducedMotion
              ? 0.72
              : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(s.phase))
            ctx.beginPath()
            ctx.arc(s.x, s.y, isBurst && s.gold ? s.r * 1.35 : s.r, 0, Math.PI * 2)
            ctx.fillStyle = s.gold
              ? `rgba(232, 201, 138, ${twinkle * (isBurst ? 0.92 : 0.72)})`
              : `rgba(245, 233, 211, ${twinkle * 0.58})`
            ctx.fill()
          }
        }
      }
      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [reducedMotion])

  const handleTimeUpdate = () => {
    const video = videoRef.current
    if (!video || finishedRef.current) return
    if (video.currentTime > lastTimeRef.current + 0.02) {
      lastTimeRef.current = video.currentTime
      armStallTimer()
    }
    const bgVideo = bgVideoRef.current
    if (bgVideo && Math.abs(bgVideo.currentTime - video.currentTime) > 0.25) {
      bgVideo.currentTime = video.currentTime
    }
    const remaining = video.duration - video.currentTime
    if (Number.isFinite(video.duration) && video.duration > 2.2 && remaining <= 1.8) {
      if (!songStartedRef.current) {
        songStartedRef.current = true
        void audioManager.startSongWithCrossfade(2000)
      }
      video.volume = Math.max(0, Math.min(1, remaining / 1.8))
    }
  }

  return (
    <main
      className="scene-shell"
      data-scene="intro"
      style={{
        overflow: 'hidden',
        position: 'relative',
        display: 'grid',
        placeItems: 'center',
        backgroundColor: 'var(--color-black)',
        backgroundImage:
          'radial-gradient(ellipse at 50% 45%, #0B1026 0%, #070A17 55%, #05060A 100%)',
      }}
    >
      <canvas
        ref={snapshotCanvasRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 1,
          opacity: stage === 'finishing' ? 1 : 0,
        }}
      />

      <canvas
        ref={starCanvasRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          zIndex: 3,
        }}
      />

      {stage === 'gate' && (
        <motion.section
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
          style={{
            position: 'relative',
            zIndex: 6,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 24,
            padding: '24px 20px',
            textAlign: 'center',
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: '0.82rem',
              letterSpacing: '0.28em',
              textTransform: 'uppercase',
              color: 'var(--color-gold)',
            }}
          >
            {APP_CONFIG.intro.eyebrow}
          </p>

          <button
            type="button"
            onClick={() => void handleOpenTap()}
            aria-label={APP_CONFIG.intro.buttonLabel}
            style={{
              position: 'relative',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 20,
              background: 'transparent',
              border: 'none',
              padding: 12,
            }}
          >
            <motion.span
              aria-hidden="true"
              animate={
                reducedMotion
                  ? undefined
                  : {
                      scale: [1, 1.06, 1],
                      boxShadow: [
                        '0 0 24px rgba(242, 166, 90, 0.38)',
                        '0 0 42px rgba(232, 201, 138, 0.68)',
                        '0 0 24px rgba(242, 166, 90, 0.38)',
                      ],
                    }
              }
              transition={{ repeat: Infinity, duration: 2.8, ease: 'easeInOut' }}
              style={{
                width: 96,
                height: 96,
                borderRadius: '50%',
                display: 'grid',
                placeItems: 'center',
                background:
                  'radial-gradient(circle at 34% 30%, #B9493F 0%, #9E3B32 58%, #6D231C 100%)',
                border: '2px solid rgba(232, 201, 138, 0.62)',
                boxShadow: '0 0 28px rgba(242, 166, 90, 0.45)',
              }}
            >
              <span
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: '50%',
                  border: '1px solid rgba(232, 201, 138, 0.46)',
                  display: 'grid',
                  placeItems: 'center',
                  fontFamily: 'var(--font-display)',
                  fontSize: '1.55rem',
                  fontWeight: 600,
                  letterSpacing: '0.06em',
                  color: 'var(--color-gold)',
                }}
              >
                27
              </span>
            </motion.span>

            <span
              className="btn-gold"
              style={{
                pointerEvents: 'none',
              }}
            >
              {APP_CONFIG.intro.buttonLabel}
            </span>
          </button>
        </motion.section>
      )}

      {stage === 'playing' && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            zIndex: 4,
            backgroundColor: '#05060A',
            overflow: 'hidden',
          }}
        >
          {isPortraitPhone && (
            <video
              ref={bgVideoRef}
              src="/video/intro.mp4"
              muted
              playsInline
              preload="auto"
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                filter: 'blur(22px) brightness(0.42)',
                transform: 'scale(1.08)',
                pointerEvents: 'none',
              }}
            />
          )}

          <video
            ref={videoRef}
            src="/video/intro.mp4"
            playsInline
            preload="auto"
            onTimeUpdate={handleTimeUpdate}
            onWaiting={armStallTimer}
            onStalled={armStallTimer}
            onPlaying={armStallTimer}
            onEnded={finishToLoading}
            onError={finishToLoading}
            style={{
              position: 'relative',
              zIndex: 2,
              width: '100%',
              height: '100%',
              objectFit: isPortraitPhone ? 'contain' : 'cover',
              display: 'block',
            }}
          />

          {showSkip && (
            <motion.button
              type="button"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 0.9, y: 0 }}
              transition={{ duration: 0.45 }}
              onClick={finishToLoading}
              style={{
                position: 'fixed',
                right: 20,
                bottom: 24,
                zIndex: 8,
                padding: '8px 18px',
                backgroundColor: 'rgba(5, 6, 10, 0.74)',
                border: '1px solid var(--color-gold-hairline)',
                borderRadius: 'var(--radius-sm)',
                color: 'var(--color-gold)',
                fontFamily: 'var(--font-display)',
                fontSize: '0.88rem',
                letterSpacing: '0.16em',
                textTransform: 'uppercase',
              }}
            >
              {APP_CONFIG.intro.skipLabel}
            </motion.button>
          )}
        </div>
      )}
    </main>
  )
}
