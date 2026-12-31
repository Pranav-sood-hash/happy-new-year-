import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getPBRTextures } from './textures'

export function Envelope3DModel({
  tiltX,
  tiltY,
  openingStep,
  reducedMotion,
  photoUrls,
}: {
  tiltX: number
  tiltY: number
  openingStep: 0 | 1 | 2 | 3
  reducedMotion: boolean
  photoUrls: string[]
}) {
  const rootRef = useRef<THREE.Group>(null)
  const flapRef = useRef<THREE.Group>(null)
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

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    if (rootRef.current) {
      const bob = reducedMotion || openingStep > 0 ? 0 : Math.sin(t * 1.45) * 0.09
      rootRef.current.position.y = THREE.MathUtils.lerp(
        rootRef.current.position.y,
        0.15 + bob,
        step * 6
      )
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        (openingStep > 0 ? -0.14 : tiltX * 0.25),
        step * 6
      )
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        openingStep > 0 ? 0 : tiltY * 0.28,
        step * 6
      )
      const targetScale = openingStep === 3 ? 1.42 : 1
      rootRef.current.scale.setScalar(
        THREE.MathUtils.lerp(rootRef.current.scale.x, targetScale, step * 5)
      )
    }

    if (flapRef.current) {
      const targetFlap = openingStep >= 1 ? -Math.PI * 0.92 : 0.015
      flapRef.current.rotation.x = THREE.MathUtils.lerp(
        flapRef.current.rotation.x,
        targetFlap,
        step * 7
      )
    }

    if (leftSealRef.current && rightSealRef.current) {
      const crack = openingStep >= 1 ? 1 : 0
      leftSealRef.current.position.x = THREE.MathUtils.lerp(
        leftSealRef.current.position.x,
        -crack * 0.24,
        step * 8
      )
      leftSealRef.current.rotation.z = THREE.MathUtils.lerp(
        leftSealRef.current.rotation.z,
        crack * 0.35,
        step * 8
      )
      rightSealRef.current.position.x = THREE.MathUtils.lerp(
        rightSealRef.current.position.x,
        crack * 0.24,
        step * 8
      )
      rightSealRef.current.rotation.z = THREE.MathUtils.lerp(
        rightSealRef.current.rotation.z,
        -crack * 0.35,
        step * 8
      )
    }

    if (cardRef.current) {
      const targetCardY = openingStep >= 3 ? 2.4 : openingStep >= 2 ? 1.35 : 0
      const targetCardZ = openingStep >= 2 ? 0.16 : 0.01
      cardRef.current.position.y = THREE.MathUtils.lerp(
        cardRef.current.position.y,
        targetCardY,
        step * 6
      )
      cardRef.current.position.z = THREE.MathUtils.lerp(
        cardRef.current.position.z,
        targetCardZ,
        step * 6
      )
    }

    if (trailRef.current && !reducedMotion) {
      trailRef.current.position.x = Math.cos(t * 1.1) * 2.15
      trailRef.current.position.y = Math.sin(t * 1.1) * 1.35 + 0.15
    }
  })

  return (
    <group position={[0, 1.4, 5.2]}>
      <pointLight position={[0, 0.2, 2.6]} color="#FFE2AF" intensity={2.2} distance={8} />
      <pointLight position={[-1.4, 1.2, 2.4]} color="#F2A65A" intensity={1.1} distance={9} />

      <group ref={rootRef}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[3.72, 2.42, 0.06]} />
          <meshStandardMaterial
            map={paper.map}
            normalMap={paper.normalMap}
            roughnessMap={paper.roughnessMap}
            color="#F5E9D3"
            roughness={0.86}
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
          <meshStandardMaterial
            map={paper.map}
            normalMap={paper.normalMap}
            color="#FAF2E1"
            roughness={0.82}
          />
        </mesh>

        <group ref={flapRef} position={[0, 1.2, 0.042]}>
          <mesh geometry={flapGeometry} castShadow>
            <meshStandardMaterial
              map={paper.map}
              normalMap={paper.normalMap}
              roughnessMap={paper.roughnessMap}
              color="#EFE2C6"
              roughness={0.85}
            />
          </mesh>
        </group>

        <group position={[0, -0.05, 0.065]} visible={openingStep < 2}>
          <mesh ref={leftSealRef} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.28, 0.3, 0.06, 20, 1, false, 0, Math.PI]} />
            <meshPhysicalMaterial
              color="#9E3B32"
              roughness={0.18}
              clearcoat={1}
              clearcoatRoughness={0.12}
            />
          </mesh>
          <mesh ref={rightSealRef} rotation={[Math.PI / 2, 0, Math.PI]} castShadow>
            <cylinderGeometry args={[0.28, 0.3, 0.06, 20, 1, false, 0, Math.PI]} />
            <meshPhysicalMaterial
              color="#8B3028"
              roughness={0.18}
              clearcoat={1}
              clearcoatRoughness={0.12}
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
                <meshStandardMaterial color="#FAF6EE" roughness={0.62} />
              </mesh>
            )
          })}
          <mesh position={[0, 0, 0.04]}>
            <sphereGeometry args={[0.05, 10, 10]} />
            <meshStandardMaterial color="#E8C98A" roughness={0.45} />
          </mesh>
        </group>
      </group>

      {openingStep < 2 && (
        <mesh ref={trailRef} position={[2.1, 0.15, 0.1]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshBasicMaterial color="#FFE3A3" toneMapped={false} />
        </mesh>
      )}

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

export function HeroSkyLantern3D({
  fold,
  swell,
  rise,
  midnight,
}: {
  fold: number
  swell: number
  rise: number
  midnight: number
}) {
  const paper = useMemo(() => getPBRTextures('paper', 1, 4), [])
  const yPos = 1.6 + rise * 14 + midnight * 10
  const scale = Math.max(0.14, 1 - midnight * 0.85)
  const opacity = Math.max(0, 1 - Math.max(0, (midnight - 0.75) / 0.25))

  return (
    <group position={[0, yPos, 2.2 - rise * 4]} scale={scale}>
      {swell < 0.85 && (
        <group
          rotation={[fold * 0.45, 0, 0]}
          scale={[1, Math.max(0.32, 1 - fold * 0.65), 1]}
        >
          <mesh castShadow>
            <boxGeometry args={[1.4, 1.8, 0.04]} />
            <meshStandardMaterial
              map={paper.map}
              normalMap={paper.normalMap}
              color="#F5E9D3"
              roughness={0.82}
              transparent
              opacity={1 - swell}
            />
          </mesh>
        </group>
      )}

      {swell > 0.15 && opacity > 0.02 && (
        <group>
          <mesh>
            <cylinderGeometry args={[0.66, 0.44, 1.48, 16, 1, true]} />
            <meshPhysicalMaterial
              map={paper.map}
              normalMap={paper.normalMap}
              color="#F4B26B"
              emissive="#F28A38"
              emissiveIntensity={1.8 * opacity}
              roughness={0.78}
              transmission={0.34}
              thickness={0.12}
              transparent
              opacity={swell * opacity}
              side={THREE.DoubleSide}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[0, 0.74, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.66, 16]} />
            <meshStandardMaterial
              color="#D98B48"
              emissive="#D96B27"
              emissiveIntensity={0.8 * opacity}
              roughness={0.84}
              side={THREE.DoubleSide}
            />
          </mesh>
          <mesh position={[0, -0.72, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.44, 0.025, 8, 20]} />
            <meshStandardMaterial color="#3A261A" roughness={0.6} />
          </mesh>
          <mesh position={[0, -0.58, 0]}>
            <sphereGeometry args={[0.16, 12, 12]} />
            <meshBasicMaterial color="#FFF5DB" toneMapped={false} />
          </mesh>
          <pointLight
            position={[0, -0.45, 0]}
            color="#F2A65A"
            intensity={4.5 * swell * opacity}
            distance={18}
            decay={2}
          />
        </group>
      )}
    </group>
  )
}
