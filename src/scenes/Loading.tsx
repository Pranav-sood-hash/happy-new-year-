import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { APP_CONFIG } from '../config'
import { audioManager } from '../audio/audioManager'
import { useAppStore } from '../store/useAppStore'

interface MorphParticle {
  sx: number
  sy: number
  tx: number
  ty: number
  angle: number
  radius: number
  size: number
  alpha: number
  amber: boolean
}

interface DustParticle {
  x: number
  y: number
  depth: 0 | 1 | 2
  r: number
  vx: number
  vy: number
  phase: number
  speed: number
  isStar: boolean
}

const PRELOAD_IMAGE_URLS = [
  '/assets/textures/rock/diff_2k.jpg',
  '/assets/textures/rock/nor_2k.jpg',
  '/assets/textures/rock/rough_2k.jpg',
  '/assets/textures/rock/ao_2k.jpg',
  '/assets/textures/snow/diff_2k.jpg',
  '/assets/textures/snow/nor_2k.jpg',
  '/assets/textures/snow/rough_2k.jpg',
  '/assets/textures/snow/ao_2k.jpg',
  '/assets/textures/wood/diff_2k.jpg',
  '/assets/textures/wood/nor_2k.jpg',
  '/assets/textures/wood/rough_2k.jpg',
  '/assets/textures/wood/ao_2k.jpg',
  '/assets/textures/paper/diff_2k.jpg',
  '/assets/textures/paper/nor_2k.jpg',
  '/assets/textures/paper/rough_2k.jpg',
]

const PRELOAD_BINARY_URLS = [
  '/assets/hdr/golden_hour.hdr',
  '/assets/hdr/night_sky.hdr',
  '/assets/models/lantern.glb',
  '/draco/draco_decoder.wasm',
  '/draco/draco_wasm_wrapper.js',
  '/audio/song.mp3',
]

