import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getPBRTextures } from './textures'

const hash2 = (x: number, y: number): number => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123
  return s - Math.floor(s)
}

const valueNoise = (x: number, y: number): number => {
  const ix = Math.floor(x)
  const iy = Math.floor(y)
  const fx = x - ix
  const fy = y - iy
  const ux = fx * fx * (3 - 2 * fx)
  const uy = fy * fy * (3 - 2 * fy)
  const a = hash2(ix, iy)
  const b = hash2(ix + 1, iy)
  const c = hash2(ix, iy + 1)
  const d = hash2(ix + 1, iy + 1)
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy
}

const ridgedFbm = (x: number, y: number, octaves = 5): number => {
  let sum = 0
  let amp = 0.5
  let freq = 1
  for (let i = 0; i < octaves; i += 1) {
    const n = 1 - Math.abs(valueNoise(x * freq, y * freq) * 2 - 1)
    sum += n * n * amp
    freq *= 2.04
    amp *= 0.48
  }
  return sum
}

export const sampleTerrainHeight = (x: number, z: number): number => {
  const lakeDx = x / 24
  const lakeDz = (z + 8) / 22
  const lakeDist = Math.sqrt(lakeDx * lakeDx + lakeDz * lakeDz)
  const basinMask = THREE.MathUtils.smoothstep(lakeDist, 0.58, 1.32)

  const backRidge = THREE.MathUtils.smoothstep(-z, 12, 58)
  const sideRidge = THREE.MathUtils.smoothstep(Math.abs(x), 14, 58)
  const mountainWeight = Math.min(1, backRidge * 1.1 + sideRidge * 0.78)

  const ridge = ridgedFbm(x * 0.042 + 3.1, z * 0.042 - 1.7, 5)
  const detail = valueNoise(x * 0.14, z * 0.14) * 1.4

  const mountainHeight = mountainWeight * (ridge * 27 + detail)
  const shoreRise = basinMask * (1.2 + valueNoise(x * 0.09, z * 0.09) * 1.6)
  const dockClear = THREE.MathUtils.smoothstep(Math.abs(x), 1.8, 7.5)
  const foregroundApproach =
    z > 8 ? THREE.MathUtils.lerp(0.65, 1.0, dockClear) : 1.0

  const base = THREE.MathUtils.lerp(-1.15, shoreRise + mountainHeight, basinMask)
  return base * foregroundApproach
}

export function MountainTerrain({
  quality,
  timeOfDayRef,
}: {
  quality: 'high' | 'low'
  timeOfDayRef: MutableRefObject<number>
}) {
  const segments = quality === 'high' ? 148 : 88
  const anisotropy = quality === 'high' ? 8 : 2

  const rock = useMemo(() => getPBRTextures('rock', 12, anisotropy), [anisotropy])
  const snow = useMemo(() => getPBRTextures('snow', 14, anisotropy), [anisotropy])
  const moodUniform = useRef({ value: timeOfDayRef.current })
  const sunUniform = useRef({ value: new THREE.Vector3(-24, 13, -42) })

  useFrame(() => {
    const t = timeOfDayRef.current
    moodUniform.current.value = t
    const elevation = Math.max(3.5, 13 - t * 9)
    const azimuth = -24 + t * 16
    sunUniform.current.value.set(azimuth, elevation, -42)
  })

  const geometry = useMemo(() => {
    const geom = new THREE.PlaneGeometry(176, 148, segments, segments)
    geom.rotateX(-Math.PI / 2)
    const pos = geom.attributes.position
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i)
      const z = pos.getZ(i) - 18
      pos.setZ(i, z)
      pos.setY(i, sampleTerrainHeight(x, z))
    }
    geom.computeVertexNormals()
    geom.setAttribute('uv1', geom.attributes.uv.clone())
    return geom
  }, [segments])

  const material = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      map: rock.map,
      normalMap: rock.normalMap,
      normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: rock.roughnessMap,
      aoMap: rock.aoMap,
      aoMapIntensity: 0.72,
      roughness: 0.92,
      metalness: 0.04,
    })

    const uMood = moodUniform.current
    const uSunDir = sunUniform.current

    mat.customProgramCacheKey = () => 'layered-snow-rock-sss-v2'
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uSnowMap = { value: snow.map }
      shader.uniforms.uSnowNormal = { value: snow.normalMap }
      shader.uniforms.uSnowRough = { value: snow.roughnessMap }
      shader.uniforms.uMood = uMood
      shader.uniforms.uSunDir = uSunDir

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vTerrainWorldPos;
varying vec3 vTerrainWorldNorm;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
vTerrainWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;
vTerrainWorldNorm = normalize(mat3(modelMatrix) * objectNormal);`
        )

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform sampler2D uSnowMap;
uniform sampler2D uSnowRough;
uniform float uMood;
uniform vec3 uSunDir;
varying vec3 vTerrainWorldPos;
varying vec3 vTerrainWorldNorm;`
        )
        .replace(
          '#include <map_fragment>',
          `#include <map_fragment>
float slopeSnow = smoothstep(0.56, 0.84, vTerrainWorldNorm.y);
float heightSnow = smoothstep(-0.15, 2.3, vTerrainWorldPos.y);
float edgeBreak = sin(vTerrainWorldPos.x * 0.48) * cos(vTerrainWorldPos.z * 0.44) * 0.09;
float snowMask = clamp(slopeSnow * heightSnow + edgeBreak * heightSnow, 0.0, 1.0);
vec4 snowTexel = texture2D(uSnowMap, vMapUv * 1.45);
vec3 snowViewDir = normalize(cameraPosition - vTerrainWorldPos);
float scatterWrap = pow(clamp(dot(snowViewDir, -normalize(uSunDir)) * 0.5 + 0.5, 0.0, 1.0), 3.0);
vec3 sssTint = mix(vec3(1.0, 0.72, 0.48), vec3(0.42, 0.62, 0.94), clamp(uMood * 1.4, 0.0, 1.0));
vec3 snowSubsurface = sssTint * scatterWrap * 0.24 + vec3(0.12, 0.19, 0.34) * (1.0 - vTerrainWorldNorm.y) * 0.14;
diffuseColor.rgb = mix(diffuseColor.rgb, snowTexel.rgb + snowSubsurface, snowMask);`
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `#include <roughnessmap_fragment>
float snowRoughSample = texture2D(uSnowRough, vMapUv * 1.45).g;
roughnessFactor = mix(roughnessFactor, clamp(snowRoughSample * 0.92, 0.55, 0.92), snowMask);`
        )
    }

    return mat
  }, [rock, snow])

  useEffect(() => {
    return () => {
      geometry.dispose()
      material.dispose()
    }
  }, [geometry, material])

  return <mesh geometry={geometry} material={material} receiveShadow castShadow />
}
