import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { Bloom, DepthOfField, EffectComposer, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useFrame } from '@react-three/fiber'
import { ColorGradeEffectImpl } from './ColorGradeEffect'

interface PostEffectsProps {
  quality: 'high' | 'low'
  reducedMotion: boolean
  timeOfDayRef: MutableRefObject<number>
  bloomIntensity?: number
  enableDof?: boolean
  focusDistance?: number
  focalLength?: number
  bokehScale?: number
}

export function PostEffects({
  quality,
  reducedMotion,
  timeOfDayRef,
  bloomIntensity = 0.38,
  enableDof = false,
  focusDistance = 0.018,
  focalLength = 0.028,
  bokehScale = 1.15,
}: PostEffectsProps) {
  const colorGradeEffect = useMemo(
    () =>
      new ColorGradeEffectImpl({
        mood: timeOfDayRef.current,
        grainStrength: reducedMotion ? 0 : 0.016,
        vignetteDarkness: 0.28,
      }),
    []
  )

  const qualityRef = useRef(quality)
  const reducedRef = useRef(reducedMotion)
  qualityRef.current = quality
  reducedRef.current = reducedMotion

  useFrame(() => {
    colorGradeEffect.setParams(
      timeOfDayRef.current,
      reducedRef.current ? 0 : qualityRef.current === 'high' ? 0.016 : 0.011,
      0.28
    )
  })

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