const sampleGlyphPoints = (
  glyph: string,
  width: number,
  height: number,
  fontSize: number
): Array<{ x: number; y: number }> => {
  const off = document.createElement('canvas')
  off.width = width
  off.height = height
  const ctx = off.getContext('2d')
  if (!ctx) return []
  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#E8C98A'
  ctx.font = `600 ${fontSize}px "Cormorant Garamond", Georgia, serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(glyph, width * 0.5, height * 0.52)
  const img = ctx.getImageData(0, 0, width, height).data
  const points: Array<{ x: number; y: number }> = []
  const step = Math.max(2, Math.floor(width / 58))
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4 + 3
      if (img[idx] > 105) {
        points.push({ x, y })
      }
    }
  }
  return points
}

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

const preloadImageWithTimeout = (url: string, timeoutMs: number): Promise<void> =>
  new Promise((resolve) => {
    const img = new Image()
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      resolve()
    }
    const timer = window.setTimeout(done, timeoutMs)
    img.onload = done
    img.onerror = done
    img.src = url
  })

const preloadFetchWithTimeout = (
  url: string,
  method: 'GET' | 'HEAD',
  timeoutMs: number
): Promise<void> => {
  const ctrl = new AbortController()
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs)
  return fetch(url, { method, cache: 'force-cache', signal: ctrl.signal })
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => window.clearTimeout(timer))
}

export function Loading() {
  const setScene = useAppStore((s) => s.setScene)
  const unlockAudio = useAppStore((s) => s.unlockAudio)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const tabHidden = useAppStore((s) => s.tabHidden)

  const [progress, setProgress] = useState(0)
  const [ready, setReady] = useState(false)
  const [ringFlare, setRingFlare] = useState(false)
  const [exiting, setExiting] = useState(false)
  const [showYear, setShowYear] = useState(reducedMotion)
  const [ringSpinUp, setRingSpinUp] = useState(false)
  const [hold2027, setHold2027] = useState(false)

  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const digitCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const morphProgressRef = useRef(0)
  const assetRatioRef = useRef(0)
  const exitingRef = useRef(false)
  const tabHiddenRef = useRef(tabHidden)
  tabHiddenRef.current = tabHidden
  exitingRef.current = exiting

  useEffect(() => {
    let active = true
    const totalTasks =
      1 + PRELOAD_IMAGE_URLS.length + PRELOAD_BINARY_URLS.length + 1
    let completed = 0

    const markOneDone = () => {
      if (!active) return
      completed += 1
      assetRatioRef.current = Math.min(1, completed / totalTasks)
    }

    const fontPromise =
      document.fonts && document.fonts.ready
        ? document.fonts.ready.catch(() => undefined).finally(markOneDone)
        : Promise.resolve().then(markOneDone)

    const imagePromises = PRELOAD_IMAGE_URLS.map((url) =>
      preloadImageWithTimeout(url, 6000).finally(markOneDone)
    )

    const binaryPromises = PRELOAD_BINARY_URLS.map((url) =>
      preloadFetchWithTimeout(url, 'GET', 7000).finally(markOneDone)
    )

    const audioProbe = preloadFetchWithTimeout('/audio/voice.mp3', 'HEAD', 2500).finally(
      markOneDone
    )

    void Promise.all([fontPromise, ...imagePromises, ...binaryPromises, audioProbe])

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const start = performance.now()
    let raf = 0
    let flared = false
    let spun = false
    let yearShown = reducedMotion
    let held = false
    let maxShown = 0

    const tick = (now: number) => {
      if (tabHiddenRef.current) {
        raf = requestAnimationFrame(tick)
        return
      }
      const elapsed = (now - start) / 1000

      if (!yearShown && elapsed >= 0.5) {
        yearShown = true
        setShowYear(true)
      }
      if (!spun && elapsed >= 0.55) {
        spun = true
        setRingSpinUp(true)
      }

      if (elapsed >= 2.0) {
        const m = Math.min(1, (elapsed - 2.0) / 1.2)
        morphProgressRef.current = m
        if (!flared) {
          flared = true
          setRingFlare(true)
        }
        if (m >= 1 && !held) {
          held = true
          setHold2027(true)
        }
      }

      const timePct = Math.min(100, (elapsed / 3.55) * 100)
      const assetPct = assetRatioRef.current * 100
      const combined = Math.round(Math.min(timePct, assetPct))
      if (combined > maxShown) {
        maxShown = combined
        setProgress(maxShown)
      }

      if (elapsed >= 3.55 && assetRatioRef.current >= 1) {
        setProgress(100)
        setReady(true)
        return
      }
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [reducedMotion])

  useEffect(() => {
    const canvas = bgCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const count = width < 640 ? 96 : 165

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

    const particles: DustParticle[] = Array.from({ length: count }, (_, i) => {
      const depth = (i % 3) as 0 | 1 | 2
      const isStar = i % 4 === 0
      const baseSpeed = depth === 0 ? 0.08 : depth === 1 ? 0.18 : 0.34
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        depth,
        r: isStar
          ? depth === 0
            ? 0.7
            : 1.15
          : depth === 0
          ? 0.9
          : depth === 1
          ? 1.55
          : 2.35,
        vx: (Math.random() - 0.5) * baseSpeed,
        vy: -baseSpeed * (0.4 + Math.random() * 0.7),
        phase: Math.random() * Math.PI * 2,
        speed: 0.015 + Math.random() * 0.025,
        isStar,
      }
    })

    const startTime = performance.now()
    let raf = 0

    const render = (now: number) => {
      if (!tabHiddenRef.current) {
        ctx.clearRect(0, 0, width, height)
        const fade = Math.min(1, (now - startTime) / 500)
        const cx = width * 0.5
        const cy = height * 0.5

        for (const p of particles) {
          if (!reducedMotion) {
            if (exitingRef.current) {
              const dx = p.x - cx
              const dy = p.y - cy
              const len = Math.max(1, Math.hypot(dx, dy))
              const rush = (p.depth + 1) * 6.5
              p.x += (dx / len) * rush
              p.y += (dy / len) * rush
            } else {
              p.x = (p.x + p.vx + width) % width
              p.y = (p.y + p.vy + height) % height
              p.phase += p.speed
            }
          }

          const twinkle = reducedMotion
            ? 0.7
            : 0.36 + 0.64 * (0.5 + 0.5 * Math.sin(p.phase))
          const depthAlpha = p.depth === 0 ? 0.42 : p.depth === 1 ? 0.68 : 0.88
          const alpha = twinkle * depthAlpha * fade

          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          if (p.isStar) {
            ctx.fillStyle = `rgba(245, 233, 211, ${alpha * 0.85})`
          } else {
            ctx.fillStyle =
              p.depth === 2
                ? `rgba(242, 166, 90, ${alpha})`
                : `rgba(232, 201, 138, ${alpha})`
          }
          ctx.fill()
        }
      }
      raf = requestAnimationFrame(render)
    }

    raf = requestAnimationFrame(render)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [reducedMotion])

  useEffect(() => {
    const canvas = digitCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let disposed = false
    let raf = 0
    const logicalW = 114
    const logicalH = 152
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    canvas.width = Math.floor(logicalW * dpr)
    canvas.height = Math.floor(logicalH * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const buildParticles = (): MorphParticle[] => {
      const sixPts = sampleGlyphPoints('6', logicalW, logicalH, 152)
      const sevenPts = sampleGlyphPoints('7', logicalW, logicalH, 152)
      const total = Math.max(sixPts.length, sevenPts.length, 1)
      const result: MorphParticle[] = []
      for (let i = 0; i < total; i += 1) {
        const s =
          sixPts[i % Math.max(1, sixPts.length)] || {
            x: logicalW / 2,
            y: logicalH / 2,
          }
        const t =
          sevenPts[i % Math.max(1, sevenPts.length)] || {
            x: logicalW / 2,
            y: logicalH / 2,
          }
        result.push({
          sx: s.x,
          sy: s.y,
          tx: t.x,
          ty: t.y,
          angle: Math.random() * Math.PI * 2,
          radius: 12 + Math.random() * 28,
          size: 1.1 + Math.random() * 1.15,
          alpha: 0.68 + Math.random() * 0.32,
          amber: i % 3 === 0,
        })
      }
      return result
    }

    let morphParticles = buildParticles()
    if (document.fonts && document.fonts.ready) {
      void document.fonts.ready.then(() => {
        if (!disposed) {
          morphParticles = buildParticles()
        }
      })
    }

    const drawMetallicGlyph = (glyph: string, alpha: number) => {
      ctx.save()
      ctx.globalAlpha = alpha
      const grad = ctx.createLinearGradient(0, 22, 0, logicalH - 22)
      grad.addColorStop(0, '#FFF4DC')
      grad.addColorStop(0.42, '#E8C98A')
      grad.addColorStop(0.74, '#B98A42')
      grad.addColorStop(1, '#F5D59B')
      ctx.fillStyle = grad
      ctx.shadowColor = 'rgba(242, 166, 90, 0.5)'
      ctx.shadowBlur = 18
      ctx.font = '600 152px "Cormorant Garamond", Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(glyph, logicalW * 0.5, logicalH * 0.52)
      ctx.restore()
    }

    const render = () => {
      if (!tabHiddenRef.current) {
        ctx.clearRect(0, 0, logicalW, logicalH)
        const m = morphProgressRef.current

        if (reducedMotion) {
          if (m <= 0) {
            drawMetallicGlyph('6', 1)
          } else if (m >= 1) {
            drawMetallicGlyph('7', 1)
          } else {
            drawMetallicGlyph('6', 1 - m)
            drawMetallicGlyph('7', m)
          }
        } else if (m <= 0.01) {
          drawMetallicGlyph('6', 1)
        } else if (m >= 1) {
          drawMetallicGlyph('7', 1)
        } else {
          const eased = easeInOutCubic(m)
          const swirlBell = Math.sin(m * Math.PI)
          if (m > 0.76) {
            drawMetallicGlyph('7', (m - 0.76) / 0.24)
          }
          for (const p of morphParticles) {
            const swirl = p.angle + m * Math.PI * 2.4
            const dx = Math.cos(swirl) * p.radius * swirlBell
            const dy = Math.sin(swirl) * p.radius * swirlBell - swirlBell * 9
            const x = p.sx + (p.tx - p.sx) * eased + dx
            const y = p.sy + (p.ty - p.sy) * eased + dy
            const fadeOut = m > 0.85 ? 1 - (m - 0.85) / 0.15 : 1
            ctx.beginPath()
            ctx.arc(x, y, p.size, 0, Math.PI * 2)
            ctx.fillStyle = p.amber
              ? `rgba(242, 166, 90, ${p.alpha * fadeOut})`
              : `rgba(245, 224, 174, ${p.alpha * fadeOut})`
            ctx.fill()
          }
        }
      }
      raf = requestAnimationFrame(render)
    }

    raf = requestAnimationFrame(render)
    return () => {
      disposed = true
      cancelAnimationFrame(raf)
    }
  }, [reducedMotion])

  const handleBegin = async () => {
    if (exiting || !ready) return
    setExiting(true)
    await unlockAudio()
    audioManager.playChime(1.08)
    window.setTimeout(
      () => {
        setScene('world')
      },
      reducedMotion ? 160 : 380
    )
  }

  return (
    <main
      className="scene-shell"
      data-scene="loading"
      style={{
        overflow: 'hidden',
        display: 'grid',
        placeItems: 'center',
        backgroundColor: 'var(--color-black)',
        backgroundImage:
          'radial-gradient(ellipse at 50% 42%, #0B1026 0%, #070A17 55%, #05060A 100%)',
      }}
    >
      <canvas
        ref={bgCanvasRef}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
        }}
      />

      <motion.div
        initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.94 }}
        animate={{
          opacity: exiting ? 0 : 1,
          scale: reducedMotion ? 1 : exiting ? 1.18 : ringSpinUp ? 1.06 : 0.97,
        }}
        transition={{
          opacity: { duration: exiting ? 0.65 : 0.6 },
          scale: { duration: exiting ? 0.78 : 3.4, ease: 'easeOut' },
        }}
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          width: 'min(92vw, 560px)',
          padding: '24px 16px',
          textAlign: 'center',
        }}
      >
        <p
          style={{
            margin: '0 0 18px',
            fontSize: '0.82rem',
            letterSpacing: '0.28em',
            textTransform: 'uppercase',
            color: 'var(--color-gold)',
            opacity: showYear ? 0.85 : 0,
            transition: 'opacity 0.7s ease',
          }}
        >
          {APP_CONFIG.loading.eyebrow}
        </p>

        <div
          style={{
            position: 'relative',
            display: 'grid',
            placeItems: 'center',
            width: 'min(84vw, 440px)',
            height: 'min(54vw, 255px)',
            perspective: 920,
          }}
        >
          <motion.div
            aria-hidden="true"
            animate={{
              scale: exiting ? 7.8 : ringFlare ? [1, 1.18, 1.02] : 1,
              opacity: exiting ? 0 : showYear ? 1 : 0,
            }}
            transition={{
              scale: {
                duration: exiting ? 0.82 : 0.9,
                ease: [0.22, 1, 0.36, 1],
              },
              opacity: { duration: exiting ? 0.65 : 0.8 },
            }}
            style={{
              position: 'absolute',
              inset: 0,
              display: 'grid',
              placeItems: 'center',
              pointerEvents: 'none',
            }}
          >
            <div
              style={{
                width: '100%',
                height: '100%',
                transform: 'rotateX(70deg) rotateZ(-14deg)',
                transformStyle: 'preserve-3d',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <motion.svg
                viewBox="0 0 340 340"
                width="100%"
                height="100%"
                animate={
                  reducedMotion
                    ? undefined
                    : { rotate: ringSpinUp ? 360 : 40 }
                }
                transition={
                  reducedMotion
                    ? undefined
                    : {
                        repeat: Infinity,
                        duration: exiting ? 2.4 : 11,
                        ease: 'linear',
                      }
                }
                style={{ overflow: 'visible' }}
              >
                <defs>
                  <linearGradient id="ring-trail-a" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#FFF4DC" stopOpacity="0.98" />
                    <stop offset="38%" stopColor="#F2A65A" stopOpacity="0.72" />
                    <stop offset="75%" stopColor="#E8C98A" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="#E8C98A" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="ring-trail-b" x1="100%" y1="100%" x2="0%" y2="0%">
                    <stop offset="0%" stopColor="#FFE1A3" stopOpacity="0.9" />
                    <stop offset="50%" stopColor="#E8C98A" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#E8C98A" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <circle
                  cx="170"
                  cy="170"
                  r="146"
                  fill="none"
                  stroke="url(#ring-trail-a)"
                  strokeWidth={ringFlare ? 4.2 : 2.6}
                  strokeLinecap="round"
                  strokeDasharray="280 56 80 44"
                />
                <circle
                  cx="170"
                  cy="170"
                  r="134"
                  fill="none"
                  stroke="url(#ring-trail-b)"
                  strokeWidth="1.4"
                  strokeDasharray="160 120 40 90"
                />
                <circle
                  cx="170"
                  cy="170"
                  r="122"
                  fill="none"
                  stroke="rgba(232, 201, 138, 0.2)"
                  strokeWidth="1"
                  strokeDasharray="8 18"
                />
                <circle cx="316" cy="170" r="4.6" fill="#FFF4DC" />
                <circle cx="316" cy="170" r="10" fill="#F2A65A" opacity="0.36" />
                <circle cx="24" cy="170" r="3" fill="#F2A65A" />
                <circle cx="170" cy="24" r="2.6" fill="#E8C98A" />
                <circle cx="272" cy="68" r="2.2" fill="#FFF4DC" />
                <circle cx="68" cy="272" r="2.1" fill="#F2A65A" />
              </motion.svg>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: showYear ? 1 : 0, y: showYear ? 0 : 8 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            aria-label={hold2027 || ready ? '2027' : '2026 transforming into 2027'}
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(4.4rem, 15vw, 7.8rem)',
              fontWeight: 600,
              lineHeight: 1,
              letterSpacing: '0.02em',
              filter: 'drop-shadow(0 0 22px rgba(242, 166, 90, 0.35))',
            }}
          >
            <span
              style={{
                background:
                  'linear-gradient(180deg, #FFF4DC 0%, #E8C98A 42%, #B98A42 74%, #F5D59B 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
              }}
            >
              202
            </span>
            <span
              style={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '0.75em',
                height: '1em',
              }}
            >
              <canvas
                ref={digitCanvasRef}
                aria-hidden="true"
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'block',
                }}
              />
            </span>
          </motion.div>
        </div>

        <div
          style={{
            width: 'min(280px, 76vw)',
            minHeight: 92,
            marginTop: 22,
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <AnimatePresence mode="wait">
            {!ready ? (
              <motion.div
                key="loading-bar-state"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.35 }}
                style={{ width: '100%' }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 9,
                    color: 'var(--color-cream-muted)',
                  }}
                >
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                      fontFamily: 'var(--font-hand-caveat)',
                      fontSize: '1.35rem',
                      color: 'var(--color-cream)',
                    }}
                  >
                    <span>Loading...</span>
                    <svg
                      width="13"
                      height="13"
                      viewBox="0 0 24 24"
                      fill="#9E3B32"
                      aria-hidden="true"
                    >
                      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
                    </svg>
                  </span>
                  <span
                    style={{
                      fontFamily: 'var(--font-display)',
                      fontSize: '0.92rem',
                      letterSpacing: '0.12em',
                      fontVariantNumeric: 'tabular-nums',
                      color: 'var(--color-gold)',
                    }}
                  >
                    {progress}%
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                  style={{
                    position: 'relative',
                    width: '100%',
                    height: 2,
                    backgroundColor: 'rgba(232, 201, 138, 0.16)',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      transformOrigin: 'left center',
                      transform: `scaleX(${progress / 100})`,
                      background:
                        'linear-gradient(90deg, rgba(232,201,138,0.45) 0%, #E8C98A 65%, #FFF4DC 100%)',
                      transition: 'transform 0.14s cubic-bezier(0.22, 1, 0.36, 1)',
                      willChange: 'transform',
                    }}
                  />
                  {progress > 0 && (
                    <div
                      aria-hidden="true"
                      style={{
                        position: 'absolute',
                        inset: 0,
                        transform: `translate3d(${progress - 100}%, 0, 0)`,
                        transition: 'transform 0.14s cubic-bezier(0.22, 1, 0.36, 1)',
                        willChange: 'transform',
                        pointerEvents: 'none',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          right: -3.5,
                          top: '50%',
                          marginTop: -3.5,
                          width: 7,
                          height: 7,
                          borderRadius: '50%',
                          backgroundColor: '#FFF5DC',
                          boxShadow:
                            '0 0 10px 3px rgba(242, 166, 90, 0.9), 0 0 18px 6px rgba(232, 201, 138, 0.45)',
                        }}
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            ) : (
              <motion.button
                key="begin-btn-state"
                type="button"
                className="btn-gold btn-gold-primary"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => void handleBegin()}
              >
                {APP_CONFIG.loading.beginLabel}
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </main>
  )
}
