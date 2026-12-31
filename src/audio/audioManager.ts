import type { SceneId } from '../types/app'

interface TrackAssets {
  wind: string | null
  lake: string | null
  firework: string | null
  voice: string | null
}

const SONG_BASE_VOLUME = 0.78
const SONG_COUNTDOWN_VOLUME = 0.24
const SONG_VOICE_VOLUME = 0.16

class AudioManager {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private windGain: GainNode | null = null
  private lakeGain: GainNode | null = null
  private musicFallbackGain: GainNode | null = null
  private unlocked = false
  private currentScene: SceneId = 'loading'
  private musicTimer: number | null = null
  private chordStep = 0
  private noiseBuffer: AudioBuffer | null = null
  private externalAssets: TrackAssets = {
    wind: null,
    lake: null,
    firework: null,
    voice: null,
  }
  private voiceDucking = false
  private probed = false
  private externalPlayers: Partial<Record<keyof TrackAssets, HTMLAudioElement>> = {}

  private songAudio: HTMLAudioElement | null = null
  private songInitialized = false
  private songStarted = false
  private songFailed = false
  private songFirstFadeDone = false
  private songDeferred = false
  private songRampRaf = 0
  private gestureBound = false
  private lifecycleBound = false
  private removeGestureListeners: (() => void) | null = null

  public prepareSongOnly(): void {
    if (typeof window === 'undefined' || this.songInitialized) return
    this.songInitialized = true
    this.songDeferred = true

    const audio = new Audio('/audio/song.mp3')
    audio.loop = true
    audio.preload = 'auto'
    audio.volume = 0
    audio.addEventListener('error', () => {
      this.songFailed = true
      if (this.unlocked) {
        this.startFallbackMusic()
      }
    })
    this.songAudio = audio
    this.bindLifecycleResume()
  }

  public initSong(): void {
    if (typeof window === 'undefined') return
    if (!this.songInitialized) {
      this.prepareSongOnly()
    }
    this.songDeferred = false
    this.bindGestureFallback()
    void this.tryStartSong(2000)
  }

