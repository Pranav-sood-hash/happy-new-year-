import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'
import { motionState, resetWorldMotion } from '../motion/sceneClock'
import { useAppStore } from '../store/useAppStore'
import { World } from './World'

gsap.registerPlugin(ScrollTrigger)

export function ScrollToLake() {
  const setScene = useAppStore((s) => s.setScene)
  const unlockAudio = useAppStore((s) => s.unlockAudio)
  const reducedMotion = useAppStore((s) => s.reducedMotion)

  const containerRef = useRef<HTMLDivElement | null>(null)
  const stageRef = useRef<HTMLDivElement | null>(null)
  const lenisRef = useRef<Lenis | null>(null)
  const progressCallbacksRef = useRef<Set<(progress: number) => void>>(new Set())
  const [atDockEnd, setAtDockEnd] = useState(false)

  useEffect(() => {
    resetWorldMotion(reducedMotion)
    const container = containerRef.current
    const stage = stageRef.current
    if (!container || !stage) return

    let lenis: Lenis | null = null
    let tickLenis: ((time: number) => void) | null = null

    if (!reducedMotion) {
      lenis = new Lenis({
        duration: 1.25,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
      })
      lenisRef.current = lenis
      lenis.on('scroll', ScrollTrigger.update)
      tickLenis = (time: number) => {
        lenis?.raf(time * 1000)
      }
      gsap.ticker.add(tickLenis)
    }

    let lastDockEnd = false
    const trigger = ScrollTrigger.create({
      trigger: container,
      start: 'top top',
      end: 'bottom bottom',
      pin: stage,
      scrub: reducedMotion ? false : 1,
      onUpdate: (self) => {
        motionState.scrollProgress = self.progress
        progressCallbacksRef.current.forEach((cb) => cb(self.progress))
        const nextDock = self.progress >= 0.88
        if (nextDock !== lastDockEnd) {
          lastDockEnd = nextDock
          setAtDockEnd(nextDock)
        }
      },
    })

    return () => {
      trigger.kill()
      if (tickLenis) {
        gsap.ticker.remove(tickLenis)
      }
      if (lenis) {
        lenis.destroy()
      }
      lenisRef.current = null
    }
  }, [reducedMotion])

  const subscribeProgress = (cb: (progress: number) => void) => {
    progressCallbacksRef.current.add(cb)
    return () => {
      progressCallbacksRef.current.delete(cb)
    }
  }

  const handleQuickScrollToDock = () => {
    const container = containerRef.current
    if (!container) return
    const targetY = container.offsetTop + container.offsetHeight - window.innerHeight
    if (lenisRef.current && !reducedMotion) {
      lenisRef.current.scrollTo(targetY, { duration: 2.2 })
      return
    }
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
        backgroundColor: 'transparent',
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
          atDockEnd={atDockEnd}
          subscribeProgress={subscribeProgress}
          onReachDockClick={() => void handleOpenEnvelope()}
          onQuickScrollToDock={handleQuickScrollToDock}
        />
      </div>
    </main>
  )
}
