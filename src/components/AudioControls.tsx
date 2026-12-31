import { useAppStore } from '../store/useAppStore'

export function AudioControls() {
  const muted = useAppStore((s) => s.muted)
  const volume = useAppStore((s) => s.volume)
  const quality = useAppStore((s) => s.quality)
  const audioUnlocked = useAppStore((s) => s.audioUnlocked)
  const toggleMute = useAppStore((s) => s.toggleMute)
  const setVolume = useAppStore((s) => s.setVolume)
  const setQuality = useAppStore((s) => s.setQuality)
  const unlockAudio = useAppStore((s) => s.unlockAudio)

  const handleMuteClick = () => {
    if (!audioUnlocked) {
      void unlockAudio()
    }
    toggleMute()
  }

  const handleVolumeChange = (value: number) => {
    if (!audioUnlocked) {
      void unlockAudio()
    }
    setVolume(value)
  }

  return (
    <aside className="hud-bar" aria-label="Audio controls">
      <button
        type="button"
        className="hud-icon-btn"
        onClick={handleMuteClick}
        aria-pressed={muted}
        aria-label={muted ? 'Unmute audio' : 'Mute audio'}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
          {muted ? (
            <>
              <line x1="22" y1="9" x2="16" y2="15" />
              <line x1="16" y1="9" x2="22" y2="15" />
            </>
          ) : (
            <>
              <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
              <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
            </>
          )}
        </svg>
        <span style={{ marginLeft: 5 }}>{muted ? 'Muted' : 'Sound'}</span>
      </button>
      <label className="sr-only" htmlFor="master-volume">
        Master volume
      </label>
      <input
        id="master-volume"
        className="hud-volume-slider"
        type="range"
        min={0}
        max={1}
        step={0.01}
        value={muted ? 0 : volume}
        onChange={(e) => handleVolumeChange(Number(e.target.value))}
        aria-label="Master volume"
      />
      <button
        type="button"
        className="hud-icon-btn"
        onClick={() => setQuality(quality === 'high' ? 'low' : 'high')}
        aria-label={`Render quality ${quality}, click to toggle`}
      >
        {quality === 'high' ? 'HQ' : 'LQ'}
      </button>
    </aside>
  )
}
