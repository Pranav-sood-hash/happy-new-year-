import type { SceneId } from '../types/app'

interface TrackAssets {
  wind: string | null
  lake: string | null
  music: string | null
  firework: string | null
  voice: string | null
}

class AudioManager {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private windGain: GainNode | null = null
  private lakeGain: GainNode | null = null
  private musicGain: GainNode | null = null
  private unlocked = false
  private muted = false
  private volume = 0.72
  private currentScene: SceneId = 'loading'
  private musicTimer: number | null = null
  private chordStep = 0
  private noiseBuffer: AudioBuffer | null = null
  private externalAssets: TrackAssets = {
    wind: null,
    lake: null,
    music: null,
    firework: null,
    voice: null,
  }
  private voiceDucking = false
  private probed = false
  private externalPlayers: Partial<Record<keyof TrackAssets, HTMLAudioElement>> = {}

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
      if (!AudioCtor) return null
      this.ctx = new AudioCtor()
      this.masterGain = this.ctx.createGain()
      this.masterGain.gain.value = this.muted ? 0 : this.volume
      this.masterGain.connect(this.ctx.destination)

      this.windGain = this.ctx.createGain()
      this.windGain.gain.value = 0
      this.windGain.connect(this.masterGain)

      this.lakeGain = this.ctx.createGain()
      this.lakeGain.gain.value = 0
      this.lakeGain.connect(this.masterGain)

