import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { motionState } from '../motion/sceneClock'
import { getPBRTextures } from './textures'

export function Envelope3DModel({
  reducedMotion,
  photoUrls,
}: {
  reducedMotion: boolean
  photoUrls: string[]
}) {
  const rootRef = useRef<THREE.Group>(null)
  const flapRef = useRef<THREE.Group>(null)
  const sealGroupRef = useRef<THREE.Group>(null)
  const leftSealRef = useRef<THREE.Mesh>(null)
  const rightSealRef = useRef<THREE.Mesh>(null)
  const cardRef = useRef<THREE.Mesh>(null)
  const trailRef = useRef<THREE.Mesh>(null)

  const paper = useMemo(() => getPBRTextures('paper', 2, 4), [])
  const wood = useMemo(() => getPBRTextures('wood', 1, 2), [])

  const flapGeometry = useMemo(() => {
    const shape = new THREE.Shape()
    shape.moveTo(-1.85, 0)
    shape.lineTo(1.85, 0)
    shape.lineTo(0, -1.25)
    shape.closePath()
    return new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: false })
  }, [])

  const polaroidTextures = useMemo(() => {
    const loader = new THREE.TextureLoader()
    return photoUrls.slice(0, 6).map((url) => {
      const tex = loader.load(url)
      tex.colorSpace = THREE.SRGBColorSpace
      return tex
    })
  }, [photoUrls])

  useEffect(() => {
    return () => {
      flapGeometry.dispose()
      polaroidTextures.forEach((t) => t.dispose())
    }
  }, [flapGeometry, polaroidTextures])

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const openingStep = motionState.envelopeOpeningStep
    const tiltX = motionState.envelopeTiltX
    const tiltY = motionState.envelopeTiltY

    if (rootRef.current) {
      const bob = reducedMotion || openingStep > 0 ? 0 : Math.sin(t * 1.45) * 0.09
      rootRef.current.position.y = THREE.MathUtils.damp(
        rootRef.current.position.y,
        0.15 + bob,
        6,
        step
      )
      rootRef.current.rotation.x = THREE.MathUtils.damp(
        rootRef.current.rotation.x,
        openingStep > 0 ? -0.14 : tiltX * 0.25,
        7,
        step
      )
      rootRef.current.rotation.y = THREE.MathUtils.damp(
        rootRef.current.rotation.y,
        openingStep > 0 ? 0 : tiltY * 0.28,
        7,
        step
      )
      const targetScale = openingStep === 3 ? 1.42 : 1
      rootRef.current.scale.setScalar(
        THREE.MathUtils.damp(rootRef.current.scale.x, targetScale, 5.5, step)
      )
    }

    if (flapRef.current) {
      const targetFlap = openingStep >= 1 ? -Math.PI * 0.92 : 0.015
      flapRef.current.rotation.x = THREE.MathUtils.damp(
        flapRef.current.rotation.x,
        targetFlap,
        7,
        step
      )
    }

    if (sealGroupRef.current) {
      sealGroupRef.current.visible = openingStep < 2
    }

    if (leftSealRef.current && rightSealRef.current) {
      const crack = openingStep >= 1 ? 1 : 0
      leftSealRef.current.position.x = THREE.MathUtils.damp(
        leftSealRef.current.position.x,
        -crack * 0.24,
        8,
        step
      )
      leftSealRef.current.rotation.z = THREE.MathUtils.damp(
        leftSealRef.current.rotation.z,
        crack * 0.35,
        8,
        step
      )
      rightSealRef.current.position.x = THREE.MathUtils.damp(
        rightSealRef.current.position.x,
        crack * 0.24,
        8,
        step
      )
      rightSealRef.current.rotation.z = THREE.MathUtils.damp(
        rightSealRef.current.rotation.z,
        -crack * 0.35,
        8,
        step
      )
    }

    if (cardRef.current) {
      const targetCardY = openingStep >= 3 ? 2.4 : openingStep >= 2 ? 1.35 : 0
      const targetCardZ = openingStep >= 2 ? 0.16 : 0.01
      cardRef.current.position.y = THREE.MathUtils.damp(
        cardRef.current.position.y,
        targetCardY,
        6,
        step
      )
      cardRef.current.position.z = THREE.MathUtils.damp(
        cardRef.current.position.z,
        targetCardZ,
        6,
        step
      )
    }

    if (trailRef.current) {
      trailRef.current.visible = openingStep < 2
      if (!reducedMotion && openingStep < 2) {
        trailRef.current.position.x = Math.cos(t * 1.1) * 2.15
        trailRef.current.position.y = Math.sin(t * 1.1) * 1.35 + 0.15
      }
    }
  })

  return (
    <group position={[0, 1.4, 5.2]}>
      <pointLight position={[0, 0.2, 2.6]} color="#FFE2AF" intensity={2.1} distance={8} />
      <pointLight position={[0, 0.3, -1.5]} color="#F2A65A" intensity={3.2} distance={8} />

      <group ref={rootRef}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.72, 2.42, 0.06]} />
          <meshPhysicalMaterial
            map={paper.map}
            normalMap={paper.normalMap}
            roughnessMap={paper.roughnessMap}
            color="#F5E9D3"
            roughness={0.84}
            transmission={0.18}
            thickness={0.07}
            attenuationColor="#F2BA78"
            attenuationDistance={0.34}
            sheen={0.55}
            sheenColor="#FFE9C2"
            emissive="#8F5624"
            emissiveIntensity={0.08}
          />
        </mesh>

        {[-1.5, -0.9, -0.3, 0.3, 0.9, 1.5].map((x, idx) => (
          <mesh key={idx} position={[x, 1.18, 0.036]}>
            <boxGeometry args={[0.26, 0.05, 0.008]} />
            <meshStandardMaterial
              color={idx % 2 === 0 ? '#9E3B32' : '#1E2A4A'}
              roughness={0.68}
            />
          </mesh>
        ))}

        <mesh ref={cardRef} position={[0, 0, 0.01]} castShadow>
          <boxGeometry args={[3.38, 2.1, 0.025]} />
          <meshPhysicalMaterial
            map={paper.map}
            normalMap={paper.normalMap}
            color="#FAF2E1"
            roughness={0.8}
            transmission={0.16}
            thickness={0.06}
            attenuationColor="#F2C88C"
            attenuationDistance={0.36}
            sheen={0.45}
            sheenColor="#FFF4DC"
          />
        </mesh>

        <group ref={flapRef} position={[0, 1.2, 0.042]}>
          <mesh geometry={flapGeometry} castShadow>
            <meshPhysicalMaterial
              map={paper.map}
              normalMap={paper.normalMap}
              roughnessMap={paper.roughnessMap}
              color="#EFE2C6"
              roughness={0.84}
              transmission={0.2}
              thickness={0.07}
              attenuationColor="#F2BA78"
              attenuationDistance={0.32}
              sheen={0.52}
              sheenColor="#FFE8BC"
            />
          </mesh>
        </group>

        <group ref={sealGroupRef} position={[0, -0.05, 0.065]}>
          <mesh ref={leftSealRef} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.3, 0.06, 20, 1, false, 0, Math.PI]} />
            <meshPhysicalMaterial
              color="#9E3B32"
              roughness={0.18}
              clearcoat={1}
              clearcoatRoughness={0.11}
              transmission={0.22}
              thickness={0.18}
              attenuationColor="#E04B35"
              attenuationDistance={0.24}
              ior={1.52}
            />
          </mesh>
          <mesh ref={rightSealRef} rotation={[Math.PI / 2, 0, Math.PI]} castShadow>
            <cylinderGeometry args={[0.28, 0.3, 0.06, 20, 1, false, 0, Math.PI]} />
            <meshPhysicalMaterial
              color="#8B3028"
              roughness={0.18}
              clearcoat={1}
              clearcoatRoughness={0.11}
              transmission={0.22}
              thickness={0.18}
              attenuationColor="#E04B35"
              attenuationDistance={0.24}
              ior={1.52}
            />
          </mesh>
        </group>

        <group position={[-1.42, -0.82, 0.08]}>
          {[0, 1, 2, 3, 4].map((p) => {
            const ang = (p / 5) * Math.PI * 2
            return (
              <mesh
                key={p}
                position={[Math.cos(ang) * 0.11, Math.sin(ang) * 0.11, 0]}
              >
                <sphereGeometry args={[0.075, 10, 10]} />
                <meshPhysicalMaterial
                  color="#FAF6EE"
                  roughness={0.48}
                  transmission={0.42}
                  thickness={0.08}
                  attenuationColor="#FFE6BE"
                  attenuationDistance={0.26}
                  sheen={0.6}
                  sheenColor="#FFFFFF"
                />
              </mesh>
            )
          })}
          <mesh position={[0, 0, 0.04]}>
            <sphereGeometry args={[0.05, 10, 10]} />
            <meshStandardMaterial color="#E8C98A" roughness={0.45} />
          </mesh>
        </group>
      </group>

      <mesh ref={trailRef} position={[2.1, 0.15, 0.1]}>
        <sphereGeometry args={[0.055, 10, 10]} />
        <meshBasicMaterial color={[2.3, 1.85, 1.05]} toneMapped={false} />
      </mesh>

      {polaroidTextures.map((tex, idx) => {
        const ang = (idx / Math.max(1, polaroidTextures.length)) * Math.PI * 2 - 0.5
        const px = Math.cos(ang) * 2.95
        const py = Math.sin(ang) * 1.65 + 0.15
        return (
          <group
            key={idx}
            position={[px, py, -0.4]}
            rotation={[0, -px * 0.08, idx % 2 === 0 ? -0.14 : 0.14]}
          >
            <mesh castShadow>
              <boxGeometry args={[0.92, 1.08, 0.025]} />
              <meshStandardMaterial color="#FAF5EA" roughness={0.84} />
            </mesh>
            <mesh position={[0, 0.07, 0.016]}>
              <planeGeometry args={[0.78, 0.78]} />
              <meshStandardMaterial map={tex} roughness={0.55} />
            </mesh>
            <mesh position={[0, 0.52, 0.02]}>
              <boxGeometry args={[0.32, 0.1, 0.008]} />
              <meshStandardMaterial map={wood.map} color="#E8C98A" transparent opacity={0.75} />
            </mesh>
          </group>
        )
      })}
    </group>
  )
}

