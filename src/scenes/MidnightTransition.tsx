import { motion } from 'framer-motion'
import { useAppStore } from '../store/useAppStore'

interface MidnightTransitionProps {
  progress: number
  standalone?: boolean
}

export function MidnightTransition({
  progress,
  standalone = false,
}: MidnightTransitionProps) {
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const clamped = Math.max(0, Math.min(1, progress))

  return (
    <div
      data-scene={standalone ? 'midnight' : undefined}
      aria-hidden={!standalone}
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 8,
        backgroundColor: `rgba(5, 6, 10, ${clamped * 0.72})`,
        transition: reducedMotion ? 'background-color 0.5s ease' : undefined,
      }}
    >
      <motion.div
        animate={{
          opacity: clamped > 0.25 && clamped < 0.85 ? 0.8 : 0,
        }}
        transition={{ duration: 0.6 }}
        style={{
          position: 'absolute',
          bottom: '12%',
          left: '50%',
          transform: 'translateX(-50%)',
          textAlign: 'center',
          width: 'min(86vw, 420px)',
        }}
      >
        <p
          style={{
            margin: 0,
            fontFamily: 'var(--font-display)',
            fontStyle: 'italic',
            fontSize: 'clamp(1.05rem, 2.5vw, 1.35rem)',
            letterSpacing: '0.08em',
            color: 'rgba(232, 201, 138, 0.76)',
          }}
        >
          Midnight draws near...
        </p>
      </motion.div>
    </div>
  )
}