      this.musicGain = this.ctx.createGain()
      this.musicGain.gain.value = 0
      this.musicGain.connect(this.masterGain)
    }
    return this.ctx
  }

  private async probePublicAudio(): Promise<void> {
    if (this.probed) return
    this.probed = true
    const files: Array<[keyof TrackAssets, string]> = [
      ['wind', '/audio/wind.mp3'],
      ['lake', '/audio/lake.mp3'],
      ['music', '/audio/music.mp3'],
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

  public hasExternalVoice(): boolean {
    return Boolean(this.externalAssets.voice)
  }

  public getExternalVoiceUrl(): string | null {
    return this.externalAssets.voice
  }

  public async checkVoiceAsset(): Promise<string | null> {
    await this.probePublicAudio()
    return this.externalAssets.voice
  }

  public async unlock(): Promise<void> {
    const ctx = this.ensureContext()
    if (!ctx) return
    if (ctx.state === 'suspended') {
      await ctx.resume()
    }
    if (!this.unlocked) {
      this.unlocked = true
      await this.probePublicAudio()
      this.startAmbientLayers()
    }
    this.applySceneMix(this.currentScene)
  }

  public isUnlocked(): boolean {
    return this.unlocked
  }

  public setMuted(muted: boolean): void {
    this.muted = muted
    if (this.masterGain && this.ctx) {
      const target = muted ? 0 : this.volume
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08)
    }
    Object.values(this.externalPlayers).forEach((el) => {
      if (el) el.muted = muted
    })
  }

  public setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume))
    if (this.masterGain && this.ctx && !this.muted) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.08)
    }
    Object.values(this.externalPlayers).forEach((el) => {
      if (el) el.volume = this.volume
    })
  }

  public getEffectiveVolume(): number {
    return this.muted ? 0 : this.volume
  }

  public setTabHidden(hidden: boolean): void {
    if (!this.ctx || !this.unlocked) return
    if (hidden) {
      if (this.ctx.state === 'running') {
        void this.ctx.suspend()
      }
      Object.values(this.externalPlayers).forEach((el) => {
        if (el && !el.paused) el.pause()
      })
    } else {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume()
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
    if (!this.unlocked) return
    this.applySceneMix(scene)
  }

  public setVoiceDucking(ducking: boolean): void {
    this.voiceDucking = ducking
    if (!this.unlocked) return
    this.applySceneMix(this.currentScene)
    const musicEl = this.externalPlayers.music
    if (musicEl) {
      musicEl.volume = this.volume * (ducking ? 0.18 : 0.55)
    }
  }

  private applySceneMix(scene: SceneId): void {
    if (!this.ctx || !this.windGain || !this.lakeGain || !this.musicGain) return
    const now = this.ctx.currentTime
    const mix: Record<SceneId, { wind: number; lake: number; music: number }> = {
      loading: { wind: 0, lake: 0, music: 0 },
      world: { wind: 0.14, lake: 0.12, music: 0.16 },
      envelope: { wind: 0.08, lake: 0.1, music: 0.2 },
      editor: { wind: 0.05, lake: 0.06, music: 0.14 },
      lantern: { wind: 0.12, lake: 0.04, music: 0.3 },
      countdown: { wind: 0.06, lake: 0.02, music: 0.22 },
      finale: { wind: 0.08, lake: 0.08, music: 0.32 },
    }
    const target = mix[scene]
    const duckFactor = this.voiceDucking ? 0.32 : 1
    const crossfadeTC = 0.55
    this.windGain.gain.cancelScheduledValues(now)
    this.lakeGain.gain.cancelScheduledValues(now)
    this.musicGain.gain.cancelScheduledValues(now)
    this.windGain.gain.setTargetAtTime(target.wind * duckFactor, now, crossfadeTC)
    this.lakeGain.gain.setTargetAtTime(target.lake * duckFactor, now, crossfadeTC)
    this.musicGain.gain.setTargetAtTime(target.music * duckFactor, now, crossfadeTC)

    const extWeights = { wind: 0.45, lake: 0.4, music: 0.55 }
    ;(['wind', 'lake', 'music'] as const).forEach((key) => {
      const el = this.externalPlayers[key]
      if (!el) return
      const targetVol = this.volume * extWeights[key] * (target[key] / 0.2) * duckFactor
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

  private startLoopAsset(key: 'wind' | 'lake' | 'music', baseVol: number): boolean {
    const url = this.externalAssets[key]
    if (!url) return false
    const audio = new Audio(url)
    audio.loop = true
    audio.volume = this.volume * baseVol
    audio.muted = this.muted
    void audio.play().catch(() => {})
    this.externalPlayers[key] = audio
    return true
  }

  private startAmbientLayers(): void {
    const ctx = this.ctx
    if (!ctx || !this.windGain || !this.lakeGain || !this.musicGain) return

    if (!this.startLoopAsset('wind', 0.45)) {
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

    if (!this.startLoopAsset('lake', 0.4)) {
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

    if (!this.startLoopAsset('music', 0.55) && this.musicTimer === null) {
      const chords = [
        [220, 277.18, 329.63, 440],
        [196, 246.94, 293.66, 392],
        [174.61, 220, 261.63, 349.23],
        [164.81, 207.65, 246.94, 329.63],
      ]
      const playWarmChord = () => {
        if (!this.ctx || !this.musicGain || !this.unlocked || this.ctx.state !== 'running') {
          return
        }
        const notes = chords[this.chordStep % chords.length]
        this.chordStep += 1
        const now = this.ctx.currentTime
        notes.forEach((freq, idx) => {
          if (!this.ctx || !this.musicGain) return
          const osc = this.ctx.createOscillator()
          const gain = this.ctx.createGain()
          osc.type = idx === 0 ? 'sine' : 'triangle'
          osc.frequency.value = freq
          const start = now + idx * 0.14
          gain.gain.setValueAtTime(0.0001, start)
          gain.gain.exponentialRampToValueAtTime(0.045 / notes.length, start + 1.1)
          gain.gain.exponentialRampToValueAtTime(0.0001, start + 4.4)
          osc.connect(gain)
          gain.connect(this.musicGain)
          osc.start(start)
          osc.stop(start + 4.6)
        })
      }
      playWarmChord()
      this.musicTimer = window.setInterval(playWarmChord, 4200)
    }
  }

  public playChime(pitchMultiplier = 1): void {
    if (!this.unlocked || this.muted || !this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const sub = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    sub.type = 'triangle'
    osc.frequency.value = 587.33 * pitchMultiplier
    sub.frequency.value = 880 * pitchMultiplier
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(0.11, now + 0.04)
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
    if (!this.unlocked || this.muted || !this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    const src = this.ctx.createBufferSource()
    src.buffer = this.getNoiseBuffer(this.ctx)
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(900, now)
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.28)
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(0.09, now + 0.06)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.36)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.masterGain)
    src.start(now)
    src.stop(now + 0.38)
  }

  public playTick(step = 1): void {
    if (!this.unlocked || this.muted || !this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = 'sine'
    const baseFreq = step === 1 ? 740 : step === 2 ? 620 : 520
    osc.frequency.setValueAtTime(baseFreq, now)
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.14)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(0.16, now + 0.012)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.2)
    osc.connect(gain)
    gain.connect(this.masterGain)
    osc.start(now)
    osc.stop(now + 0.22)
  }

  public playFireworkBurst(intensity = 1): void {
    if (!this.unlocked || this.muted || !this.ctx || !this.masterGain) return
    if (this.externalAssets.firework) {
      const audio = new Audio(this.externalAssets.firework)
      audio.volume = this.volume * Math.min(1, 0.55 * intensity)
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
    boomGain.gain.exponentialRampToValueAtTime(0.2 * intensity, now + 0.025)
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
    crackleGain.gain.exponentialRampToValueAtTime(0.11 * intensity, now + 0.1)
    crackleGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95)
    crackle.connect(hp)
    hp.connect(crackleGain)
    crackleGain.connect(this.masterGain)
    crackle.start(now + 0.04)
    crackle.stop(now + 1.0)
  }
}

export const audioManager = new AudioManager()
