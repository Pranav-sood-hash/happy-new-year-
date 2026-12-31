import { Suspense, lazy, useState, type PointerEvent } from 'react'
import { motion } from 'framer-motion'
import { APP_CONFIG } from '../config'
import { audioManager } from '../audio/audioManager'
import { useAppStore } from '../store/useAppStore'

const WinterCanvas3D = lazy(() => import('../components/WinterCanvas3D'))

export function Envelope() {
  const setScene = useAppStore((s) => s.setScene)
  const unlockAudio = useAppStore((s) => s.unlockAudio)
  const audioUnlocked = useAppStore((s) => s.audioUnlocked)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const items = useAppStore((s) => s.draft.items)

  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })
  const [openingStep, setOpeningStep] = useState<0 | 1 | 2 | 3>(0)

  const photoUrls = items
    .filter((item) => item.kind === 'photo' && item.src)
    .map((item) => item.src as string)

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || openingStep > 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    const nx = (e.clientX - rect.left) / rect.width - 0.5
    const ny = (e.clientY - rect.top) / rect.height - 0.5
    setTilt({
      rx: -ny,
      ry: nx,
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

    window.setTimeout(() => setOpeningStep(2), 380)
    window.setTimeout(() => setOpeningStep(3), 900)
    window.setTimeout(() => setScene('editor'), 1620)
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
      <Suspense fallback={null}>
        <WinterCanvas3D
          mode="envelope"
          envelopeTiltX={tilt.rx}
          envelopeTiltY={tilt.ry}
          envelopeOpeningStep={openingStep}
          envelopePhotos={photoUrls}
        />
      </Suspense>

      <section
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '100vh',
          padding: '64px 16px 46px',
          width: '100%',
          maxWidth: 560,
          textAlign: 'center',
          pointerEvents: 'none',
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
              textShadow: '0 2px 16px rgba(5, 6, 10, 0.85)',
            }}
          >
            {APP_CONFIG.envelope.heading}
          </h1>
        </motion.div>

        <button
          type="button"
          aria-label={APP_CONFIG.envelope.buttonLabel}
          onClick={() => void handleOpen()}
          style={{
            pointerEvents: 'auto',
            width: 'min(78vw, 420px)',
            height: 280,
            background: 'transparent',
            border: '1px solid transparent',
            borderRadius: 8,
          }}
        />

        <motion.p
          animate={{ opacity: openingStep > 0 ? 0 : 0.92 }}
          style={{
            margin: 0,
            fontSize: '0.95rem',
            letterSpacing: '0.1em',
            color: 'var(--color-gold)',
            textShadow: '0 2px 12px rgba(5, 6, 10, 0.9)',
          }}
        >
          {APP_CONFIG.envelope.instruction}
        </motion.p>
      </section>
    </main>
  )
}
