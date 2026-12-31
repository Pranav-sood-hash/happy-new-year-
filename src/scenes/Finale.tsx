import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { motion } from 'framer-motion'
import { toPng } from 'html-to-image'
import { jsPDF } from 'jspdf'
import { APP_CONFIG } from '../config'
import { audioManager } from '../audio/audioManager'
import { useAppStore } from '../store/useAppStore'
import { WinterLandscapeSvg } from '../components/WinterLandscapeSvg'
import { LetterSheet } from '../components/LetterSheet'

const WinterCanvas3D = lazy(() => import('../components/WinterCanvas3D'))

const CAPTION_LINES = [
  'Happy New Year!',
  "Here's to another year of beautiful memories, unexpected adventures, endless possibilities and moments worth remembering.",
  'May this year bring you happiness, courage, love and everything your heart has been waiting for.',
  "Here's to a new chapter!",
]

const CAPTION_DURATIONS_MS = [2000, 6200, 5800, 2600]

export function Finale() {
  const draft = useAppStore((s) => s.draft)
  const setScene = useAppStore((s) => s.setScene)
  const unlockAudio = useAppStore((s) => s.unlockAudio)
  const audioUnlocked = useAppStore((s) => s.audioUnlocked)
  const muted = useAppStore((s) => s.muted)
  const volume = useAppStore((s) => s.volume)
  const reducedMotion = useAppStore((s) => s.reducedMotion)
  const tabHidden = useAppStore((s) => s.tabHidden)

  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  )
  const [viewportWidth, setViewportWidth] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  )
  const [showYear, setShowYear] = useState(reducedMotion)
  const [voiceState, setVoiceState] = useState<'idle' | 'playing' | 'paused' | 'ended'>('idle')
  const [captionIndex, setCaptionIndex] = useState(0)
  const [exportStatus, setExportStatus] = useState<string | null>(null)
  const [exporting, setExporting] = useState(false)

  const exportSheetRef = useRef<HTMLDivElement | null>(null)
  const voiceAudioRef = useRef<HTMLAudioElement | null>(null)
  const captionTimerRef = useRef<number | null>(null)
  const voiceModeRef = useRef<'mp3' | 'speech' | 'timer'>('timer')

  useEffect(() => {
    const onResize = () => {
      setViewportWidth(window.innerWidth)
      setIsMobile(window.innerWidth < 768)
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  useEffect(() => {
    audioManager.setSceneMix('finale')
    const yearTimer = window.setTimeout(() => setShowYear(true), reducedMotion ? 100 : 1250)
    const fireworkTimer = window.setInterval(() => {
      if (!tabHidden && audioUnlocked && !muted) {
        audioManager.playFireworkBurst(0.45)
      }
    }, 3400)
    return () => {
      window.clearTimeout(yearTimer)
      window.clearInterval(fireworkTimer)
    }
  }, [audioUnlocked, muted, reducedMotion, tabHidden])

  const stopCaptionSequence = () => {
    if (captionTimerRef.current !== null) {
      window.clearTimeout(captionTimerRef.current)
      captionTimerRef.current = null
    }
  }

  const runCaptionSequence = (startIndex: number) => {
    stopCaptionSequence()
    setCaptionIndex(startIndex)
    const stepNext = (idx: number) => {
      if (idx >= CAPTION_LINES.length - 1) {
        captionTimerRef.current = window.setTimeout(() => {
          if (voiceModeRef.current === 'timer') {
            setVoiceState('ended')
            audioManager.setVoiceDucking(false)
          }
        }, CAPTION_DURATIONS_MS[idx])
        return
      }
      captionTimerRef.current = window.setTimeout(() => {
        setCaptionIndex(idx + 1)
        stepNext(idx + 1)
      }, CAPTION_DURATIONS_MS[idx])
    }
    stepNext(startIndex)
  }

  const stopAllVoice = () => {
    stopCaptionSequence()
    if (voiceAudioRef.current) {
      voiceAudioRef.current.pause()
      voiceAudioRef.current.currentTime = 0
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel()
    }
    audioManager.setVoiceDucking(false)
  }

  useEffect(() => {
    return () => {
      stopAllVoice()
    }
  }, [])

  useEffect(() => {
    if (voiceAudioRef.current) {
      voiceAudioRef.current.muted = muted
      voiceAudioRef.current.volume = volume
    }
  }, [muted, volume])

  useEffect(() => {
    if (tabHidden && voiceState === 'playing') {
      setVoiceState('paused')
      stopCaptionSequence()
      audioManager.setVoiceDucking(false)
      if (voiceModeRef.current === 'mp3' && voiceAudioRef.current) {
        voiceAudioRef.current.pause()
      } else if (voiceModeRef.current === 'speech' && 'speechSynthesis' in window) {
        window.speechSynthesis.pause()
      }
    }
  }, [tabHidden, voiceState])

  const startVoiceFromBeginning = async () => {
    stopAllVoice()
    if (!audioUnlocked) {
      await unlockAudio()
    }
    audioManager.setVoiceDucking(true)
    setVoiceState('playing')
    setCaptionIndex(0)

    const voiceUrl = await audioManager.checkVoiceAsset()
    if (voiceUrl) {
      voiceModeRef.current = 'mp3'
      const audio = new Audio(voiceUrl)
      audio.muted = muted
      audio.volume = volume
      voiceAudioRef.current = audio
      audio.onended = () => {
        setVoiceState('ended')
        audioManager.setVoiceDucking(false)
        stopCaptionSequence()
      }
      runCaptionSequence(0)
      try {
        await audio.play()
        return
      } catch {
        voiceAudioRef.current = null
      }
    }

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      voiceModeRef.current = 'speech'
      const utterance = new SpeechSynthesisUtterance(APP_CONFIG.finale.voiceoverText)
      utterance.rate = 0.94
      utterance.pitch = 1.02
      utterance.volume = muted ? 0 : volume
      const voices = window.speechSynthesis.getVoices()
      const preferred = voices.find(
        (v) => v.lang.startsWith('en') && /natural|aria|samantha|google/i.test(v.name)
      )
      if (preferred) {
        utterance.voice = preferred
      }
      utterance.onend = () => {
        setVoiceState('ended')
        audioManager.setVoiceDucking(false)
        stopCaptionSequence()
      }
      utterance.onerror = () => {
        voiceModeRef.current = 'timer'
      }
      runCaptionSequence(0)
      window.speechSynthesis.speak(utterance)
      return
    }

    voiceModeRef.current = 'timer'
    runCaptionSequence(0)
  }

  const handlePlayOrResume = async () => {
    if (voiceState === 'paused') {
      audioManager.setVoiceDucking(true)
      setVoiceState('playing')
      if (voiceModeRef.current === 'mp3' && voiceAudioRef.current) {
        await voiceAudioRef.current.play().catch(() => {})
      } else if (voiceModeRef.current === 'speech' && 'speechSynthesis' in window) {
        window.speechSynthesis.resume()
      }
      runCaptionSequence(captionIndex)
      return
    }
    await startVoiceFromBeginning()
  }

  const handlePause = () => {
    if (voiceState !== 'playing') return
    setVoiceState('paused')
    stopCaptionSequence()
    audioManager.setVoiceDucking(false)
    if (voiceModeRef.current === 'mp3' && voiceAudioRef.current) {
      voiceAudioRef.current.pause()
    } else if (voiceModeRef.current === 'speech' && 'speechSynthesis' in window) {
      window.speechSynthesis.pause()
    }
  }

  const handleReplayVoice = () => {
    void startVoiceFromBeginning()
  }

  const previewScale = useMemo(() => {
    const availW = Math.min(580, viewportWidth - 36)
    return Math.min(availW / 580, isMobile ? 0.62 : 0.84)
  }, [isMobile, viewportWidth])

  const captureLetterPng = async (): Promise<string> => {
    const node = exportSheetRef.current
    if (!node) throw new Error('Letter keepsake not ready.')
    if (document.fonts && document.fonts.ready) {
      await document.fonts.ready
    }
    return toPng(node, {
      pixelRatio: 2,
      cacheBust: true,
      width: 580,
      height: 740,
      backgroundColor: '#F5E9D3',
    })
  }

  const handleSavePng = async () => {
    if (exporting) return
    setExporting(true)
    setExportStatus('Preparing PNG...')
    try {
      const dataUrl = await captureLetterPng()
      const link = document.createElement('a')
      link.download = 'new-year-2027-letter.png'
      link.href = dataUrl
      link.click()
      setExportStatus('Saved PNG keepsake.')
    } catch {
      setExportStatus('Could not export PNG.')
    } finally {
      setExporting(false)
    }
  }

  const handleSavePdf = async () => {
    if (exporting) return
    setExporting(true)
    setExportStatus('Preparing PDF...')
    try {
      const dataUrl = await captureLetterPng()
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: [580, 740],
      })
      pdf.addImage(dataUrl, 'PNG', 0, 0, 580, 740)
      pdf.save('new-year-2027-letter.pdf')
      setExportStatus('Saved PDF keepsake.')
    } catch {
      setExportStatus('Could not export PDF.')
    } finally {
      setExporting(false)
    }
  }

  const handleReplayStory = () => {
    stopAllVoice()
    setScene('world')
  }

  const handleEditLetter = () => {
    stopAllVoice()
    setScene('editor')
  }

  return (
    <main
      className="scene-shell"
      data-scene="finale"
      style={{
        minHeight: '100vh',
        position: 'relative',
        overflowX: 'hidden',
        backgroundColor: 'var(--color-black)',
      }}
    >
      <div
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 1,
          pointerEvents: 'none',
        }}
      >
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
            zoom: isMobile ? 1.06 : 1.08,
            showCouple: true,
            showVillageLights: true,
          }}
        />
        <Suspense fallback={null}>
          <WinterCanvas3D
            mode="finale"
            fireworksMode="finale"
            goldRain
            waterReflectionIntensity={1}
            starBoost={0.78}
            waterTopOffset={isMobile ? -2.4 : -1.9}
          />
        </Suspense>
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(180deg, rgba(5, 6, 10, 0.36) 0%, rgba(5, 6, 10, 0.25) 45%, rgba(5, 6, 10, 0.72) 100%)',
          }}
        />
      </div>

      <div
        style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: 1080,
          margin: '0 auto',
          padding: isMobile ? '68px 16px 56px' : '74px 28px 68px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 32,
        }}
      >
        <header style={{ textAlign: 'center', maxWidth: 760 }}>
          <motion.h1
            initial={{
              opacity: reducedMotion ? 1 : 0,
              clipPath: reducedMotion ? 'inset(0 0% 0 0)' : 'inset(0 100% 0 0)',
            }}
            animate={{ opacity: 1, clipPath: 'inset(0 0% 0 0)' }}
            transition={{ duration: reducedMotion ? 0.3 : 1.35, ease: [0.22, 1, 0.36, 1] }}
            style={{
              margin: '0 0 8px',
              fontFamily: 'var(--font-hand-dancing)',
              fontSize: 'clamp(2.8rem, 8.5vw, 5.2rem)',
              fontWeight: 700,
              lineHeight: 1.08,
              color: 'var(--color-gold)',
              textShadow: '0 4px 26px rgba(242, 166, 90, 0.45)',
            }}
          >
            Happy New Year!
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: showYear ? 1 : 0, y: showYear ? 0 : 10 }}
            transition={{ duration: 0.7 }}
            style={{
              margin: 0,
              fontFamily: 'var(--font-display)',
              fontSize: 'clamp(2rem, 5vw, 3.4rem)',
              fontWeight: 600,
              letterSpacing: '0.24em',
              color: 'var(--color-cream)',
              textShadow: '0 0 24px rgba(232, 201, 138, 0.4)',
            }}
          >
            {APP_CONFIG.toYear}
          </motion.p>
        </header>

        <section
          aria-label="New Year voice message"
          style={{
            width: 'min(94vw, 680px)',
            padding: '20px 22px',
            backgroundColor: 'rgba(5, 6, 10, 0.84)',
            border: '1px solid var(--color-gold-hairline)',
            borderRadius: 'var(--radius-sm)',
            textAlign: 'center',
            display: 'grid',
            gap: 14,
          }}
        >
          <p
            aria-live="polite"
            style={{
              margin: 0,
              minHeight: 54,
              display: 'grid',
              placeItems: 'center',
              fontFamily: 'var(--font-display)',
              fontStyle: 'italic',
              fontSize: 'clamp(1.1rem, 2.3vw, 1.32rem)',
              lineHeight: 1.45,
              color: 'var(--color-cream)',
            }}
          >
            {voiceState === 'idle'
              ? `“${CAPTION_LINES[0]}”`
              : `“${CAPTION_LINES[captionIndex] ?? CAPTION_LINES[0]}”`}
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            {voiceState === 'playing' ? (
              <button type="button" className="btn-gold" onClick={handlePause}>
                Pause Voice
              </button>
            ) : (
              <button
                type="button"
                className="btn-gold btn-gold-primary"
                onClick={() => void handlePlayOrResume()}
              >
                {voiceState === 'paused' ? 'Resume Voice' : 'Play Message'}
              </button>
            )}
            <button type="button" className="btn-gold" onClick={handleReplayVoice}>
              Replay Voice
            </button>
          </div>
        </section>

        <section
          aria-label="Finished letter keepsake"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
          }}
        >
          <div
            style={{
              width: 580 * previewScale,
              height: 740 * previewScale,
              position: 'relative',
            }}
          >
            <div
              style={{
                width: 580,
                height: 740,
                transform: `scale(${previewScale})`,
                transformOrigin: 'top left',
              }}
            >
              <LetterSheet draft={draft} editable={false} />
            </div>
          </div>

          <div
            aria-hidden="true"
            style={{
              position: 'fixed',
              left: 0,
              top: 0,
              width: 0,
              height: 0,
              overflow: 'hidden',
              pointerEvents: 'none',
              zIndex: -1,
            }}
          >
            <LetterSheet draft={draft} editable={false} sheetRef={exportSheetRef} />
          </div>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
            <button
              type="button"
              className="btn-gold btn-gold-primary"
              disabled={exporting}
              onClick={() => void handleSavePng()}
            >
              {APP_CONFIG.finale.savePngLabel}
            </button>
            <button
              type="button"
              className="btn-gold"
              disabled={exporting}
              onClick={() => void handleSavePdf()}
            >
              {APP_CONFIG.finale.savePdfLabel}
            </button>
            <button type="button" className="btn-gold" onClick={handleEditLetter}>
              {APP_CONFIG.finale.editLabel}
            </button>
          </div>

          {exportStatus && (
            <p
              role="status"
              style={{
                margin: 0,
                fontFamily: 'var(--font-system)',
                fontSize: '0.84rem',
                color: 'var(--color-gold)',
              }}
            >
              {exportStatus}
            </p>
          )}
        </section>

        <footer
          style={{
            marginTop: 12,
            textAlign: 'center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 18,
            padding: '22px 20px',
            backgroundColor: 'rgba(5, 6, 10, 0.78)',
            borderTop: '1px solid var(--color-gold-soft)',
            width: 'min(92vw, 640px)',
          }}
        >
          <p
            style={{
              margin: 0,
              fontFamily: 'var(--font-display)',
              fontStyle: 'italic',
              fontSize: 'clamp(1.2rem, 2.8vw, 1.55rem)',
              color: 'var(--color-cream)',
            }}
          >
            {APP_CONFIG.finale.closingLine}
          </p>
          <button type="button" className="btn-gold" onClick={handleReplayStory}>
            {APP_CONFIG.finale.replayLabel}
          </button>
        </footer>
      </div>
    </main>
  )
}