export function HeroSkyLantern3D({ reducedMotion }: { reducedMotion: boolean }) {
  const paper = useMemo(() => getPBRTextures('paper', 1, 4), [])
  const timeUniform = useRef({ value: 0 })
  const opacityUniform = useRef({ value: 1 })

  const heroGroupRef = useRef<THREE.Group>(null)
  const foldGroupRef = useRef<THREE.Group>(null)
  const foldMatRef = useRef<THREE.MeshPhysicalMaterial>(null)
  const bodyGroupRef = useRef<THREE.Group>(null)
  const capMatRef = useRef<THREE.MeshStandardMaterial>(null)
  const lightRef = useRef<THREE.PointLight>(null)

  const lanternMaterial = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      map: paper.map,
      normalMap: paper.normalMap,
      roughnessMap: paper.roughnessMap,
      color: '#F4B673',
      roughness: 0.78,
      transmission: 0.28,
      thickness: 0.14,
      attenuationColor: '#F29A49',
      attenuationDistance: 0.25,
      transparent: true,
      side: THREE.DoubleSide,
    })

    const uTime = timeUniform.current
    const uOpacity = opacityUniform.current

    mat.customProgramCacheKey = () => 'sky-lantern-sss-v1'
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uLanternTime = uTime
      shader.uniforms.uLanternOpacity = uOpacity

      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
