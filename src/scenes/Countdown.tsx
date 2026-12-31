import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { audioManager } from '../audio/audioManager'
import { useAppStore } from '../store/useAppStore'

const WinterCanvas3D = lazy(() => import('../components/WinterCanvas3D'))

interface DigitTwoParticle {
  sx: number
  sy: number
  tx: number
  ty: number
  size: number
  alpha: number
}

const sampleTwoPoints = (width: number, height: number): Array<{ x: number; y: number }> => {
  const off = document.createElement('canvas')
  off.width = width
  off.height = height
  const ctx = off.getContext('2d')
  if (!ctx) return []
  ctx.fillStyle = '#E8C98A'
  ctx.font = '600 148px "Cormorant Garamond", Georgia, serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText('2', width * 0.5, height * 0.54)
  const data = ctx.getImageData(0, 0, width, height).data
  const pts: Array<{ x: number; y: number }> = []
  const step = 3
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      if (data[(y * width + x) * 4 + 3] > 110) {
        pts.push({ x, y })
      }
    }
  }
  return pts
}

export function Countdown() {
  const setScene = useAppStore((s) => s.setScene)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const tabHidden = useAppStore((s) => s.tabHidden)

  const [step, setStep] = useState<3 | 2 | 1 | 0>(3)
  const [shakeKey, setShakeKey] = useState(0)
  const canvasTwoRef = useRef<HTMLCanvasElement | null>(null)
  const tabHiddenRef = useRef(tabHidden)
  tabHiddenRef.current = tabHidden

  useEffect(() => {
    audioManager.setSceneMix('countdown')
    let active = true
    let elapsed = 0
    let last = performance.now()
    let firedStep: number = -1
    let raf = 0

    const loop = (now: number) => {
      if (!active) return
      const dt = (now - last) / 1000
      last = now
      if (!tabHiddenRef.current) {
        elapsed += Math.min(dt, 0.08)
      }

      if (elapsed < 1.0) {
        if (firedStep !== 3) {
          firedStep = 3
          setStep(3)
          setShakeKey((k) => k + 1)
          audioManager.playTick(3)
        }
      } else if (elapsed < 2.0) {
        if (firedStep !== 2) {
          firedStep = 2
          setStep(2)
          setShakeKey((k) => k + 1)
          audioManager.playTick(2)
        }
      } else if (elapsed < 3.0) {
        if (firedStep !== 1) {
          firedStep = 1
          setStep(1)
          setShakeKey((k) => k + 1)
          audioManager.playTick(1)
        }
      } else if (elapsed < 4.5) {
        if (firedStep !== 0) {
          firedStep = 0
          setStep(0)
          setShakeKey((k) => k + 1)
          audioManager.playFireworkBurst(0.95)
        }
      } else {
        setScene('finale')
        return
      }

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => {
      active = false
      cancelAnimationFrame(raf)
    }
  }, [setScene])

  useEffect(() => {
    if (step !== 2) return
    const canvas = canvasTwoRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const w = 160
    const h = 190
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    canvas.width = Math.floor(w * dpr)
    canvas.height = Math.floor(h * dpr)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const targets = sampleTwoPoints(w, h)
    const particles: DigitTwoParticle[] = targets.map((pt) => {
      const ang = Math.random() * Math.PI * 2
      const dist = 48 + Math.random() * 64
      return {
        sx: w * 0.5 + Math.cos(ang) * dist,
        sy: h * 0.5 + Math.sin(ang) * dist,
        tx: pt.x,
        ty: pt.y,
        size: 1.2 + Math.random() * 1.1,
        alpha: 0.65 + Math.random() * 0.35,
      }
    })

    const start = performance.now()
    let raf = 0

    const draw = (now: number) => {
      const t = reducedMotion ? 1 : Math.min(1, (now - start) / 680)
      const ease = 1 - Math.pow(1 - t, 3)
      ctx.clearRect(0, 0, w, h)
      if (t >= 0.94) {
        ctx.save()
        ctx.fillStyle = '#E8C98A'
        ctx.shadowColor = 'rgba(242, 166, 90, 0.55)'
        ctx.shadowBlur = 18
        ctx.font = '600 148px "Cormorant Garamond", Georgia, serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('2', w * 0.5, h * 0.54)
        ctx.restore()
      } else {
        for (const p of particles) {
          const x = p.sx + (p.tx - p.sx) * ease
          const y = p.sy + (p.ty - p.sy) * ease
          ctx.beginPath()
          ctx.arc(x, y, p.size, 0, Math.PI * 2)
          ctx.fillStyle = `rgba(232, 201, 138, ${p.alpha})`
          ctx.fill()
        }
      }
      if (t < 1) {
        raf = requestAnimationFrame(draw)
      }
    }

    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [step, reducedMotion])

  return (
    <main
      className="scene-shell"
      data-scene="countdown"
      style={{
        overflow: 'hidden',
        display: 'grid',
        placeItems: 'center',
        backgroundColor: 'var(--color-black)',
      }}
    >
      <Suspense fallback={null}>
        <WinterCanvas3D
          mode="countdown"
          starBoost={0.9}
          fireworksMode={step === 0 ? 'bloom' : 'none'}
        />
      </Suspense>

      <motion.div
        key={shakeKey}
        animate={
          reducedMotion || shakeKey === 0
            ? { x: 0, y: 0 }
            : { x: [0, -3, 3, -2, 1, 0], y: [0, 2, -2, 1, 0] }
        }
        transition={{ duration: 0.24, ease: 'easeOut' }}
        style={{
          position: 'relative',
          zIndex: 8,
          display: 'grid',
          placeItems: 'center',
          width: 'min(78vw, 310px)',
          height: 'min(78vw, 310px)',
        }}
      >
        <motion.svg
          aria-hidden="true"
          viewBox="0 0 260 260"
          width="100%"
          height="100%"
          animate={{
            scale: step === 0 ? 1.55 : [0.96, 1.03, 1],
            opacity: step === 0 ? 0 : 1,
          }}
          transition={{ duration: step === 0 ? 0.65 : 0.45 }}
          style={{
            position: 'absolute',
            inset: 0,
          }}
        >
          <circle
            cx="130"
            cy="130"
            r="116"
            fill="none"
            stroke="#E8C98A"
            strokeOpacity="0.6"
            strokeWidth="1.8"
          />
          <circle
            cx="130"
            cy="130"
            r="104"
            fill="none"
            stroke="#F2A65A"
            strokeOpacity="0.28"
            strokeWidth="1"
            strokeDasharray="6 10"
          />
        </motion.svg>

        {step === 3 && (
          <div aria-label="3" style={{ display: 'grid', placeItems: 'center' }}>
            <svg width="136" height="176" viewBox="0 0 136 176">
              <motion.path
                d="M36 44 C48 26 94 24 98 52 C102 74 78 84 62 86 C86 88 106 104 102 128 C98 152 54 156 32 138"
                fill="none"
                stroke="#E8C98A"
                strokeWidth="5.5"
                strokeLinecap="round"
                initial={{ pathLength: reducedMotion ? 1 : 0, opacity: 0.3 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  filter: 'drop-shadow(0 0 14px rgba(242, 166, 90, 0.7))',
                }}
              />
            </svg>
          </div>
        )}

        {step === 2 && (
          <div aria-label="2" style={{ display: 'grid', placeItems: 'center' }}>
            <canvas
              ref={canvasTwoRef}
              style={{
                width: 160,
                height: 190,
                display: 'block',
              }}
            />
          </div>
        )}

        {step === 1 && (
          <motion.div
            aria-label="1"
            initial={{ scale: reducedMotion ? 1 : 0.65, opacity: 0.25 }}
            animate={{
              scale: reducedMotion ? 1 : [0.75, 1.06, 1.55],
              opacity: [0.9, 1, 0],
            }}
            transition={{ duration: 0.96, times: [0, 0.65, 1], ease: [0.22, 1, 0.36, 1] }}
            style={{
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(6rem, 20vw, 8.8rem)',
              fontWeight: 600,
              lineHeight: 1,
              color: 'var(--color-gold)',
              textShadow: '0 0 36px rgba(242, 166, 90, 0.75)',
            }}
          >
            1
          </motion.div>
        )}
      </motion.div>
    </main>
  )
}
