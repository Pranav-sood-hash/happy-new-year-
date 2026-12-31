import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getPBRTextures, getSoftParticleTexture } from './textures'

export function Snowfall3D({
  count,
  reducedMotion,
}: {
  count: number
  reducedMotion: boolean
}) {
  const ref = useRef<THREE.Points>(null)
  const sprite = useMemo(() => getSoftParticleTexture(), [])

  const { positions, phases } = useMemo(() => {
    const pos = new Float32Array(count * 3)
    const ph = new Float32Array(count)
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * 42
      pos[i * 3 + 1] = Math.random() * 18
      pos[i * 3 + 2] = -24 + Math.random() * 42
      ph[i] = Math.random() * Math.PI * 2
    }
    return { positions: pos, phases: ph }
  }, [count])

  useFrame((state, delta) => {
    const pts = ref.current
    if (!pts || reducedMotion) return
    const arr = pts.geometry.attributes.position.array as Float32Array
    const step = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    for (let i = 0; i < count; i += 1) {
      arr[i * 3 + 1] -= (1.1 + (i % 3) * 0.3) * step
      arr[i * 3] += Math.sin(t * 0.8 + phases[i]) * 0.3 * step
      if (arr[i * 3 + 1] < -0.5) {
        arr[i * 3 + 1] = 17.5
        arr[i * 3] = (Math.random() - 0.5) * 42
      }
    }
    pts.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        color="#F5E9D3"
        size={0.18}
        transparent
        opacity={0.72}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}

export function NightStarDome({
  count,
  visibility,
  reducedMotion,
}: {
  count: number
  visibility: number
  reducedMotion: boolean
}) {
  const matRef = useRef<THREE.PointsMaterial>(null)
  const sprite = useMemo(() => getSoftParticleTexture(), [])

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      const theta = Math.random() * Math.PI * 2
      const phi = Math.random() * Math.PI * 0.44
      const r = 74 + Math.random() * 14
      pos[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      pos[i * 3 + 1] = r * Math.cos(phi) + 4
      pos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta) - 18
    }
    return pos
  }, [count])

  useFrame((state) => {
    if (!matRef.current) return
    const pulse = reducedMotion ? 1 : 0.86 + 0.14 * Math.sin(state.clock.elapsedTime * 1.4)
    matRef.current.opacity = Math.min(1, visibility * pulse)
  })

  if (visibility <= 0.02) return null

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        ref={matRef}
        map={sprite}
        color="#F8EAD0"
        size={0.72}
        transparent
        opacity={visibility}
        depthWrite={false}
        sizeAttenuation
      />
    </points>
  )
}

export function GoldRain3D({
  count,
  reducedMotion,
}: {
  count: number
  reducedMotion: boolean
}) {
  const ref = useRef<THREE.Points>(null)
  const sprite = useMemo(() => getSoftParticleTexture(), [])

  const positions = useMemo(() => {
    const pos = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      pos[i * 3] = (Math.random() - 0.5) * 32
      pos[i * 3 + 1] = Math.random() * 18
      pos[i * 3 + 2] = -14 + Math.random() * 22
    }
    return pos
  }, [count])

  useFrame((state, delta) => {
    const pts = ref.current
    if (!pts || reducedMotion) return
    const arr = pts.geometry.attributes.position.array as Float32Array
    const step = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    for (let i = 0; i < count; i += 1) {
      arr[i * 3 + 1] -= 1.2 * step
      arr[i * 3] += Math.sin(t + i) * 0.22 * step
      if (arr[i * 3 + 1] < 0) {
        arr[i * 3 + 1] = 18
        arr[i * 3] = (Math.random() - 0.5) * 32
      }
    }
    pts.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        color="#E8C98A"
        size={0.22}
        transparent
        opacity={0.85}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        sizeAttenuation
      />
    </points>
  )
}

interface FireworkState {
  cx: number
  cy: number
  cz: number
  age: number
  life: number
  color: THREE.Color
  dirs: Float32Array
  speeds: Float32Array
  active: boolean
}

