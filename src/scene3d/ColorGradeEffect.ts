import { BlendFunction, Effect } from 'postprocessing'
import * as THREE from 'three'

const LUT_SIZE = 16

const clamp01 = (v: number): number => Math.max(0, Math.min(1, v))

const buildStripLut = (
  gradeFn: (r: number, g: number, b: number) => [number, number, number]
): THREE.DataTexture => {
  const width = LUT_SIZE * LUT_SIZE
  const height = LUT_SIZE
  const data = new Uint8Array(width * height * 4)

  for (let bIdx = 0; bIdx < LUT_SIZE; bIdx += 1) {
    const b = bIdx / (LUT_SIZE - 1)
    for (let gIdx = 0; gIdx < LUT_SIZE; gIdx += 1) {
      const g = gIdx / (LUT_SIZE - 1)
      for (let rIdx = 0; rIdx < LUT_SIZE; rIdx += 1) {
        const r = rIdx / (LUT_SIZE - 1)
        const [or, og, ob] = gradeFn(r, g, b)
        const x = bIdx * LUT_SIZE + rIdx
        const y = gIdx
        const idx = (y * width + x) * 4
        data[idx] = Math.round(clamp01(or) * 255)
        data[idx + 1] = Math.round(clamp01(og) * 255)
        data[idx + 2] = Math.round(clamp01(ob) * 255)
        data[idx + 3] = 255
      }
    }
  }

  const tex = new THREE.DataTexture(data, width, height, THREE.RGBAFormat)
  tex.minFilter = THREE.LinearFilter
  tex.magFilter = THREE.LinearFilter
  tex.wrapS = THREE.ClampToEdgeWrapping
  tex.wrapT = THREE.ClampToEdgeWrapping
  tex.generateMipmaps = false
  tex.needsUpdate = true
  return tex
}

const goldenGrade = (r: number, g: number, b: number): [number, number, number] => {
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
  const shadowW = Math.max(0, 1 - luma / 0.45)
  const highW = Math.max(0, (luma - 0.32) / 0.68)
  const nr = Math.max(0.016, r - shadowW * 0.022 + highW * 0.058)
  const ng = Math.max(0.018, g + shadowW * 0.014 + highW * 0.022)
  const nb = Math.max(0.022, b + shadowW * 0.042 - highW * 0.038)
  return [nr, ng, nb]
}

const blueHourGrade = (r: number, g: number, b: number): [number, number, number] => {
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
  const warmMask = clamp01((r - b - 0.08) * 3.2)
  const coolMask = (1 - warmMask) * (0.4 + 0.6 * (1 - luma * 0.4))
  const nr = Math.max(0.016, r - coolMask * 0.032 + warmMask * 0.052)
  const ng = Math.max(0.018, g - coolMask * 0.004 + warmMask * 0.022)
  const nb = Math.max(0.024, b + coolMask * 0.052 - warmMask * 0.032)
  return [nr, ng, nb]
}

const midnightGrade = (r: number, g: number, b: number): [number, number, number] => {
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b
  const goldMask = clamp01((r - b - 0.08) * 3.0)
  const navyMask = (1 - goldMask) * Math.max(0, 1 - luma * 0.65)
  const nr = Math.max(0.015, r - navyMask * 0.024 + goldMask * 0.048)
  const ng = Math.max(0.016, g - navyMask * 0.012 + goldMask * 0.024)
  const nb = Math.max(0.026, b + navyMask * 0.036 - goldMask * 0.024)
  return [nr, ng, nb]
}

