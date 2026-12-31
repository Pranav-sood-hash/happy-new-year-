import { Suspense, lazy, useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { APP_CONFIG } from '../config'
import { audioManager } from '../audio/audioManager'
import { useAppStore } from '../store/useAppStore'
import { WinterLandscapeSvg, type LandscapeRevealState } from '../components/WinterLandscapeSvg'

const WinterCanvas3D = lazy(() => import('../components/WinterCanvas3D'))

interface WorldProps {
  scrollProgress: number
  onReachDockClick: () => void
  onQuickScrollToDock: () => void
}

export function World({
  scrollProgress,
  onReachDockClick,
  onQuickScrollToDock,
}: WorldProps) {
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const unlockAudio = useAppStore((s) => s.unlockAudio)
  const audioUnlocked = useAppStore((s) => s.audioUnlocked)

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  )
  const [revealStage, setRevealStage] = useState(reducedMotion ? 6 : 0)
  const [revealedLines, setRevealedLines] = useState(
    reducedMotion ? APP_CONFIG.world.handwrittenLines.length : 0
  )
  const [activeStarId, setActiveStarId] = useState<string | null>(null)
  const [visitedStars, setVisitedStars] = useState<string[]>([])

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    if (reducedMotion) {
      setRevealStage(6)
      setRevealedLines(APP_CONFIG.world.handwrittenLines.length)
      return
    }

    const stageTimers = [0, 600, 1200, 1800, 2400, 3000].map((ms, idx) =>
      window.setTimeout(() => setRevealStage(idx + 1), ms)
    )
    const lineTimers = APP_CONFIG.world.handwrittenLines.map((_, idx) =>
      window.setTimeout(() => setRevealedLines(idx + 1), 950 + idx * 820)
    )

    return () => {
      stageTimers.forEach((id) => window.clearTimeout(id))
      lineTimers.forEach((id) => window.clearTimeout(id))
    }
  }, [reducedMotion])

  const pineSpread = Math.min(1, Math.max(0, scrollProgress / 0.3))
  const zoomPhase = Math.min(1, Math.max(0, (scrollProgress - 0.3) / 0.3))
  const dockPhase = Math.min(1, Math.max(0, (scrollProgress - 0.6) / 0.4))

  const zoom = reducedMotion
    ? 1
    : 1 + zoomPhase * 0.24 + dockPhase * 0.08

  const textFade = Math.max(0, 1 - Math.max(0, (scrollProgress - 0.28) / 0.24))

  const landscapeState: LandscapeRevealState = {
    mountains: revealStage >= 1 ? 1 : 0,
    snowPeaks: revealStage >= 2 ? 1 : 0,
    pines: revealStage >= 3 ? 1 : 0,
    lake: revealStage >= 4 ? 1 : 0,
    cabin: revealStage >= 5 ? 1 : 0,
    dock: dockPhase,
    lanternsLit: dockPhase,
    pineSpread,
    zoom,
  }

  const activeStar = APP_CONFIG.world.stars.find((s) => s.id === activeStarId) ?? null
  const atDockEnd = scrollProgress >= 0.88

  const handleStarClick = async (starId: string, index: number) => {
    if (!audioUnlocked) {
      await unlockAudio()
    }
    audioManager.playChime(1 + index * 0.14)
    setActiveStarId((prev) => (prev === starId ? null : starId))
    setVisitedStars((prev) => (prev.includes(starId) ? prev : [...prev, starId]))
  }

  return (
    <div
      style={{
        position: 'relative',
        width: '100%',
        height: '100vh',
        overflow: 'hidden',
        backgroundColor: 'var(--color-black)',
      }}
    >
      <WinterLandscapeSvg state={landscapeState} isMobile={isMobile} />

      <Suspense fallback={null}>
        <WinterCanvas3D
          mode="world"
          snowIntensity={revealStage >= 2 ? 1 : 0.45}
          waterReflectionIntensity={revealStage >= 4 ? 0.85 : 0}
          fireworksMode={revealStage >= 6 ? 'distant' : 'none'}
          starBoost={0.38}
          waterTopOffset={isMobile ? -2.4 : -1.9}
        />
      </Suspense>

      <div
        aria-label="Interactive winter stars"
        style={{
          position: 'absolute',
          inset: 0,
          zIndex: 10,
          pointerEvents: 'none',
        }}
      >
        {APP_CONFIG.world.stars.map((star, idx) => {
          const x = isMobile ? star.mobileX : star.desktopX
          const y = isMobile ? star.mobileY : star.desktopY
          const isActive = activeStarId === star.id
          const isVisited = visitedStars.includes(star.id)
          return (
            <button
              key={star.id}
              type="button"
              aria-label={star.label}
              aria-expanded={isActive}
              onClick={() => void handleStarClick(star.id, idx)}
              style={{
                position: 'absolute',
                left: `${x}%`,
                top: `${y}%`,
                transform: 'translate(-50%, -50%)',
                pointerEvents: 'auto',
                width: 40,
                height: 40,
                display: 'grid',
                placeItems: 'center',
                background: 'transparent',
                border: 'none',
                padding: 0,
              }}
            >
              <motion.span
                aria-hidden="true"
                animate={
                  reducedMotion
                    ? undefined
                    : {
                        scale: isActive ? [1.2, 1.35, 1.2] : [0.9, 1.18, 0.9],
                        opacity: isActive ? 1 : [0.65, 1, 0.65],
                      }
                }
                transition={{
                  repeat: Infinity,
                  duration: 2.6 + idx * 0.4,
                  ease: 'easeInOut',
                }}
                style={{
                  display: 'grid',
                  placeItems: 'center',
                  width: 24,
                  height: 24,
                  borderRadius: '50%',
                  boxShadow: isActive
                    ? '0 0 18px rgba(242, 166, 90, 0.85)'
                    : isVisited
                    ? '0 0 10px rgba(232, 201, 138, 0.55)'
                    : '0 0 8px rgba(245, 233, 211, 0.4)',
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z"
                    fill={isActive ? '#F2A65A' : isVisited ? '#E8C98A' : '#F5E9D3'}
                  />
                </svg>
              </motion.span>
            </button>
          )
        })}
      </div>

      <AnimatePresence>
        {activeStar && (
          <motion.aside
            key={activeStar.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.32 }}
            style={{
              position: 'absolute',
              left: isMobile ? '50%' : `${Math.min(76, Math.max(48, activeStar.desktopX))}%`,
              top: isMobile ? '22%' : `${activeStar.desktopY + 8}%`,
              transform: 'translateX(-50%)',
              zIndex: 14,
              width: isMobile ? 'min(86vw, 320px)' : '290px',
              padding: '12px 16px',
              backgroundColor: 'rgba(5, 6, 10, 0.9)',
              border: '1px solid var(--color-gold-hairline)',
              borderRadius: 'var(--radius-sm)',
              textAlign: 'center',
            }}
          >
            <p
              style={{
                margin: 0,
                fontFamily: 'var(--font-display)',
                fontStyle: 'italic',
                fontSize: '1.08rem',
                lineHeight: 1.4,
                color: 'var(--color-cream)',
              }}
            >
              “{activeStar.line}”
            </p>
          </motion.aside>
        )}
      </AnimatePresence>

      <section
        aria-label="Opening lines"
        style={{
          position: 'absolute',
          left: isMobile ? '50%' : '6vw',
          top: isMobile ? '24%' : '23%',
          transform: isMobile ? 'translateX(-50%)' : 'none',
          width: isMobile ? '88vw' : 'min(33vw, 440px)',
          zIndex: 9,
          opacity: textFade,
          pointerEvents: textFade < 0.1 ? 'none' : 'auto',
          textAlign: isMobile ? 'center' : 'left',
          padding: isMobile ? '8px 12px' : '12px 16px',
          background: isMobile
            ? 'radial-gradient(ellipse at center, rgba(5, 6, 10, 0.65) 0%, transparent 80%)'
            : 'linear-gradient(90deg, rgba(5, 6, 10, 0.56) 0%, rgba(5, 6, 10, 0.24) 75%, transparent 100%)',
        }}
      >
        {APP_CONFIG.world.handwrittenLines.map((line, idx) => {
          const visible = idx < revealedLines
          return (
            <motion.p
              key={line}
              initial={false}
              animate={{
                opacity: visible ? 1 : 0,
                clipPath: visible ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)',
              }}
              transition={{
                duration: reducedMotion ? 0.35 : 0.95,
                ease: [0.22, 1, 0.36, 1],
              }}
              style={{
                margin: idx === APP_CONFIG.world.handwrittenLines.length - 1 ? 0 : '0 0 10px',
                fontFamily: 'var(--font-hand-caveat)',
                fontSize: isMobile
                  ? 'clamp(1.45rem, 5.4vw, 1.85rem)'
                  : 'clamp(1.7rem, 2.7vw, 2.45rem)',
                fontWeight: 600,
                lineHeight: 1.24,
                color:
                  idx === APP_CONFIG.world.handwrittenLines.length - 1
                    ? 'var(--color-gold)'
                    : 'var(--color-cream)',
                textShadow: '0 2px 14px rgba(5, 6, 10, 0.9)',
              }}
            >
              {line}
            </motion.p>
          )
        })}
      </section>

      {!atDockEnd && revealStage >= 5 && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: Math.max(0, 1 - scrollProgress * 2.8) }}
          style={{
            position: 'absolute',
            bottom: isMobile ? 22 : 30,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 12,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
            pointerEvents: scrollProgress > 0.35 ? 'none' : 'auto',
          }}
        >
          <button
            type="button"
            onClick={onQuickScrollToDock}
            style={{
              background: 'rgba(5, 6, 10, 0.72)',
              border: '1px solid var(--color-gold-soft)',
              borderRadius: 'var(--radius-sm)',
              padding: '7px 16px',
              color: 'var(--color-gold)',
              fontSize: '0.82rem',
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
            }}
          >
            {APP_CONFIG.world.scrollPrompt} ↓
          </button>
        </motion.div>
      )}

      <AnimatePresence>
        {atDockEnd && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.5 }}
            style={{
              position: 'absolute',
              bottom: isMobile ? 28 : 42,
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 16,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 12,
              width: 'min(90vw, 420px)',
              textAlign: 'center',
              padding: '14px 18px',
              backgroundColor: 'rgba(5, 6, 10, 0.84)',
              border: '1px solid var(--color-gold-hairline)',
              borderRadius: 'var(--radius-sm)',
            }}
          >
            <p
              style={{
                margin: 0,
                fontSize: '1.05rem',
                fontStyle: 'italic',
                color: 'var(--color-cream)',
              }}
            >
              {APP_CONFIG.world.dockPrompt}
            </p>
            <button
              type="button"
              className="btn-gold btn-gold-primary"
              onClick={onReachDockClick}
            >
              {APP_CONFIG.world.openEnvelopeLabel}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
