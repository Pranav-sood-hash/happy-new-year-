import { Suspense, lazy, useEffect } from 'react'
import { AudioControls } from './components/AudioControls'
import { Loading } from './scenes/Loading'
import { loadDraftFromDb, saveDraftToDb } from './storage/draftDb'
import { useAppStore } from './store/useAppStore'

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
  const hydrateDraft = useAppStore((s) => s.hydrateDraft)
  const markDraftHydrated = useAppStore((s) => s.markDraftHydrated)
  const setReducedMotion = useAppStore((s) => s.setReducedMotion)
  const setTabHidden = useAppStore((s) => s.setTabHidden)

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

  return (
    <>
      <AudioControls />
      <Suspense fallback={<div className="scene-shell" />}>
        {scene === 'loading' && <Loading />}
        {scene === 'world' && <ScrollToLake />}
        {scene === 'envelope' && <Envelope />}
        {scene === 'editor' && <LetterEditor />}
        {scene === 'lantern' && <SkyLantern />}
        {scene === 'countdown' && <Countdown />}
        {scene === 'finale' && <Finale />}
      </Suspense>
    </>
  )
}

export default App
