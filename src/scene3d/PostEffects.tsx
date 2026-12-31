import { useEffect, useMemo } from 'react'
import { Bloom, DepthOfField, EffectComposer, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { ColorGradeEffectImpl } from './ColorGradeEffect'

interface PostEffectsProps {
  quality: 'high' | 'low'
  reducedMotion: boolean
  timeOfDay: number
  bloomIntensity?: number
  enableDof?: boolean
  focusDistance?: number
  focalLength?: number
  bokehScale?: number
}

export function PostEffects({
  quality,
  reducedMotion,
  timeOfDay,
  bloomIntensity = 0.38,
  enableDof = false,
  focusDistance = 0.018,
  focalLength = 0.028,
  bokehScale = 1.15,
}: PostEffectsProps) {
  const colorGradeEffect = useMemo(
    () =>
      new ColorGradeEffectImpl({
        mood: timeOfDay,
        grainStrength: reducedMotion ? 0 : 0.016,
        vignetteDarkness: 0.28,
      }),
    []
  )

  useEffect(() => {
    colorGradeEffect.setParams(
      timeOfDay,
      reducedMotion ? 0 : quality === 'high' ? 0.016 : 0.011,
      0.28
    )
  }, [colorGradeEffect, quality, reducedMotion, timeOfDay])

  useEffect(() => {
    return () => {
      colorGradeEffect.dispose()
    }
  }, [colorGradeEffect])

  if (quality === 'high' && enableDof && !reducedMotion) {
    return (
      <EffectComposer multisampling={0}>
        <DepthOfField
          focusDistance={focusDistance}
          focalLength={focalLength}
          bokehScale={bokehScale}
        />
        <Bloom
          mipmapBlur
          luminanceThreshold={0.94}
          luminanceSmoothing={0.28}
          intensity={bloomIntensity}
        />
        <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
        <primitive object={colorGradeEffect} />
      </EffectComposer>
    )
  }

  return (
    <EffectComposer multisampling={0}>
      <Bloom
        mipmapBlur
        luminanceThreshold={0.95}
        luminanceSmoothing={0.26}
        intensity={reducedMotion ? bloomIntensity * 0.65 : bloomIntensity * 0.88}
      />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <primitive object={colorGradeEffect} />
    </EffectComposer>
  )
}
