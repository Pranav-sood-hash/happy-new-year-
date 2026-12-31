import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useAppStore } from '../store/useAppStore'
import { World } from './World'

gsap.registerPlugin(ScrollTrigger)

export function ScrollToLake() {
  const setScene = useAppStore((s) => s.setScene)
  const unlockAudio = useAppStore((s) => s.unlockAudio)
  const reducedMotion = useAppStore((s) => s.reducedMotion)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const [scrollProgress, setScrollProgress] = useState(0)

  useEffect(() => {
    const container = containerRef.current
    const stage = stageRef.current
    if (!container || !stage) return

    const trigger = ScrollTrigger.create({
      trigger: container,
      start: 'top top',
      end: 'bottom bottom',
      pin: stage,
      scrub: reducedMotion ? false : 0.45,
      onUpdate: (self) => {
        setScrollProgress(self.progress)
      },
    })

    return () => {
      trigger.kill()
    }
  }, [reducedMotion])

  const handleQuickScrollToDock = () => {
    const container = containerRef.current
    if (!container) return
    const targetY = container.offsetTop + container.offsetHeight - window.innerHeight
    window.scrollTo({
      top: targetY,
      behavior: reducedMotion ? 'auto' : 'smooth',
    })
  }

  const handleOpenEnvelope = async () => {
    await unlockAudio()
    setScene('envelope')
  }

  return (
    <main
      className="scene-shell"
      data-scene="world"
      ref={containerRef}
      style={{
        height: '360vh',
        position: 'relative',
        backgroundColor: 'var(--color-black)',
      }}
    >
      <div
        ref={stageRef}
        style={{
          width: '100%',
          height: '100vh',
          position: 'relative',
        }}
      >
        <World
          scrollProgress={scrollProgress}
          onReachDockClick={() => void handleOpenEnvelope()}
          onQuickScrollToDock={handleQuickScrollToDock}
        />
      </div>
    </main>
  )
}
