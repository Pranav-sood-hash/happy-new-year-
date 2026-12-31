import * as THREE from 'three'

export interface PBRTextureSet {
  map: THREE.Texture
  normalMap: THREE.Texture
  roughnessMap: THREE.Texture
  aoMap: THREE.Texture
}

const pbrCache = new Map<string, PBRTextureSet>()
let waterNormalCache: THREE.DataTexture | null = null
let spriteTextureCache: THREE.CanvasTexture | null = null

const makeSolidTexture = (
  r: number,
  g: number,
  b: number,
  srgb: boolean,
  repeat: number
): THREE.DataTexture => {
  const size = 64
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i += 1) {
    const jitter = ((Math.sin(i * 12.9898) * 43758.5453) % 1) * 14 - 7
    data[i * 4] = Math.max(0, Math.min(255, Math.round(r + jitter)))
    data[i * 4 + 1] = Math.max(0, Math.min(255, Math.round(g + jitter)))
    data[i * 4 + 2] = Math.max(0, Math.min(255, Math.round(b + jitter)))
    data[i * 4 + 3] = 255
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeat, repeat)
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  tex.needsUpdate = true
  return tex
}

const makeFlatNormalTexture = (repeat: number): THREE.DataTexture => {
  const size = 32
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i += 1) {
    data[i * 4] = 128
    data[i * 4 + 1] = 128
    data[i * 4 + 2] = 255
    data[i * 4 + 3] = 255
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeat, repeat)
  tex.colorSpace = THREE.NoColorSpace
  tex.needsUpdate = true
  return tex
}

const loadOrFallback = (
  loader: THREE.TextureLoader,
  url: string,
  fallback: THREE.Texture,
  srgb: boolean,
  repeat: number,
  anisotropy: number
): THREE.Texture => {
  const tex = loader.load(
    url,
    (loaded) => {
      loaded.wrapS = THREE.RepeatWrapping
      loaded.wrapT = THREE.RepeatWrapping
      loaded.repeat.set(repeat, repeat)
      loaded.anisotropy = anisotropy
      loaded.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
      loaded.needsUpdate = true
    },
    undefined,
    () => {
      tex.image = fallback.image
      tex.needsUpdate = true
    }
  )
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(repeat, repeat)
  tex.anisotropy = anisotropy
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace
  return tex
}

export const getPBRTextures = (
  kind: 'rock' | 'snow' | 'wood' | 'paper',
  repeat = 4,
  anisotropy = 4
): PBRTextureSet => {
  const key = `${kind}:${repeat}:${anisotropy}`
  const existing = pbrCache.get(key)
  if (existing) return existing

  const loader = new THREE.TextureLoader()
  const baseRgb: Record<typeof kind, [number, number, number, number]> = {
    rock: [58, 60, 68, 215],
    snow: [236, 238, 244, 175],
    wood: [68, 48, 36, 150],
    paper: [242, 228, 204, 210],
  }
  const [r, g, b, roughVal] = baseRgb[kind]

  const mapFallback = makeSolidTexture(r, g, b, true, repeat)
  const norFallback = makeFlatNormalTexture(repeat)
  const roughFallback = makeSolidTexture(roughVal, roughVal, roughVal, false, repeat)
  const aoFallback = makeSolidTexture(240, 240, 240, false, repeat)

  const basePath = `/assets/textures/${kind}`
  const set: PBRTextureSet = {
    map: loadOrFallback(loader, `${basePath}/diff_2k.jpg`, mapFallback, true, repeat, anisotropy),
    normalMap: loadOrFallback(loader, `${basePath}/nor_2k.jpg`, norFallback, false, repeat, anisotropy),
    roughnessMap: loadOrFallback(loader, `${basePath}/rough_2k.jpg`, roughFallback, false, repeat, anisotropy),
    aoMap:
      kind === 'paper'
        ? aoFallback
        : loadOrFallback(loader, `${basePath}/ao_2k.jpg`, aoFallback, false, repeat, anisotropy),
  }

  pbrCache.set(key, set)
  return set
}

export const getWaterNormalTexture = (): THREE.DataTexture => {
  if (waterNormalCache) return waterNormalCache
  const size = 256
  const data = new Uint8Array(size * size * 4)
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = (x / size) * Math.PI * 2
      const v = (y / size) * Math.PI * 2
      const dx =
        Math.cos(u * 4 + v * 2) * 0.4 +
        Math.cos(u * 9 - v * 5) * 0.25 +
        Math.sin(u * 15 + v * 11) * 0.12
      const dy =
        Math.sin(v * 5 + u * 2) * 0.42 +
        Math.sin(v * 11 - u * 4) * 0.26 +
        Math.cos(v * 17 + u * 9) * 0.14
      const nx = Math.max(0, Math.min(255, Math.round((dx * 0.5 + 0.5) * 255)))
      const ny = Math.max(0, Math.min(255, Math.round((dy * 0.5 + 0.5) * 255)))
      const idx = (y * size + x) * 4
      data[idx] = nx
      data[idx + 1] = ny
      data[idx + 2] = 248
      data[idx + 3] = 255
    }
  }
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(14, 14)
  tex.colorSpace = THREE.NoColorSpace
  tex.needsUpdate = true
  waterNormalCache = tex
  return tex
}

export const getSoftParticleTexture = (): THREE.CanvasTexture => {
  if (spriteTextureCache) return spriteTextureCache
  const canvas = document.createElement('canvas')
  canvas.width = 64
  canvas.height = 64
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32)
    grad.addColorStop(0, 'rgba(255,255,255,1)')
    grad.addColorStop(0.35, 'rgba(255,255,255,0.8)')
    grad.addColorStop(0.7, 'rgba(255,255,255,0.22)')
    grad.addColorStop(1, 'rgba(255,255,255,0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 64, 64)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  spriteTextureCache = tex
  return tex
}