export function Fireworks3D({
  mode,
  quality,
  reducedMotion,
}: {
  mode: 'none' | 'distant' | 'bloom' | 'finale'
  quality: 'high' | 'low'
  reducedMotion: boolean
}) {
  const maxRockets = mode === 'distant' ? 2 : mode === 'bloom' ? 3 : 6
  const sparksPerRocket =
    (mode === 'distant' ? 38 : 76) * (quality === 'high' ? 1 : 0.6)
  const total = Math.round(maxRockets * sparksPerRocket)
  const spr = Math.round(sparksPerRocket)

  const ref = useRef<THREE.Points>(null)
  const sprite = useMemo(() => getSoftParticleTexture(), [])
  const timerRef = useRef(0)
  const bloomFiredRef = useRef(false)

  const { positions, colors, rockets } = useMemo(() => {
    const pos = new Float32Array(total * 3)
    const col = new Float32Array(total * 3)
    const list: FireworkState[] = Array.from({ length: maxRockets }, () => {
      const dirs = new Float32Array(spr * 3)
      const speeds = new Float32Array(spr)
      for (let j = 0; j < spr; j += 1) {
        const theta = Math.random() * Math.PI * 2
        const phi = Math.acos(2 * Math.random() - 1)
        dirs[j * 3] = Math.sin(phi) * Math.cos(theta)
        dirs[j * 3 + 1] = Math.sin(phi) * Math.sin(theta)
        dirs[j * 3 + 2] = Math.cos(phi)
        speeds[j] = (mode === 'distant' ? 3.2 : 5.4) * (0.45 + Math.random() * 0.65)
      }
      return {
        cx: 0,
        cy: 8,
        cz: -18,
        age: 10,
        life: 1.9,
        color: new THREE.Color('#E8C98A'),
        dirs,
        speeds,
        active: false,
      }
    })
    return { positions: pos, colors: col, rockets: list }
  }, [maxRockets, spr, total, mode])

  const spawn = (r: FireworkState, center: boolean) => {
    const palette =
      mode === 'finale'
        ? ['#FFE09E', '#F2A65A', '#D98A9C', '#9F8AD9', '#FFF1D4']
        : ['#FFE09E', '#F2A65A', '#F5E9D3']
    r.cx = center
      ? (Math.random() - 0.5) * 6
      : mode === 'distant'
      ? -6 + Math.random() * 18
      : (Math.random() - 0.5) * 26
    r.cy = mode === 'distant' ? 12 + Math.random() * 5 : 8 + Math.random() * 8
    r.cz = mode === 'distant' ? -34 : -22 - Math.random() * 12
    r.age = 0
    r.life = mode === 'distant' ? 1.55 : 1.9
    r.active = true
    r.color.set(palette[Math.floor(Math.random() * palette.length)])
  }

  useFrame((_, delta) => {
    const pts = ref.current
    if (!pts || mode === 'none') return
    const step = Math.min(delta, 0.05)
    timerRef.current += step

    if (mode === 'bloom' && !bloomFiredRef.current) {
      bloomFiredRef.current = true
      rockets.forEach((r, idx) => {
        spawn(r, true)
        r.age = idx * 0.08
      })
    } else if (mode === 'distant' || mode === 'finale') {
      const every = mode === 'distant' ? 2.1 : 0.65
      if (timerRef.current >= every) {
        timerRef.current = 0
        const idle = rockets.find((r) => !r.active)
        if (idle) spawn(idle, false)
      }
    }

    const posAttr = pts.geometry.attributes.position.array as Float32Array
    const colAttr = pts.geometry.attributes.color.array as Float32Array

    rockets.forEach((rocket, rIdx) => {
      const base = rIdx * spr
      if (!rocket.active) {
        for (let j = 0; j < spr; j += 1) {
          const p = (base + j) * 3
          posAttr[p] = 999
          posAttr[p + 1] = 999
          posAttr[p + 2] = 999
          colAttr[p] = 0
          colAttr[p + 1] = 0
          colAttr[p + 2] = 0
        }
        return
      }
      rocket.age += reducedMotion ? step * 0.5 : step
      const progress = rocket.age / rocket.life
      if (progress >= 1) {
        rocket.active = false
        return
      }
      const fade = reducedMotion
        ? Math.sin(progress * Math.PI) * 0.5
        : Math.max(0, 1 - Math.pow(progress, 1.5))
      const drag = 1 - progress * 0.42
      const gravity = reducedMotion ? 0 : 1.15 * rocket.age * rocket.age
      for (let j = 0; j < spr; j += 1) {
        const p = (base + j) * 3
        const d = j * 3
        const dist = rocket.speeds[j] * rocket.age * drag
        posAttr[p] = rocket.cx + rocket.dirs[d] * dist
        posAttr[p + 1] = rocket.cy + rocket.dirs[d + 1] * dist - gravity
        posAttr[p + 2] = rocket.cz + rocket.dirs[d + 2] * dist
        colAttr[p] = rocket.color.r * fade * 2.1
        colAttr[p + 1] = rocket.color.g * fade * 2.1
        colAttr[p + 2] = rocket.color.b * fade * 2.1
      }
    })

    pts.geometry.attributes.position.needsUpdate = true
    pts.geometry.attributes.color.needsUpdate = true
  })

  if (mode === 'none') return null

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        size={mode === 'distant' ? 0.42 : 0.65}
        vertexColors
        transparent
        opacity={0.95}
        depthWrite={false}
        blending={THREE.AdditiveBlending}
        toneMapped={false}
        sizeAttenuation
      />
    </points>
  )
}