  public async unlockContextOnly(): Promise<void> {
    this.prepareSongOnly()
    const ctx = this.ensureContext()
    if (!ctx) return
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {})
    }
    if (!this.unlocked) {
      this.unlocked = true
      await this.probePublicAudio()
      this.startAmbientLayers()
    }
    this.applySceneMix(this.currentScene)
  }

  public async startSongWithCrossfade(fadeMs = 2000): Promise<void> {
    this.prepareSongOnly()
    this.songDeferred = false
    this.bindGestureFallback()
    await this.tryStartSong(fadeMs)
  }

  public isAudioUnlocked(): boolean {
    return this.unlocked
  }

  public isSongPlaying(): boolean {
    return this.songStarted || this.songFailed
  }

  private bindGestureFallback(): void {
    if (this.gestureBound || typeof window === 'undefined') return
    this.gestureBound = true
    const removeAll = () => {
      window.removeEventListener('pointerdown', onFirstGesture, true)
      window.removeEventListener('touchstart', onFirstGesture, true)
      window.removeEventListener('click', onFirstGesture, true)
      window.removeEventListener('keydown', onFirstGesture, true)
      this.removeGestureListeners = null
    }
    const onFirstGesture = () => {
      void this.unlock()
    }
    this.removeGestureListeners = removeAll
    window.addEventListener('pointerdown', onFirstGesture, { capture: true, passive: true })
    window.addEventListener('touchstart', onFirstGesture, { capture: true, passive: true })
    window.addEventListener('click', onFirstGesture, { capture: true, passive: true })
    window.addEventListener('keydown', onFirstGesture, { capture: true })
  }

  private bindLifecycleResume(): void {
    if (this.lifecycleBound || typeof window === 'undefined') return
    this.lifecycleBound = true

    const resumeIfNeeded = () => {
      if (document.hidden || this.songFailed) return
      if (this.ctx && this.unlocked && this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {})
      }
      if (this.songAudio && this.songStarted && this.songAudio.paused) {
        void this.songAudio
          .play()
          .then(() => {
            this.rampSongVolume(this.getTargetSongVolume(), 550)
          })
          .catch(() => {})
      }
    }

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.setTabHidden(true)
      } else {
        this.setTabHidden(false)
        resumeIfNeeded()
      }
    })
    window.addEventListener('focus', resumeIfNeeded)
    window.addEventListener('pageshow', resumeIfNeeded)
  }

  private getTargetSongVolume(): number {
    if (this.voiceDucking) return SONG_VOICE_VOLUME
    if (this.currentScene === 'countdown') return SONG_COUNTDOWN_VOLUME
    return SONG_BASE_VOLUME
  }

  private rampSongVolume(target: number, durationMs: number): void {
    const audio = this.songAudio
    if (!audio || this.songFailed) return
    if (this.songRampRaf) {
      cancelAnimationFrame(this.songRampRaf)
      this.songRampRaf = 0
    }
    const startVol = audio.volume
    const clampedTarget = Math.max(0, Math.min(1, target))
    if (durationMs <= 0) {
      audio.volume = clampedTarget
      return
    }
    const startTime = performance.now()
    const step = (now: number) => {
      if (!this.songAudio) return
      const t = Math.min(1, (now - startTime) / durationMs)
      const eased = 1 - Math.pow(1 - t, 2)
      this.songAudio.volume = Math.max(
        0,
        Math.min(1, startVol + (clampedTarget - startVol) * eased)
      )
      if (t < 1) {
        this.songRampRaf = requestAnimationFrame(step)
      } else {
        this.songRampRaf = 0
      }
    }
    this.songRampRaf = requestAnimationFrame(step)
  }

  private async tryStartSong(overrideFadeMs?: number): Promise<void> {
    if (!this.songAudio || this.songFailed || this.songDeferred) return
    if (!this.songAudio.paused && this.songStarted) return
    try {
      await this.songAudio.play()
      this.songStarted = true
      this.removeGestureListeners?.()
      const fadeMs = overrideFadeMs ?? (this.songFirstFadeDone ? 600 : 2000)
      this.songFirstFadeDone = true
      this.rampSongVolume(this.getTargetSongVolume(), fadeMs)
    } catch {
      return
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtor) return null
      this.ctx = new AudioCtor()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = 1
      this.masterGain.connect(this.ctx.destination)

      this.windGain = this.ctx.createGain()
      this.windGain.gain.value = 0
      this.windGain.connect(this.masterGain)

      this.lakeGain = this.ctx.createGain()
      this.lakeGain.gain.value = 0
      this.lakeGain.connect(this.masterGain)

      this.musicFallbackGain = this.ctx.createGain()
      this.musicFallbackGain.gain.value = 0
      this.musicFallbackGain.connect(this.masterGain)
    }
    return this.ctx
  }

  private async probePublicAudio(): Promise<void> {
    if (this.probed) return
    this.probed = true
    const files: Array<[keyof TrackAssets, string]> = [
      ['wind', '/audio/wind.mp3'],
      ['lake', '/audio/lake.mp3'],
      ['firework', '/audio/firework.mp3'],
      ['voice', '/audio/voice.mp3'],
    ]
    await Promise.all(
      files.map(async ([key, url]) => {
        try {
          const res = await fetch(url, { method: 'HEAD' })
          const contentType = res.headers.get('content-type') || ''
          if (res.ok && contentType.startsWith('audio/')) {
            this.externalAssets[key] = url
          }
        } catch {
          this.externalAssets[key] = null
        }
      })
    )
  }

  public async checkVoiceAsset(): Promise<string | null> {
    await this.probePublicAudio()
    return this.externalAssets.voice
  }

  public async unlock(): Promise<void> {
    this.initSong()
    await this.tryStartSong()
    const ctx = this.ensureContext()
    if (!ctx) return
    if (ctx.state === 'suspended') {
      await ctx.resume().catch(() => {})
    }
    if (!this.unlocked) {
      this.unlocked = true
      await this.probePublicAudio()
      this.startAmbientLayers()
    }
    this.applySceneMix(this.currentScene)
  }

  public setTabHidden(hidden: boolean): void {
    if (hidden) {
      if (this.ctx && this.unlocked && this.ctx.state === 'running') {
        void this.ctx.suspend()
      }
      if (this.songAudio && !this.songAudio.paused) {
        this.songAudio.pause()
      }
      Object.values(this.externalPlayers).forEach((el) => {
        if (el && !el.paused) el.pause()
      })
    } else {
      if (this.ctx && this.unlocked && this.ctx.state === 'suspended') {
        void this.ctx.resume()
      }
      if (this.songAudio && this.songStarted && !this.songFailed && this.songAudio.paused) {
        void this.songAudio
          .play()
          .then(() => {
            this.rampSongVolume(this.getTargetSongVolume(), 550)
          })
          .catch(() => {})
      }
      Object.entries(this.externalPlayers).forEach(([key, el]) => {
        if (el && key !== 'voice' && key !== 'firework') {
          void el.play().catch(() => {})
        }
      })
    }
  }

  public setSceneMix(scene: SceneId): void {
    this.currentScene = scene
    if (this.songStarted && !this.songFailed) {
      this.rampSongVolume(this.getTargetSongVolume(), scene === 'countdown' ? 650 : 1100)
    }
    if (!this.unlocked) return
    this.applySceneMix(scene)
  }

  public setVoiceDucking(ducking: boolean): void {
    this.voiceDucking = ducking
    if (this.songStarted && !this.songFailed) {
      this.rampSongVolume(this.getTargetSongVolume(), ducking ? 550 : 1100)
    }
    if (!this.unlocked) return
    this.applySceneMix(this.currentScene)
  }

  private applySceneMix(scene: SceneId): void {
    if (!this.ctx || !this.windGain || !this.lakeGain || !this.musicFallbackGain) return
    const now = this.ctx.currentTime
    const mix: Record<SceneId, { wind: number; lake: number; fallback: number }> = {
      intro: { wind: 0, lake: 0, fallback: 0 },
      loading: { wind: 0, lake: 0, fallback: 0 },
      world: { wind: 0.055, lake: 0.048, fallback: 0.09 },
      envelope: { wind: 0.032, lake: 0.038, fallback: 0.1 },
      editor: { wind: 0.02, lake: 0.024, fallback: 0.07 },
      lantern: { wind: 0.048, lake: 0.018, fallback: 0.14 },
      countdown: { wind: 0.022, lake: 0.01, fallback: 0.06 },
      finale: { wind: 0.032, lake: 0.032, fallback: 0.14 },
    }
    const target = mix[scene]
    const duckFactor = this.voiceDucking ? 0.3 : 1
    const crossfadeTC = 0.55
    this.windGain.gain.cancelScheduledValues(now)
    this.lakeGain.gain.cancelScheduledValues(now)
    this.musicFallbackGain.gain.cancelScheduledValues(now)
    this.windGain.gain.setTargetAtTime(target.wind * duckFactor, now, crossfadeTC)
    this.lakeGain.gain.setTargetAtTime(target.lake * duckFactor, now, crossfadeTC)
    this.musicFallbackGain.gain.setTargetAtTime(
      this.songFailed ? target.fallback * duckFactor : 0,
      now,
      crossfadeTC
    )

    const extWeights = { wind: 0.18, lake: 0.16 }
    ;(['wind', 'lake'] as const).forEach((key) => {
      const el = this.externalPlayers[key]
      if (!el) return
      const targetVol = extWeights[key] * duckFactor
      el.volume = Math.max(0, Math.min(1, targetVol))
    })
  }

  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.noiseBuffer) return this.noiseBuffer
    const length = ctx.sampleRate * 4
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let lastOut = 0
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1
      data[i] = (lastOut + 0.03 * white) / 1.03
      lastOut = data[i]
      data[i] *= 2.4
    }
    this.noiseBuffer = buffer
    return buffer
  }

  private startLoopAsset(key: 'wind' | 'lake', baseVol: number): boolean {
    const url = this.externalAssets[key]
    if (!url) return false
    const audio = new Audio(url)
    audio.loop = true
    audio.volume = baseVol
    void audio.play().catch(() => {})
    this.externalPlayers[key] = audio
    return true
  }

  private startFallbackMusic(): void {
    if (!this.ctx || !this.musicFallbackGain || this.musicTimer !== null) return
    const chords = [
      [220, 277.18, 329.63, 440],
      [196, 246.94, 293.66, 392],
      [174.61, 220, 261.63, 349.23],
      [164.81, 207.65, 246.94, 329.63],
    ]
    const playWarmChord = () => {
      if (
        !this.ctx ||
        !this.musicFallbackGain ||
        !this.unlocked ||
        !this.songFailed ||
        this.ctx.state !== 'running'
      ) {
        return
      }
      const notes = chords[this.chordStep % chords.length]
      this.chordStep += 1
      const now = this.ctx.currentTime
      notes.forEach((freq, idx) => {
        if (!this.ctx || !this.musicFallbackGain) return
        const osc = this.ctx.createOscillator()
        const gain = this.ctx.createGain()
        osc.type = idx === 0 ? 'sine' : 'triangle'
        osc.frequency.value = freq
        const start = now + idx * 0.14
        gain.gain.setValueAtTime(0.0001, start)
        gain.gain.exponentialRampToValueAtTime(0.04 / notes.length, start + 1.1)
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 4.4)
        osc.connect(gain)
        gain.connect(this.musicFallbackGain)
        osc.start(start)
        osc.stop(start + 4.6)
      })
    }
    playWarmChord()
    this.musicTimer = window.setInterval(playWarmChord, 4200)
  }

  private startAmbientLayers(): void {
    const ctx = this.ctx
    if (!ctx || !this.windGain || !this.lakeGain) return

    if (!this.startLoopAsset('wind', 0.18)) {
      const windSource = ctx.createBufferSource()
      windSource.buffer = this.getNoiseBuffer(ctx)
      windSource.loop = true
      const windFilter = ctx.createBiquadFilter()
      windFilter.type = 'bandpass'
      windFilter.frequency.value = 340
      windFilter.Q.value = 1.4
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.09
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = 140
      lfo.connect(lfoGain)
      lfoGain.connect(windFilter.frequency)
      windSource.connect(windFilter)
      windFilter.connect(this.windGain)
      lfo.start()
      windSource.start()
    }

    if (!this.startLoopAsset('lake', 0.16)) {
      const lakeSource = ctx.createBufferSource()
      lakeSource.buffer = this.getNoiseBuffer(ctx)
      lakeSource.loop = true
      const lakeFilter = ctx.createBiquadFilter()
      lakeFilter.type = 'lowpass'
      lakeFilter.frequency.value = 260
      const lapLfo = ctx.createOscillator()
      lapLfo.frequency.value = 0.22
      const lapGain = ctx.createGain()
      lapGain.gain.value = 95
      lapLfo.connect(lapGain)
      lapGain.connect(lakeFilter.frequency)
      lakeSource.connect(lakeFilter)
      lakeFilter.connect(this.lakeGain)
      lapLfo.start()
      lakeSource.start()
    }

    if (this.songFailed) {
      this.startFallbackMusic()
    }
  }

  public playChime(pitchMultiplier = 1): void {
    if (!this.unlocked || !this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const sub = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    sub.type = 'triangle'
    osc.frequency.value = 587.33 * pitchMultiplier
    sub.frequency.value = 880 * pitchMultiplier
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(0.075, now + 0.04)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.35)
    osc.connect(gain)
    sub.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    sub.start(now)
    osc.stop(now + 1.4)
    sub.stop(now + 1.4)
  }

  public playPaperOpen(): void {
    if (!this.unlocked || !this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    const src = this.ctx.createBufferSource()
    src.buffer = this.getNoiseBuffer(this.ctx)
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(900, now)
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.28)
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(0.065, now + 0.06)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)
    src.start(now)
    src.stop(now + 0.38)
  }

  public playTick(step = 1): void {
    if (!this.unlocked || !this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    const baseFreq = step === 1 ? 740 : step === 2 ? 620 : 520
    osc.frequency.setValueAtTime(baseFreq, now)
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.14)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2)
    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.22)
  }

  public playFireworkBurst(intensity = 1): void {
    if (!this.unlocked || !this.ctx || !this.masterGain) return
    if (this.externalAssets.firework) {
      const audio = new Audio(this.externalAssets.firework)
      audio.volume = Math.min(0.32, 0.26 * intensity)
      void audio.play().catch(() => {})
      return
    }
    const now = this.ctx.currentTime
    const boomOsc = this.ctx.createOscillator()
    const boomGain = this.ctx.createGain()
    boomOsc.type = 'sine'
    boomOsc.frequency.setValueAtTime(128, now)
    boomOsc.frequency.exponentialRampToValueAtTime(38, now + 0.42)
    boomGain.gain.setValueAtTime(0.001, now)
    boomGain.gain.exponentialRampToValueAtTime(0.095 * intensity, now + 0.025)
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.52)
    boomOsc.connect(boomGain)
    boomGain.connect(this.masterGain)
    boomOsc.start(now)
    boomOsc.stop(now + 0.55)

    const crackle = this.ctx.createBufferSource()
    crackle.buffer = this.getNoiseBuffer(this.ctx)
    const hp = this.ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 1800
    const crackleGain = this.ctx.createGain()
    crackleGain.gain.setValueAtTime(0.001, now + 0.04)
    crackleGain.gain.exponentialRampToValueAtTime(0.055 * intensity, now + 0.1)
    crackleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95)
    crackle.connect(hp)
    hp.connect(crackleGain)
    crackleGain.connect(this.masterGain)
    crackle.start(now + 0.04)
    crackle.stop(now + 1.0)
  }
}

export const audioManager = new AudioManager()
