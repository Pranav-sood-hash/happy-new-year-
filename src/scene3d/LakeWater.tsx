import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { MeshReflectorMaterial } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getWaterNormalTexture } from './textures'

const GOLDEN_WATER = new THREE.Color('#1B2232')
const BLUE_WATER = new THREE.Color('#0B152B')
const NIGHT_WATER = new THREE.Color('#060A18')

export function LakeWater({
  quality,
  timeOfDayRef,
  reducedMotion,
}: {
  quality: 'high' | 'low'
  timeOfDayRef: MutableRefObject<number>
  reducedMotion: boolean
}) {
  const waterNormal = useMemo(() => getWaterNormalTexture(), [])
  const normalScale = useMemo(() => new THREE.Vector2(0.28, 0.28), [])
  const matRef = useRef<any>(null)
  const timeUniformRef = useRef({ value: 0 })

  useEffect(() => {
    const mat = matRef.current
    if (!mat || mat.userData.fresnelPatched) return
    mat.userData.fresnelPatched = true
    const baseCompile = mat.onBeforeCompile.bind(mat)
    const uWaterTime = timeUniformRef.current

    mat.customProgramCacheKey = () => 'lake-fresnel-ripple-v1'
    mat.onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms, renderer: THREE.WebGLRenderer) => {
      baseCompile(shader, renderer)
      shader.uniforms.uWaterTime = uWaterTime

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vWaterWorldPos;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
vWaterWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
        )

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uWaterTime;
varying vec3 vWaterWorldPos;`
        )
        .replace(
          'vec4 normalColor = texture2D(normalMap, vUv * normalScale);',
          `vec2 rUvA = vUv * 12.0 + vec2(uWaterTime * 0.032, uWaterTime * 0.021);
vec2 rUvB = vUv * 19.0 + vec2(-uWaterTime * 0.024, uWaterTime * 0.034);
vec4 normalColor = (texture2D(normalMap, rUvA) + texture2D(normalMap, rUvB)) * 0.5;`
        )
        .replace(
          'diffuseColor.rgb = diffuseColor.rgb * ((1.0 - min(1.0, mirror)) + newMerge.rgb * mixStrength);',
          `vec3 waterViewDir = normalize(cameraPosition - vWaterWorldPos);
float fresnelTerm = mix(0.16, 0.98, pow(1.0 - clamp(dot(waterViewDir, vec3(0.0, 1.0, 0.0)), 0.0, 1.0), 3.0));
diffuseColor.rgb = mix(diffuseColor.rgb, newMerge.rgb * mixStrength, clamp(mirror * fresnelTerm, 0.0, 0.96));`
        )
    }
    mat.needsUpdate = true
  }, [])

  useFrame((_, delta) => {
    if (!reducedMotion) {
      timeUniformRef.current.value += Math.min(delta, 0.05)
    }
    if (matRef.current) {
      const t = timeOfDayRef.current
      if (t < 0.55) {
        matRef.current.color.copy(GOLDEN_WATER).lerp(BLUE_WATER, t / 0.55)
      } else {
        matRef.current.color.copy(BLUE_WATER).lerp(NIGHT_WATER, (t - 0.55) / 0.45)
      }
    }
  })

  const isPhone = typeof window !== 'undefined' && window.innerWidth < 768
  const reflectionRes = quality === 'high' && !isPhone ? 1024 : 512

  return (
    <mesh position={[0, 0, -10]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[72, 64]} />
      <MeshReflectorMaterial
        ref={matRef}
        blur={quality === 'high' ? [340, 96] : [150, 44]}
        resolution={reflectionRes}
        mixBlur={0.88}
        mixStrength={1.38}
        roughness={0.3}
        depthScale={0.9}
        minDepthThreshold={0.35}
        maxDepthThreshold={1.25}
        depthToBlurRatioBias={0.32}
        color="#1B2232"
        metalness={0.28}
        mirror={0.86}
        normalMap={waterNormal}
        normalScale={normalScale}
      />
    </mesh>
  )
}