varying vec3 vLanternLocalPos;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
vLanternLocalPos = position;`
        )

      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
uniform float uLanternTime;
uniform float uLanternOpacity;
varying vec3 vLanternLocalPos;`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
float flameDist = length(vLanternLocalPos - vec3(0.0, -0.45, 0.0));
float flicker = 0.9 + 0.1 * sin(uLanternTime * 6.5 + vLanternLocalPos.x * 3.0);
float fiberThickness = clamp(diffuseColor.r * 0.75 + 0.25, 0.3, 1.0);
float ribShadow = smoothstep(0.02, 0.18, abs(sin(atan(vLanternLocalPos.z, vLanternLocalPos.x) * 4.0)));
float sssCore = exp(-flameDist * 2.15) * flicker * (1.25 - fiberThickness * 0.38) * mix(0.62, 1.0, ribShadow);
vec3 sssGlow = mix(vec3(1.15, 0.44, 0.12), vec3(2.5, 1.85, 0.95), clamp(sssCore, 0.0, 1.0));
totalEmissiveRadiance += sssGlow * sssCore * 1.45 * uLanternOpacity;
diffuseColor.a = uLanternOpacity;`
        )
    }

    return mat
  }, [paper])

  useEffect(() => {
    return () => {
      lanternMaterial.dispose()
    }
  }, [lanternMaterial])

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05)
    if (!reducedMotion) {
      timeUniform.current.value += step
    }

    const fold = motionState.lanternFold
    const swell = motionState.lanternSwell
    const rise = motionState.lanternRise
    const midnight = motionState.lanternMidnight
    const opacity = Math.max(0, 1 - Math.max(0, (midnight - 0.75) / 0.25))
    opacityUniform.current.value = swell * opacity

    if (heroGroupRef.current) {
      heroGroupRef.current.position.set(0, 1.6 + rise * 14 + midnight * 10, 2.2 - rise * 4)
      heroGroupRef.current.scale.setScalar(Math.max(0.14, 1 - midnight * 0.85))
    }

    if (foldGroupRef.current && foldMatRef.current) {
      foldGroupRef.current.visible = swell < 0.85
      foldGroupRef.current.rotation.x = fold * 0.45
      foldGroupRef.current.scale.set(1, Math.max(0.32, 1 - fold * 0.65), 1)
      foldMatRef.current.opacity = Math.max(0, 1 - swell)
    }

    if (bodyGroupRef.current) {
      bodyGroupRef.current.visible = swell > 0.15 && opacity > 0.02
    }
    if (capMatRef.current) {
      capMatRef.current.emissiveIntensity = 0.65 * opacity
    }
    if (lightRef.current) {
      lightRef.current.intensity = 4.5 * swell * opacity
    }
  })

  return (
    <group ref={heroGroupRef} position={[0, 1.6, 2.2]}>
      <group ref={foldGroupRef}>
        <mesh castShadow>
          <boxGeometry args={[1.4, 1.8, 0.04]} />
          <meshPhysicalMaterial
            ref={foldMatRef}
            map={paper.map}
            normalMap={paper.normalMap}
            color="#F5E9D3"
            roughness={0.82}
            transmission={0.18}
            thickness={0.07}
            transparent
          />
        </mesh>
      </group>

      <group ref={bodyGroupRef} visible={false}>
        <mesh material={lanternMaterial}>
          <cylinderGeometry args={[0.66, 0.44, 1.48, 20, 1, true]} />
        </mesh>
        <mesh position={[0, 0.74, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.66, 20]} />
          <meshStandardMaterial
            ref={capMatRef}
            color="#C87538"
            emissive="#A64E1C"
            emissiveIntensity={0.65}
            roughness={0.86}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0, -0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.44, 0.025, 8, 20]} />
          <meshStandardMaterial color="#3A261A" roughness={0.6} />
        </mesh>
        <mesh position={[0, -0.58, 0]}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshBasicMaterial color={[2.8, 2.2, 1.35]} toneMapped={false} />
        </mesh>
        <pointLight
          ref={lightRef}
          position={[0, -0.45, 0]}
          color="#F2A65A"
          intensity={0}
          distance={18}
          decay={2}
        />
      </group>
    </group>
  )
}