export function FloatingSkyLanterns3D({
  count,
  shrinking,
  reducedMotion,
}: {
  count: number
  shrinking: boolean
  reducedMotion: boolean
}) {
  const groupRef = useRef<THREE.Group>(null)
  const paper = useMemo(() => getPBRTextures('paper', 1, 2), [])
  const timeUniform = useRef({ value: 0 })

  const lanternMaterial = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      map: paper.map,
      color: '#F2A65A',
      roughness: 0.8,
      transmission: 0.25,
      thickness: 0.1,
      side: THREE.DoubleSide,
    })
    const uTime = timeUniform.current
    mat.customProgramCacheKey = () => 'small-lantern-sss-v1'
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uLanternTime = uTime
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSmallLanternPos;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSmallLanternPos = position;')
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          '#include <common>\nuniform float uLanternTime;\nvarying vec3 vSmallLanternPos;'
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
float fd = length(vSmallLanternPos - vec3(0.0, -0.26, 0.0));
float flk = 0.88 + 0.12 * sin(uLanternTime * 5.8 + vSmallLanternPos.x * 4.0);
float glow = exp(-fd * 3.4) * flk;
totalEmissiveRadiance += mix(vec3(1.2, 0.5, 0.15), vec3(2.3, 1.75, 0.9), glow) * glow * 1.4;`
        )
    }
    return mat
  }, [paper])

  const lanterns = useMemo(
    () =>
      Array.from({ length: count }, (_, i) => ({
        x: (Math.random() - 0.5) * 36,
        y: 0.8 + (i / count) * 24,
        z: -6 - Math.random() * 28,
        scale: 0.42 + Math.random() * 0.62,
        speed: 0.75 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
      })),
    [count]
  )

  useFrame((state, delta) => {
    const grp = groupRef.current
    if (!grp) return
    const step = Math.min(delta, 0.05)
    timeUniform.current.value += step
    const t = state.clock.elapsedTime
    grp.children.forEach((child, idx) => {
      const l = lanterns[idx]
      if (!l) return
      if (!reducedMotion) {
        l.y += l.speed * (shrinking ? 1.3 : 1) * step
        if (l.y > 28) {
          l.y = 0.2
          l.x = (Math.random() - 0.5) * 36
        }
      }
      child.position.set(
        l.x + (reducedMotion ? 0 : Math.sin(t * 0.7 + l.phase) * 0.45),
        l.y,
        l.z
      )
      const shrink = shrinking ? Math.max(0.18, 1 - Math.max(0, l.y - 6) * 0.04) : 1
      child.scale.setScalar(l.scale * shrink)
    })
  })

  return (
    <group ref={groupRef}>
      {lanterns.map((l, idx) => (
        <group key={idx} position={[l.x, l.y, l.z]} scale={l.scale}>
          <mesh material={lanternMaterial}>
            <cylinderGeometry args={[0.38, 0.26, 0.78, 10, 1, true]} />
          </mesh>
          <mesh position={[0, -0.28, 0]}>
            <sphereGeometry args={[0.14, 8, 8]} />
            <meshBasicMaterial color={[2.5, 2.0, 1.2]} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
