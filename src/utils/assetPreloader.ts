const PRELOAD_IMAGE_URLS = [
  '/assets/textures/rock/diff_2k.jpg',
  '/assets/textures/rock/nor_2k.jpg',
  '/assets/textures/rock/rough_2k.jpg',
  '/assets/textures/rock/ao_2k.jpg',
  '/assets/textures/snow/diff_2k.jpg',
  '/assets/textures/snow/nor_2k.jpg',
  '/assets/textures/snow/rough_2k.jpg',
  '/assets/textures/snow/ao_2k.jpg',
  '/assets/textures/wood/diff_2k.jpg',
  '/assets/textures/wood/nor_2k.jpg',
  '/assets/textures/wood/rough_2k.jpg',
  '/assets/textures/wood/ao_2k.jpg',
  '/assets/textures/paper/diff_2k.jpg',
  '/assets/textures/paper/nor_2k.jpg',
  '/assets/textures/paper/rough_2k.jpg',
]

const PRELOAD_BINARY_URLS = [
  '/assets/hdr/golden_hour.hdr',
  '/assets/hdr/night_sky.hdr',
  '/assets/models/lantern.glb',
  '/draco/draco_decoder.wasm',
  '/draco/draco_wasm_wrapper.js',
  '/audio/song.mp3',
]

const preloadImageWithTimeout = (url: string, timeoutMs: number): Promise<void> =>
  new Promise((resolve) => {
    const img = new Image()
    let settled = false
    const done = () => {
      if (settled) return
      settled = true
      window.clearTimeout(timer)
      resolve()
    }
    const timer = window.setTimeout(done, timeoutMs)
    img.onload = done
    img.onerror = done
    img.src = url
  })

const preloadFetchWithTimeout = (
  url: string,
  method: 'GET' | 'HEAD',
  timeoutMs: number
): Promise<void> => {
  const ctrl = new AbortController()
  const timer = window.setTimeout(() => ctrl.abort(), timeoutMs)
  return fetch(url, { method, cache: 'force-cache', signal: ctrl.signal })
    .then(() => undefined)
    .catch(() => undefined)
    .finally(() => window.clearTimeout(timer))
}

class AssetPreloader {
  private started = false
  private ratio = 0
  private completed = 0
  private readonly total =
    1 + PRELOAD_IMAGE_URLS.length + PRELOAD_BINARY_URLS.length + 1
  private listeners = new Set<(ratio: number) => void>()

  public getRatio(): number {
    return this.ratio
  }

  public subscribe(cb: (ratio: number) => void): () => void {
    this.listeners.add(cb)
    cb(this.ratio)
    return () => {
      this.listeners.delete(cb)
    }
  }

  public start(): void {
    if (this.started || typeof window === 'undefined') return
    this.started = true

    const markOneDone = () => {
      this.completed += 1
      this.ratio = Math.min(1, this.completed / this.total)
      this.listeners.forEach((cb) => cb(this.ratio))
    }

    const fontPromise =
      document.fonts && document.fonts.ready
        ? document.fonts.ready.catch(() => undefined).finally(markOneDone)
        : Promise.resolve().then(markOneDone)

    const imagePromises = PRELOAD_IMAGE_URLS.map((url) =>
      preloadImageWithTimeout(url, 6000).finally(markOneDone)
    )

    const binaryPromises = PRELOAD_BINARY_URLS.map((url) =>
      preloadFetchWithTimeout(url, 'GET', 7000).finally(markOneDone)
    )

    const audioProbe = preloadFetchWithTimeout('/audio/voice.mp3', 'HEAD', 2500).finally(
      markOneDone
    )

    void Promise.all([fontPromise, ...imagePromises, ...binaryPromises, audioProbe])
  }
}

export const assetPreloader = new AssetPreloader()
