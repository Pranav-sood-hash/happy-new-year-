import { useEffect, useState, type PointerEvent } from 'react'
import { motion } from 'framer-motion'
import { APP_CONFIG } from '../config'
import { audioManager } from '../audio/audioManager'
import { motionState, resetEnvelopeMotion } from '../motion/sceneClock'
import { useAppStore } from '../store/useAppStore'

export function Envelope() {
  const setScene = useAppStore((s) => s.setScene)
  const unlockAudio = useAppStore((s) => s.unlockAudio)
  const audioUnlocked = useAppStore((s) => s.audioUnlocked)
  const reducedMotion = useAppStore((s) => s.reducedMotion)

  const [opening, setOpening] = useState(false)

  useEffect(() => {
    resetEnvelopeMotion()
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && motionState.envelopeOpeningStep === 0) {
        e.preventDefault()
        void handleOpen()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || motionState.envelopeOpeningStep > 0) return
    const rect = e.currentTarget.getBoundingClientRect()
    motionState.envelopeTiltX = -((e.clientY - rect.top) / rect.height - 0.5)
    motionState.envelopeTiltY = (e.clientX - rect.left) / rect.width - 0.5
  }

  const handlePointerLeave = () => {
    motionState.envelopeTiltX = 0
    motionState.envelopeTiltY = 0
  }

  const handleOpen = async () => {
    if (motionState.envelopeOpeningStep > 0) return
    setOpening(true)
    if (!audioUnlocked) {
      await unlockAudio()
    }
    audioManager.playPaperOpen()
    motionState.envelopeTiltX = 0
    motionState.envelopeTiltY = 0
    motionState.envelopeOpeningStep = 1

    if (reducedMotion) {
      window.setTimeout(() => {
        motionState.envelopeOpeningStep = 3
      }, 180)
      window.setTimeout(() => setScene('editor'), 480)
      return
    }

    window.setTimeout(() => {
      motionState.envelopeOpeningStep = 2
    }, 360)
    window.setTimeout(() => {
      motionState.envelopeOpeningStep = 3
    }, 840)
    window.setTimeout(() => setScene('editor'), 1350)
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
        backgroundColor: 'transparent',
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 4,
          pointerEvents: 'none',
          background:
            'radial-gradient(circle at 50% 50%, rgba(5, 6, 10, 0) 24%, rgba(5, 6, 10, 0.68) 76%)',
        }}
      />

      <section
        style={{
          position: 'relative',
          zIndex: 10,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: '100vh',
          padding: '54px 16px 42px',
          width: '100%',
          maxWidth: 640,
          textAlign: 'center',
          pointerEvents: 'none',
        }}
      >
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: opening ? 0 : 1, y: 0 }}
          transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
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
            width: 'min(86vw, 520px)',
            height: 310,
            background: 'transparent',
            border: '1px solid transparent',
            borderRadius: 8,
          }}
        />

        <motion.p
          animate={{ opacity: opening ? 0 : 0.92 }}
          transition={{ duration: 0.45 }}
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
