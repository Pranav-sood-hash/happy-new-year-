import { Bloom, DepthOfField, EffectComposer, Vignette } from '@react-three/postprocessing'

interface PostEffectsProps {
  quality: 'high' | 'low'
  reducedMotion: boolean
  bloomIntensity?: number
  focusDistance?: number
  focalLength?: number
  bokehScale?: number
}

export function PostEffects({
  quality,
  reducedMotion,
  bloomIntensity = 0.42,
  focusDistance = 0.035,
  focalLength = 0.045,
  bokehScale = 1.6,
}: PostEffectsProps) {
  if (quality === 'low') {
    return (
      <EffectComposer multisampling={0}>
        <Bloom
          mipmapBlur
          luminanceThreshold={0.95}
          luminanceSmoothing={0.25}
          intensity={reducedMotion ? bloomIntensity * 0.6 : bloomIntensity * 0.78}
        />
        <Vignette eskil={false} offset={0.28} darkness={0.44} />
      </EffectComposer>
    )
  }

  return (
    <EffectComposer multisampling={0}>
      <DepthOfField
        focusDistance={focusDistance}
        focalLength={focalLength}
        bokehScale={reducedMotion ? 0.6 : bokehScale}
      />
      <Bloom
        mipmapBlur
        luminanceThreshold={0.92}
        luminanceSmoothing={0.28}
        intensity={reducedMotion ? bloomIntensity * 0.65 : bloomIntensity}
      />
      <Vignette eskil={false} offset={0.26} darkness={0.48} />
    </EffectComposer>
  )
}