const FRAGMENT_SHADER = `
uniform sampler2D uGoldenLut;
uniform sampler2D uBlueLut;
uniform sampler2D uMidnightLut;
uniform float uMood;
uniform float uGrainStrength;
uniform float uVignetteDarkness;
uniform float uTimeSeed;

vec3 sampleStripLut(sampler2D lutTex, vec3 color) {
  float size = 16.0;
  float sliceSize = 1.0 / size;
  float slicePixelSize = sliceSize / size;
  float sliceInnerSize = slicePixelSize * (size - 1.0);
  float zSlice0 = min(floor(color.b * (size - 1.0)), size - 1.0);
  float zSlice1 = min(zSlice0 + 1.0, size - 1.0);
  float xOffset = slicePixelSize * 0.5 + color.r * sliceInnerSize;
  float yCoord = 0.5 / size + color.g * ((size - 1.0) / size);
  vec2 uv0 = vec2(xOffset + zSlice0 * sliceSize, yCoord);
  vec2 uv1 = vec2(xOffset + zSlice1 * sliceSize, yCoord);
  vec3 c0 = texture2D(lutTex, uv0).rgb;
  vec3 c1 = texture2D(lutTex, uv1).rgb;
  return mix(c0, c1, fract(color.b * (size - 1.0)));
}

float filmHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 src = clamp(inputColor.rgb, 0.0, 1.0);
  vec3 gCol = sampleStripLut(uGoldenLut, src);
  vec3 bCol = sampleStripLut(uBlueLut, src);
  vec3 mCol = sampleStripLut(uMidnightLut, src);

  vec3 graded = uMood < 0.55
    ? mix(gCol, bCol, clamp(uMood / 0.55, 0.0, 1.0))
    : mix(bCol, mCol, clamp((uMood - 0.55) / 0.45, 0.0, 1.0));

  vec3 col = mix(src, graded, 0.88);

  float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
  float grain = (filmHash(uv * vec2(960.0, 540.0) + uTimeSeed) - 0.5) * uGrainStrength * (1.0 - luma * 0.45);
  col = max(vec3(0.012), col + grain);

  vec2 centered = (uv - 0.5) * vec2(1.18, 1.0);
  float dist = length(centered);
  float vig = smoothstep(0.92, 0.28, dist);
  col *= mix(1.0 - uVignetteDarkness, 1.0, vig);

  outputColor = vec4(clamp(col, 0.0, 1.0), inputColor.a);
}
`

export class ColorGradeEffectImpl extends Effect {
  private goldenTex: THREE.DataTexture
  private blueTex: THREE.DataTexture
  private midnightTex: THREE.DataTexture

  constructor({
    mood = 0,
    grainStrength = 0.016,
    vignetteDarkness = 0.28,
  }: {
    mood?: number
    grainStrength?: number
    vignetteDarkness?: number
  } = {}) {
    const goldenTex = buildStripLut(goldenGrade)
    const blueTex = buildStripLut(blueHourGrade)
    const midnightTex = buildStripLut(midnightGrade)

    super('ColorGradeEffect', FRAGMENT_SHADER, {
      blendFunction: BlendFunction.NORMAL,
      uniforms: new Map<string, THREE.Uniform>([
        ['uGoldenLut', new THREE.Uniform(goldenTex)],
        ['uBlueLut', new THREE.Uniform(blueTex)],
        ['uMidnightLut', new THREE.Uniform(midnightTex)],
        ['uMood', new THREE.Uniform(mood)],
        ['uGrainStrength', new THREE.Uniform(grainStrength)],
        ['uVignetteDarkness', new THREE.Uniform(vignetteDarkness)],
        ['uTimeSeed', new THREE.Uniform(0)],
      ]),
    })

    this.goldenTex = goldenTex
    this.blueTex = blueTex
    this.midnightTex = midnightTex
  }

  public setParams(mood: number, grainStrength: number, vignetteDarkness: number): void {
    const uMood = this.uniforms.get('uMood')
    const uGrain = this.uniforms.get('uGrainStrength')
    const uVig = this.uniforms.get('uVignetteDarkness')
    if (uMood) uMood.value = mood
    if (uGrain) uGrain.value = grainStrength
    if (uVig) uVig.value = vignetteDarkness
  }

  update(_renderer: THREE.WebGLRenderer, _inputBuffer: THREE.WebGLRenderTarget, deltaTime = 0.016): void {
    const uTime = this.uniforms.get('uTimeSeed')
    if (uTime) {
      uTime.value = ((uTime.value as number) + deltaTime * 17.3) % 100
    }
  }

  dispose(): void {
    this.goldenTex.dispose()
    this.blueTex.dispose()
    this.midnightTex.dispose()
    super.dispose()
  }
}
