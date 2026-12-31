import { Suspense, lazy, useEffect, useState, type PointerEvent } from 'react'
import { motion } from 'framer-motion'
import { APP_CONFIG } from '../config'
import { audioManager } from '../audio/audioManager'
import { useAppStore } from '../store/useAppStore'
import { WinterLandscapeSvg } from '../components/WinterLandscapeSvg'

const WinterCanvas3D = lazy(() => import('../components/WinterCanvas3D'))

export function Envelope() {
  const setScene = useAppStore((s) => s.setScene)
  const unlockAudio = useAppStore((s) => s.unlockAudio)
  const audioUnlocked = useAppStore((s) => s.audioUnlocked)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const items = useAppStore((s) => s.draft.items)

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  )
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })
  const [openingStep, setOpeningStep] = useState<0 | 1 | 2 | 3>(0)

  const photos = items.filter((item) => item.kind === 'photo' && item.src)

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || openingStep > 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({
      rx: -ny * 12,
      ry: nx * 14,
    })
  }

  const handlePointerLeave = () => {
    setTilt({ rx: 0, ry: 0 })
  }

  const handleOpen = async () => {
    if (openingStep > 0) return
    if (!audioUnlocked) {
      await unlockAudio()
    }
    audioManager.playPaperOpen()
    setTilt({ rx: 0, ry: 0 })
    setOpeningStep(1)

    if (reducedMotion) {
      window.setTimeout(() => setOpeningStep(3), 180)
      window.setTimeout(() => setScene('editor'), 520)
      return
    }

    window.setTimeout(() => setOpeningStep(2), 360)
    window.setTimeout(() => setOpeningStep(3), 840)
    window.setTimeout(() => setScene('editor'), 1550)
  }

  return (
    <main
      className="scene-shell"
      data-scene="envelope"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={{
        overflow: 'hidden',
        display: 'grid',
        placeItems: 'center',
        backgroundColor: 'var(--color-black)',
      }}
    >
      <div style={{ position: 'absolute', inset: 0, opacity: 0.52 }}>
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
            zoom: 1.32,
          }}
        />
      </div>

      <Suspense fallback={null}>
        <WinterCanvas3D
          mode="world"
          snowIntensity={0.6}
          waterReflectionIntensity={0.7}
          starBoost={0.3}
          waterTopOffset={-2.1}
        />
      </Suspense>

      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(circle at 50% 50%, rgba(242, 166, 90, 0.16) 0%, rgba(5, 6, 10, 0.68) 64%)',
          zIndex: 5,
          pointerEvents: 'none',
        }}
      />

      {photos.slice(0, 6).map((photo, idx) => {
        const angle = (idx / Math.max(1, Math.min(6, photos.length))) * Math.PI * 2 - 0.6
        const rx = isMobile ? 36 : 31
        const ry = isMobile ? 28 : 26
        const left = 50 + Math.cos(angle) * rx
        const top = 50 + Math.sin(angle) * ry
        return (
          <motion.div
            key={photo.id}
            aria-hidden="true"
            animate={
              reducedMotion
                ? undefined
                : {
                    y: [0, -8, 0, 6, 0],
                    rotate: [(idx % 2 === 0 ? -7 : 7), (idx % 2 === 0 ? -4 : 10), (idx % 2 === 0 ? -7 : 7)],
                  }
            }
            transition={{
              repeat: Infinity,
              duration: 5.2 + idx * 0.7,
              ease: 'easeInOut',
            }}
            style={{
              position: 'absolute',
              left: `${left}%`,
              top: `${top}%`,
              transform: 'translate(-50%, -50%)',
              zIndex: 7,
              width: isMobile ? 76 : 108,
              padding: '6px 6px 18px',
              backgroundColor: 'var(--color-cream)',
              boxShadow: '0 14px 32px rgba(5, 6, 10, 0.65)',
              pointerEvents: 'none',
              opacity: openingStep >= 3 ? 0 : 0.92,
              transition: 'opacity 0.5s ease',
            }}
          >
            <img
              src={photo.src}
              alt=""
              style={{
                display: 'block',
                width: '100%',
                aspectRatio: '1 / 1',
                objectFit: 'cover',
              }}
            />
          </motion.div>
        )
      })}

      <section
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 24,
          padding: '24px 16px',
          width: '100%',
          maxWidth: 520,
          textAlign: 'center',
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: openingStep >= 3 ? 0 : 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <p
            style={{
              margin: '0 0 6px',
              fontSize: '0.8rem',
              letterSpacing: '0.26em',
              textTransform: 'uppercase',
              color: 'var(--color-gold)',
            }}
          >
            {APP_CONFIG.recipientName}
          </p>
          <h1
            style={{
              margin: 0,
              fontSize: 'clamp(1.7rem, 4vw, 2.35rem)',
              fontWeight: 500,
              color: 'var(--color-cream)',
            }}
          >
            {APP_CONFIG.envelope.heading}
          </h1>
        </motion.div>

        <motion.button
          type="button"
          aria-label={APP_CONFIG.envelope.buttonLabel}
          onClick={() => void handleOpen()}
          animate={
            reducedMotion
              ? undefined
              : openingStep > 0
              ? { y: 0 }
              : { y: [0, -10, 0] }
          }
          transition={
            openingStep > 0
              ? { duration: 0.3 }
              : { repeat: Infinity, duration: 4.2, ease: 'easeInOut' }
          }
          style={{
            position: 'relative',
            width: isMobile ? 'min(84vw, 310px)' : '360px',
            height: isMobile ? '205px' : '238px',
            padding: 0,
            border: 'none',
            background: 'transparent',
            perspective: 1100,
          }}
        >
          <div
            style={{
              position: 'relative',
              width: '100%',
              height: '100%',
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) scale(${openingStep === 3 ? 1.24 : 1})`,
              transformStyle: 'preserve-3d',
              transition: 'transform 0.45s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                inset: -16,
                borderRadius: 12,
                background:
                  'radial-gradient(circle, rgba(242, 166, 90, 0.38) 0%, rgba(232, 201, 138, 0.08) 55%, transparent 76%)',
                filter: 'blur(12px)',
                pointerEvents: 'none',
              }}
            />

            <svg
              aria-hidden="true"
              viewBox="0 0 380 258"
              style={{
                position: 'absolute',
                inset: -10,
                width: 'calc(100% + 20px)',
                height: 'calc(100% + 20px)',
                pointerEvents: 'none',
                overflow: 'visible',
              }}
            >
              <motion.rect
                x="6"
                y="6"
                width="368"
                height="246"
                rx="8"
                fill="none"
                stroke="#E8C98A"
                strokeWidth="1.5"
                strokeDasharray="110 1120"
                animate={
                  reducedMotion
                    ? undefined
                    : { strokeDashoffset: [0, -1230] }
                }
                transition={{ repeat: Infinity, duration: 5.4, ease: 'linear' }}
                opacity={openingStep >= 2 ? 0 : 0.82}
              />
            </svg>

            <motion.div
              animate={{
                y: openingStep >= 2 ? -96 : 6,
                scale: openingStep >= 3 ? 1.45 : openingStep >= 2 ? 1.03 : 0.94,
                opacity: openingStep >= 3 ? 0.98 : 1,
              }}
              transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
              style={{
                position: 'absolute',
                left: '6%',
                right: '6%',
                top: '8%',
                height: '84%',
                backgroundColor: '#FAF2E1',
                border: '1px solid rgba(107, 74, 53, 0.25)',
                boxShadow: '0 10px 24px rgba(5, 6, 10, 0.35)',
                padding: '18px 20px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                textAlign: 'left',
                zIndex: openingStep >= 2 ? 6 : 2,
              }}
            >
              <span
                style={{
                  fontFamily: 'var(--font-hand-caveat)',
                  fontSize: '1.15rem',
                  color: 'var(--color-brown)',
                }}
              >
                {APP_CONFIG.recipientName},
              </span>
              <div style={{ display: 'grid', gap: 7 }}>
                <div style={{ height: 1, backgroundColor: 'rgba(107, 74, 53, 0.16)' }} />
                <div style={{ height: 1, width: '88%', backgroundColor: 'rgba(107, 74, 53, 0.16)' }} />
                <div style={{ height: 1, width: '74%', backgroundColor: 'rgba(107, 74, 53, 0.16)' }} />
              </div>
              <span
                style={{
                  alignSelf: 'flex-end',
                  fontFamily: 'var(--font-hand-dancing)',
                  fontSize: '1rem',
                  color: 'var(--color-wax)',
                }}
              >
                {APP_CONFIG.toYear}
              </span>
            </motion.div>

            <svg
              viewBox="0 0 360 238"
              width="100%"
              height="100%"
              style={{
                position: 'relative',
                zIndex: 3,
                overflow: 'visible',
                filter: 'drop-shadow(0 18px 34px rgba(5, 6, 10, 0.72))',
              }}
            >
              <defs>
                <filter id="paper-grain" x="0%" y="0%" width="100%" height="100%">
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.78"
                    numOctaves="2"
                    result="noise"
                  />
                  <feColorMatrix
                    type="matrix"
                    values="0 0 0 0 0.42  0 0 0 0 0.29  0 0 0 0 0.21  0 0 0 0.06 0"
                  />
                </filter>
                <pattern
                  id="airmail-trim"
                  width="24"
                  height="8"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(35)"
                >
                  <rect width="9" height="8" fill="#9E3B32" fillOpacity="0.62" />
                  <rect x="12" width="9" height="8" fill="#0B1026" fillOpacity="0.48" />
                </pattern>
              </defs>

              <rect
                x="0"
                y="0"
                width="360"
                height="238"
                rx="4"
                fill="#F5E9D3"
              />
              <rect
                x="0"
                y="0"
                width="360"
                height="238"
                rx="4"
                fill="none"
                stroke="url(#airmail-trim)"
                strokeWidth="7"
              />
              <rect
                x="4"
                y="4"
                width="352"
                height="230"
                rx="3"
                fill="#F5E9D3"
              />
              <rect
                x="4"
                y="4"
                width="352"
                height="230"
                rx="3"
                filter="url(#paper-grain)"
              />

              <path d="M4 4 L180 124 L4 234 Z" fill="#EFE0C4" />
              <path d="M356 4 L180 124 L356 234 Z" fill="#EBD9B8" />
              <path
                d="M4 234 L180 112 L356 234 Z"
                fill="#F3E5CA"
                stroke="rgba(107, 74, 53, 0.22)"
                strokeWidth="1"
              />

              <g transform="translate(30, 186)" opacity="0.95">
                <path d="M8 20 Q22 8 34 22" stroke="#6B4A35" strokeWidth="1.4" fill="none" />
                <circle cx="10" cy="14" r="5" fill="#FAF6EE" stroke="#E8C98A" strokeWidth="0.8" />
                <circle cx="17" cy="10" r="4.5" fill="#FAF6EE" stroke="#E8C98A" strokeWidth="0.8" />
                <circle cx="14" cy="18" r="4.5" fill="#FAF6EE" stroke="#E8C98A" strokeWidth="0.8" />
                <circle cx="13.5" cy="14" r="2" fill="#E8C98A" />
                <circle cx="29" cy="18" r="4" fill="#FAF6EE" stroke="#E8C98A" strokeWidth="0.8" />
                <circle cx="29" cy="18" r="1.5" fill="#E8C98A" />
              </g>
            </svg>

            <motion.div
              animate={{
                rotateX: openingStep >= 1 ? 174 : 0,
                zIndex: openingStep >= 2 ? 1 : 5,
              }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '58%',
                transformOrigin: 'top center',
                transformStyle: 'preserve-3d',
                pointerEvents: 'none',
              }}
            >
              <svg viewBox="0 0 360 138" width="100%" height="100%" style={{ overflow: 'visible' }}>
                <path
                  d="M4 4 L180 132 L356 4 Z"
                  fill="#F7ECDA"
                  stroke="rgba(107, 74, 53, 0.25)"
                  strokeWidth="1.2"
                />
              </svg>
            </motion.div>

            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '50%',
                top: '53%',
                transform: 'translate(-50%, -50%)',
                zIndex: 7,
                width: 58,
                height: 58,
                pointerEvents: 'none',
              }}
            >
              <motion.div
                animate={{
                  x: openingStep >= 1 ? -14 : 0,
                  y: openingStep >= 1 ? 6 : 0,
                  rotate: openingStep >= 1 ? -18 : 0,
                  opacity: openingStep >= 2 ? 0 : 1,
                }}
                transition={{ duration: 0.45 }}
                style={{ position: 'absolute', inset: 0 }}
              >
                <svg viewBox="0 0 60 60" width="58" height="58">
                  <clipPath id="seal-left">
                    <path d="M0 0 L31 0 L28 24 L33 38 L29 60 L0 60 Z" />
                  </clipPath>
                  <g clipPath="url(#seal-left)">
                    <circle cx="30" cy="30" r="24" fill="#9E3B32" />
                    <circle cx="30" cy="30" r="18" fill="none" stroke="#E8C98A" strokeOpacity="0.45" strokeWidth="1" />
                  </g>
                </svg>
              </motion.div>

              <motion.div
                animate={{
                  x: openingStep >= 1 ? 14 : 0,
                  y: openingStep >= 1 ? 8 : 0,
                  rotate: openingStep >= 1 ? 20 : 0,
                  opacity: openingStep >= 2 ? 0 : 1,
                }}
                transition={{ duration: 0.45 }}
                style={{ position: 'absolute', inset: 0 }}
              >
                <svg viewBox="0 0 60 60" width="58" height="58">
                  <clipPath id="seal-right">
                    <path d="M31 0 L60 0 L60 60 L29 60 L33 38 L28 24 Z" />
                  </clipPath>
                  <g clipPath="url(#seal-right)">
                    <circle cx="30" cy="30" r="24" fill="#8B3028" />
                    <circle cx="30" cy="30" r="18" fill="none" stroke="#E8C98A" strokeOpacity="0.45" strokeWidth="1" />
                  </g>
                </svg>
              </motion.div>

              {openingStep === 0 && (
                <span
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'grid',
                    placeItems: 'center',
                    fontFamily: 'var(--font-display)',
                    fontSize: '0.78rem',
                    fontWeight: 600,
                    letterSpacing: '0.08em',
                    color: 'var(--color-gold)',
                  }}
                >
                  27
                </span>
              )}
            </div>
          </div>
        </motion.button>

        <motion.p
          animate={{ opacity: openingStep > 0 ? 0 : 0.85 }}
          style={{
            margin: 0,
            fontSize: '0.95rem',
            letterSpacing: '0.1em',
            color: 'var(--color-gold)',
          }}
        >
          {APP_CONFIG.envelope.instruction}
        </motion.p>
      </section>
    </main>
  )
}
