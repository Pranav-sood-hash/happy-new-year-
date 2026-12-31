import { useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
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

interface SkyParticle {
  x: number
  y: number
  r: number
  vx: number
  vy: number
  phase: number
  speed: number
  gold: boolean
}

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
  ctx.font = `500 ${fontSize}px "Cormorant Garamond", Georgia, serif`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(glyph, width * 0.5, height * 0.54)
  const img = ctx.getImageData(0, 0, width, height).data
  const points: Array<{ x: number; y: number }> = []
  const step = Math.max(2, Math.floor(width / 56))
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const idx = (y * width + x) * 4 + 3
      if (img[idx] > 110) {
        points.push({ x, y })
      }
    }
  }
  return points
}

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2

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

  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const digitCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const morphProgressRef = useRef(0)
  const tabHiddenRef = useRef(tabHidden)
  tabHiddenRef.current = tabHidden

  useEffect(() => {
    const start = performance.now()
    let raf = 0
    let flared = false

    const tick = (now: number) => {
      if (tabHiddenRef.current) {
        raf = requestAnimationFrame(tick)
        return
      }
      const elapsed = (now - start) / 1000
      if (elapsed >= 0.45) {
        setShowYear(true)
      }
      const pct = Math.min(100, Math.round((elapsed / 3.35) * 100))
      setProgress(pct)

      if (elapsed >= 2.0) {
        const m = Math.min(1, (elapsed - 2.0) / 1.1)
        morphProgressRef.current = m
        if (!flared) {
          flared = true
          setRingFlare(true)
        }
      }

      if (elapsed >= 3.35) {
        setReady(true)
        return
      }
      raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [])

  useEffect(() => {
    const canvas = bgCanvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let width = window.innerWidth
    let height = window.innerHeight
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const count = width < 640 ? 64 : 110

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

    const particles: SkyParticle[] = Array.from({ length: count }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: i % 5 === 0 ? 1.7 : 0.7 + Math.random() * 1.1,
      vx: (Math.random() - 0.5) * 0.14,
      vy: -0.05 - Math.random() * 0.14,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.025,
      gold: i % 4 === 0,
    }))

    let raf = 0
    const render = (time: number) => {
      if (!tabHiddenRef.current) {
        ctx.clearRect(0, 0, width, height)
        const fade = Math.min(1, time / 900)
        for (const p of particles) {
          if (!reducedMotion) {
            p.x = (p.x + p.vx + width) % width
            p.y = (p.y + p.vy + height) % height
            p.phase += p.speed
          }
          const twinkle = reducedMotion ? 0.65 : 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(p.phase))
          ctx.beginPath()
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
          ctx.fillStyle = p.gold
            ? `rgba(232, 201, 138, ${twinkle * 0.85 * fade})`
            : `rgba(245, 233, 211, ${twinkle * 0.62 * fade})`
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
    const logicalW = 110
    const logicalH = 148
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    canvas.width = Math.floor(logicalW * dpr)
    canvas.height = Math.floor(logicalH * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const buildParticles = (): MorphParticle[] => {
      const sixPts = sampleGlyphPoints('6', logicalW, logicalH, 122)
      const sevenPts = sampleGlyphPoints('7', logicalW, logicalH, 122)
      const total = Math.max(sixPts.length, sevenPts.length, 1)
      const result: MorphParticle[] = []
      for (let i = 0; i < total; i += 1) {
        const s = sixPts[i % Math.max(1, sixPts.length)] || { x: logicalW / 2, y: logicalH / 2 }
        const t = sevenPts[i % Math.max(1, sevenPts.length)] || { x: logicalW / 2, y: logicalH / 2 }
        result.push({
          sx: s.x,
          sy: s.y,
          tx: t.x,
          ty: t.y,
          angle: Math.random() * Math.PI * 2,
          radius: 10 + Math.random() * 26,
          size: 1.15 + Math.random() * 1.1,
          alpha: 0.65 + Math.random() * 0.35,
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

    const drawCrispGlyph = (glyph: string, alpha: number) => {
      ctx.save()
      ctx.globalAlpha = alpha
      ctx.fillStyle = '#E8C98A'
      ctx.shadowColor = 'rgba(242, 166, 90, 0.55)'
      ctx.shadowBlur = 16
      ctx.font = '500 122px "Cormorant Garamond", Georgia, serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(glyph, logicalW * 0.5, logicalH * 0.54)
      ctx.restore()
    }

    const render = () => {
      if (!tabHiddenRef.current) {
        ctx.clearRect(0, 0, logicalW, logicalH)
        const m = morphProgressRef.current

        if (reducedMotion) {
          if (m <= 0) {
            drawCrispGlyph('6', 1)
          } else if (m >= 1) {
            drawCrispGlyph('7', 1)
          } else {
            drawCrispGlyph('6', 1 - m)
            drawCrispGlyph('7', m)
          }
        } else if (m <= 0.01) {
          drawCrispGlyph('6', 1)
        } else if (m >= 1) {
          drawCrispGlyph('7', 1)
        } else {
          const eased = easeInOutCubic(m)
          const swirlBell = Math.sin(m * Math.PI)
          if (m > 0.78) {
            drawCrispGlyph('7', (m - 0.78) / 0.22)
          }
          for (const p of morphParticles) {
            const swirl = p.angle + m * Math.PI * 2.2
            const dx = Math.cos(swirl) * p.radius * swirlBell
            const dy = Math.sin(swirl) * p.radius * swirlBell - swirlBell * 8
            const x = p.sx + (p.tx - p.sx) * eased + dx
            const y = p.sy + (p.ty - p.sy) * eased + dy
            const fadeOut = m > 0.85 ? 1 - (m - 0.85) / 0.15 : 1
            ctx.beginPath()
            ctx.arc(x, y, p.size, 0, Math.PI * 2)
            ctx.fillStyle = p.amber
              ? `rgba(242, 166, 90, ${p.alpha * fadeOut})`
              : `rgba(232, 201, 138, ${p.alpha * fadeOut})`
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
    if (exiting) return
    setExiting(true)
    await unlockAudio()
    audioManager.playChime(1.05)
    window.setTimeout(
      () => {
        setScene('world')
      },
      reducedMotion ? 260 : 780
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
          'radial-gradient(circle at 50% 45%, rgba(11, 16, 38, 0.72) 0%, #05060a 72%)',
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
        initial={{ opacity: 0, scale: reducedMotion ? 1 : 0.96 }}
        animate={{
          opacity: exiting ? 0 : 1,
          scale: reducedMotion ? 1 : exiting ? 1.14 : 1.05,
        }}
        transition={{
          opacity: { duration: exiting ? 0.65 : 0.9 },
          scale: { duration: exiting ? 0.75 : 4.2, ease: 'easeOut' },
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
            transition: 'opacity 0.8s ease',
          }}
        >
          {APP_CONFIG.loading.eyebrow}
        </p>

        <div
          style={{
            position: 'relative',
            display: 'grid',
            placeItems: 'center',
            width: 'min(82vw, 420px)',
            height: 'min(54vw, 250px)',
            perspective: 900,
          }}
        >
          <motion.div
            aria-hidden="true"
            animate={{
              scale: exiting ? 5.2 : ringFlare ? [1, 1.14, 1.02] : 1,
              opacity: exiting ? 0 : showYear ? 1 : 0,
            }}
            transition={{
              scale: { duration: exiting ? 0.78 : 0.95, ease: [0.22, 1, 0.36, 1] },
              opacity: { duration: 0.7 },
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
                transform: 'rotateX(68deg) rotateZ(-14deg)',
                transformStyle: 'preserve-3d',
                display: 'grid',
                placeItems: 'center',
              }}
            >
              <motion.svg
                viewBox="0 0 320 320"
                width="100%"
                height="100%"
                animate={reducedMotion ? undefined : { rotate: 360 }}
                transition={
                  reducedMotion
                    ? undefined
                    : { repeat: Infinity, duration: 14, ease: 'linear' }
                }
                style={{ overflow: 'visible' }}
              >
                <defs>
                  <linearGradient id="ring-gold-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#E8C98A" stopOpacity="0.95" />
                    <stop offset="45%" stopColor="#F2A65A" stopOpacity="0.55" />
                    <stop offset="80%" stopColor="#E8C98A" stopOpacity="0.12" />
                    <stop offset="100%" stopColor="#F5E9D3" stopOpacity="0.9" />
                  </linearGradient>
                </defs>
                <circle
                  cx="160"
                  cy="160"
                  r="136"
                  fill="none"
                  stroke="url(#ring-gold-grad)"
                  strokeWidth={ringFlare ? 3 : 2}
                  strokeDasharray="240 42 54 30"
                />
                <circle
                  cx="160"
                  cy="160"
                  r="122"
                  fill="none"
                  stroke="rgba(232, 201, 138, 0.28)"
                  strokeWidth="1"
                  strokeDasharray="12 18"
                />
                <circle cx="296" cy="160" r="4" fill="#F5E9D3" />
                <circle cx="24" cy="160" r="2.6" fill="#F2A65A" />
                <circle cx="160" cy="24" r="2.2" fill="#E8C98A" />
                <circle cx="255" cy="65" r="2" fill="#E8C98A" />
              </motion.svg>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: showYear ? 1 : 0, y: showYear ? 0 : 8 }}
            transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
            aria-label={ready ? '2027' : '2026 transforming into 2027'}
            style={{
              position: 'relative',
              zIndex: 2,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(4.4rem, 15vw, 7.6rem)',
              fontWeight: 500,
              lineHeight: 1,
              letterSpacing: '0.02em',
              color: 'var(--color-gold)',
              textShadow: '0 0 28px rgba(242, 166, 90, 0.42)',
            }}
          >
            <span>202</span>
            <span
              style={{
                position: 'relative',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                width: '0.72em',
                height: '1.05em',
              }}
            >
              <canvas
                ref={digitCanvasRef}
                aria-hidden="true"
                style={{
                  width: '110px',
                  height: '148px',
                  maxWidth: '100%',
                  maxHeight: '100%',
                  objectFit: 'contain',
                }}
              />
            </span>
          </motion.div>
        </div>

        <div
          style={{
            width: 'min(260px, 72vw)',
            marginTop: 18,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 8,
              fontSize: '0.88rem',
              letterSpacing: '0.16em',
              color: 'var(--color-cream-muted)',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span>Loading...</span>
              <svg
                width="11"
                height="11"
                viewBox="0 0 24 24"
                fill="#9E3B32"
                aria-hidden="true"
              >
                <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
              </svg>
            </span>
            <span style={{ fontVariantNumeric: 'tabular-nums', color: 'var(--color-gold)' }}>
              {progress}%
            </span>
          </div>
          <div
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={progress}
            style={{
              width: '100%',
              height: 2,
              backgroundColor: 'rgba(232, 201, 138, 0.16)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                height: '100%',
                width: `${progress}%`,
                background: 'linear-gradient(90deg, #E8C98A 0%, #F2A65A 100%)',
                boxShadow: '0 0 10px rgba(242, 166, 90, 0.65)',
                transition: 'width 0.12s linear',
              }}
            />
          </div>
        </div>

        <div style={{ minHeight: 68, marginTop: 28, display: 'grid', placeItems: 'center' }}>
          {ready ? (
            <motion.button
              type="button"
              className="btn-gold btn-gold-primary"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => void handleBegin()}
            >
              {APP_CONFIG.loading.beginLabel}
            </motion.button>
          ) : (
            <p
              style={{
                margin: 0,
                fontSize: '0.95rem',
                fontStyle: 'italic',
                color: 'rgba(245, 233, 211, 0.55)',
              }}
            >
              {APP_CONFIG.loading.subtitle}
            </p>
          )}
        </div>
      </motion.div>
    </main>
  )
}
