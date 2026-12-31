import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { motionState } from '../motion/sceneClock'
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

  useEffect(() => {
    return () => {
      ref.current?.geometry.dispose()
      ;(ref.current?.material as THREE.Material | undefined)?.dispose()
    }
  }, [])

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

  useEffect(() => {
    return () => {
      ref.current?.geometry.dispose()
      ;(ref.current?.material as THREE.Material | undefined)?.dispose()
    }
  }, [])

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
  quality,
  reducedMotion,
}: {
  quality: 'high' | 'low'
  reducedMotion: boolean
}) {
  const maxRockets = 6
  const sparksPerRocket = Math.round(72 * (quality === 'high' ? 1 : 0.58))
  const total = maxRockets * sparksPerRocket

  const ref = useRef<THREE.Points>(null)
  const sprite = useMemo(() => getSoftParticleTexture(), [])
  const timerRef = useRef(0)
  const bloomFiredRef = useRef(false)
  const lastModeRef = useRef<'none' | 'distant' | 'bloom' | 'finale'>('none')

  const { positions, colors, rockets } = useMemo(() => {
    const pos = new Float32Array(total * 3)
    const col = new Float32Array(total * 3)
    const list: FireworkState[] = Array.from({ length: maxRockets }, () => {
      const dirs = new Float32Array(sparksPerRocket * 3)
      const speeds = new Float32Array(sparksPerRocket)
      for (let j = 0; j < sparksPerRocket; j += 1) {
        const theta = Math.random() * Math.PI * 2
        const phi = Math.acos(2 * Math.random() - 1)
        dirs[j * 3] = Math.sin(phi) * Math.cos(theta)
        dirs[j * 3 + 1] = Math.sin(phi) * Math.sin(theta)
        dirs[j * 3 + 2] = Math.cos(phi)
        speeds[j] = 0.55 + Math.random() * 0.65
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
  }, [maxRockets, sparksPerRocket, total])

  const spawn = (
    r: FireworkState,
    mode: 'distant' | 'bloom' | 'finale',
    center: boolean
  ) => {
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
    if (!pts) return
    const mode = motionState.fireworksMode
    if (mode !== lastModeRef.current) {
      lastModeRef.current = mode
      if (mode !== 'bloom') {
        bloomFiredRef.current = false
      }
      timerRef.current = 1.5
    }

    const step = Math.min(delta, 0.05)
    timerRef.current += step

    if (mode === 'bloom' && !bloomFiredRef.current) {
      bloomFiredRef.current = true
      rockets.slice(0, 3).forEach((r, idx) => {
        spawn(r, 'bloom', true)
        r.age = idx * 0.08
      })
    } else if (mode === 'distant' || mode === 'finale') {
      const every = mode === 'distant' ? 2.1 : 0.65
      const poolLimit = mode === 'distant' ? 2 : 6
      if (timerRef.current >= every) {
        timerRef.current = 0
        const idle = rockets.slice(0, poolLimit).find((r) => !r.active)
        if (idle) spawn(idle, mode, false)
      }
    }

    const speedScale = mode === 'distant' ? 3.2 : 5.4
    const posAttr = pts.geometry.attributes.position.array as Float32Array
    const colAttr = pts.geometry.attributes.color.array as Float32Array

    rockets.forEach((rocket, rIdx) => {
      const base = rIdx * sparksPerRocket
      if (!rocket.active) {
        for (let j = 0; j < sparksPerRocket; j += 1) {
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
      for (let j = 0; j < sparksPerRocket; j += 1) {
        const p = (base + j) * 3
        const d = j * 3
        const dist = rocket.speeds[j] * speedScale * rocket.age * drag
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

  useEffect(() => {
    return () => {
      ref.current?.geometry.dispose()
      ;(ref.current?.material as THREE.Material | undefined)?.dispose()
    }
  }, [])

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
        <bufferAttribute attach="attributes-color" args={[colors, 3]} />
      </bufferGeometry>
      <pointsMaterial
        map={sprite}
        size={0.58}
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
  const shellRef = useRef<THREE.InstancedMesh>(null)
  const flameRef = useRef<THREE.InstancedMesh>(null)
  const paper = useMemo(() => getPBRTextures('paper', 1, 2), [])
  const timeUniform = useRef({ value: 0 })
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const shellGeo = useMemo(() => new THREE.CylinderGeometry(0.38, 0.26, 0.78, 10, 1, true), [])
  const flameGeo = useMemo(() => new THREE.SphereGeometry(0.14, 8, 8), [])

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

  const flameMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: new THREE.Color(2.5, 2.0, 1.2), toneMapped: false }),
    []
  )

  useEffect(() => {
    return () => {
      shellGeo.dispose()
      flameGeo.dispose()
      lanternMaterial.dispose()
      flameMat.dispose()
    }
  }, [flameGeo, flameMat, lanternMaterial, shellGeo])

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
    const shells = shellRef.current
    const flames = flameRef.current
    if (!shells || !flames) return
    const step = Math.min(delta, 0.05)
    timeUniform.current.value += step
    const t = state.clock.elapsedTime
    for (let i = 0; i < lanterns.length; i += 1) {
      const l = lanterns[i]
      if (!reducedMotion) {
        l.y += l.speed * (shrinking ? 1.3 : 1) * step
        if (l.y > 28) {
          l.y = 0.2
          l.x = (Math.random() - 0.5) * 36
        }
      }
      const x = l.x + (reducedMotion ? 0 : Math.sin(t * 0.7 + l.phase) * 0.45)
      const shrink = shrinking ? Math.max(0.18, 1 - Math.max(0, l.y - 6) * 0.04) : 1
      const s = l.scale * shrink
      dummy.position.set(x, l.y, l.z)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.setScalar(s)
      dummy.updateMatrix()
      shells.setMatrixAt(i, dummy.matrix)

      dummy.position.set(x, l.y - 0.28 * s, l.z)
      dummy.updateMatrix()
      flames.setMatrixAt(i, dummy.matrix)
    }
    shells.instanceMatrix.needsUpdate = true
    flames.instanceMatrix.needsUpdate = true
  })

  return (
    <group>
      <instancedMesh
        ref={shellRef}
        args={[shellGeo, lanternMaterial, lanterns.length]}
        frustumCulled={false}
      />
      <instancedMesh
        ref={flameRef}
        args={[flameGeo, flameMat, lanterns.length]}
        frustumCulled={false}
      />
    </group>
  )
}
