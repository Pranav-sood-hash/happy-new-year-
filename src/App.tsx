import { Suspense, lazy, useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { audioManager } from './audio/audioManager'
import type { Active3DMode } from './motion/sceneClock'
import { Intro } from './scenes/Intro'
import { Loading } from './scenes/Loading'
import { loadDraftFromDb, saveDraftToDb } from './storage/draftDb'
import { useAppStore } from './store/useAppStore'

const WinterCanvas3D = lazy(() => import('./components/WinterCanvas3D'))
const ScrollToLake = lazy(() =>
  import('./scenes/ScrollToLake').then((m) => ({ default: m.ScrollToLake }))
)
const Envelope = lazy(() =>
  import('./scenes/Envelope').then((m) => ({ default: m.Envelope }))
)
const LetterEditor = lazy(() =>
  import('./scenes/LetterEditor').then((m) => ({ default: m.LetterEditor }))
)
const SkyLantern = lazy(() =>
  import('./scenes/SkyLantern').then((m) => ({ default: m.SkyLantern }))
)
const Countdown = lazy(() =>
  import('./scenes/Countdown').then((m) => ({ default: m.Countdown }))
)
const Finale = lazy(() =>
  import('./scenes/Finale').then((m) => ({ default: m.Finale }))
)

export function App() {
  const scene = useAppStore((s) => s.scene)
  const draft = useAppStore((s) => s.draft)
  const draftHydrated = useAppStore((s) => s.draftHydrated)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const hydrateDraft = useAppStore((s) => s.hydrateDraft)
  const markDraftHydrated = useAppStore((s) => s.markDraftHydrated)
  const setReducedMotion = useAppStore((s) => s.setReducedMotion)
  const setTabHidden = useAppStore((s) => s.setTabHidden)

  const [canvasWarm, setCanvasWarm] = useState(
    scene !== 'intro' && scene !== 'loading'
  )

  useEffect(() => {
    if (scene === 'intro') {
      audioManager.prepareSongOnly()
    } else {
      audioManager.initSong()
    }
  }, [])

  useEffect(() => {
    if (scene === 'intro') return
    if (scene !== 'loading') {
      setCanvasWarm(true)
      return
    }
    const timer = window.setTimeout(() => {
      setCanvasWarm(true)
      void import('./scenes/ScrollToLake')
      void import('./scenes/Envelope')
    }, 180)
    return () => window.clearTimeout(timer)
  }, [scene])

  useEffect(() => {
    let active = true
    void loadDraftFromDb().then((saved) => {
      if (!active) return
      if (saved) {
        hydrateDraft(saved)
      } else {
        markDraftHydrated()
      }
    })
    return () => {
      active = false
    }
  }, [hydrateDraft, markDraftHydrated])

  useEffect(() => {
    if (!draftHydrated) return
    const timer = window.setTimeout(() => {
      void saveDraftToDb(draft)
    }, 180)
    return () => window.clearTimeout(timer)
  }, [draft, draftHydrated])

  useEffect(() => {
    if (!window.matchMedia) return
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const onChange = () => setReducedMotion(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [setReducedMotion])

  useEffect(() => {
    const onVisibilityChange = () => setTabHidden(document.hidden)
    document.addEventListener('visibilitychange', onVisibilityChange)
    return () => document.removeEventListener('visibilitychange', onVisibilityChange)
  }, [setTabHidden])

  const active3DMode: Active3DMode =
    scene === 'world'
      ? 'world'
      : scene === 'envelope'
      ? 'envelope'
      : scene === 'lantern'
      ? 'lantern'
      : scene === 'countdown'
      ? 'countdown'
      : scene === 'finale'
      ? 'finale'
      : 'idle'

  const canvasPaused = scene === 'intro' || scene === 'loading' || scene === 'editor'

  const envelopePhotos = useMemo(
    () =>
      draft.items
        .filter((item) => item.kind === 'photo' && item.src)
        .map((item) => item.src as string),
    [draft.items]
  )

  const transitionDuration = reducedMotion ? 0.28 : 0.98

  return (
    <>
      {canvasWarm && (
        <Suspense fallback={null}>
          <WinterCanvas3D
            mode={active3DMode}
            paused={canvasPaused}
            envelopePhotos={envelopePhotos}
          />
        </Suspense>
      )}

      <AnimatePresence mode="sync">
        <motion.div
          key={scene}
          initial={{ opacity: scene === 'intro' ? 1 : 0 }}
          animate={{ opacity: 1 }}
          exit={{
            opacity: 0,
            position: 'fixed',
            inset: 0,
            zIndex: 25,
            pointerEvents: 'none',
          }}
          transition={{ duration: transitionDuration, ease: [0.22, 1, 0.36, 1] }}
          style={{ position: 'relative', zIndex: 10, minHeight: '100vh' }}
        >
          <Suspense fallback={<div className="scene-shell" />}>
            {scene === 'intro' && <Intro />}
            {scene === 'loading' && <Loading />}
            {scene === 'world' && <ScrollToLake />}
            {scene === 'envelope' && <Envelope />}
            {scene === 'editor' && <LetterEditor />}
            {scene === 'lantern' && <SkyLantern />}
            {scene === 'countdown' && <Countdown />}
            {scene === 'finale' && <Finale />}
          </Suspense>
        </motion.div>
      </AnimatePresence>
    </>
  )
}

export default App
