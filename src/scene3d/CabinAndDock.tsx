import { Component, Suspense, type ReactNode, useMemo, useRef } from 'react'
import { Detailed, useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { sampleTerrainHeight } from './MountainTerrain'
import { getPBRTextures } from './textures'

useGLTF.setDecoderPath('/draco/')

class ModelErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (this.state.failed) return this.props.fallback
    return this.props.children
  }
}

function ProceduralLanternMesh({ lit, intensity }: { lit: boolean; intensity: number }) {
  return (
    <group>
      <mesh position={[0, 0.04, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.16, 0.06, 8]} />
        <meshStandardMaterial color="#1E1815" metalness={0.8} roughness={0.38} />
      </mesh>
      <mesh position={[0, 0.22, 0]}>
        <cylinderGeometry args={[0.11, 0.1, 0.28, 8]} />
        <meshPhysicalMaterial
          color="#FAF2E4"
          roughness={0.36}
          transmission={0.62}
          thickness={0.18}
          ior={1.48}
          transparent
          opacity={0.92}
        />
      </mesh>
      <mesh position={[0, 0.39, 0]} castShadow>
        <coneGeometry args={[0.16, 0.1, 8]} />
        <meshStandardMaterial color="#1E1815" metalness={0.82} roughness={0.35} />
      </mesh>
      {lit && (
        <mesh position={[0, 0.2, 0]}>
          <sphereGeometry args={[0.045, 10, 10]} />
          <meshBasicMaterial color={[2.5, 1.9, 1.05]} toneMapped={false} />
        </mesh>
      )}
      {lit && intensity > 0.05 && (
        <pointLight
          position={[0, 0.22, 0]}
          color="#F2A65A"
          intensity={2.4 * intensity}
          distance={9}
          decay={2}
        />
      )}
    </group>
  )
}

function DracoLanternInstance({
  lit,
  intensity,
  castPointLight,
}: {
  lit: boolean
  intensity: number
  castPointLight: boolean
}) {
  const gltf = useGLTF('/assets/models/lantern.glb')
  const cloned = useMemo(() => {
    const scene = gltf.scene.clone(true)
    scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh
        mesh.castShadow = true
        mesh.receiveShadow = true
        if (/glass/i.test(mesh.name)) {
          mesh.material = new THREE.MeshPhysicalMaterial({
            color: '#F6EDE0',
            roughness: 0.34,
            transmission: 0.65,
            thickness: 0.16,
            ior: 1.48,
            transparent: true,
            opacity: 0.88,
          })
        }
      }
    })
    return scene
  }, [gltf.scene])

  return (
    <group>
      <primitive object={cloned} scale={1.45} />
      {lit && (
        <mesh position={[0, 0.16, 0]}>
          <sphereGeometry args={[0.036, 10, 10]} />
          <meshBasicMaterial color={[2.6, 2.0, 1.1]} toneMapped={false} />
        </mesh>
      )}
      {lit && castPointLight && intensity > 0.05 && (
        <pointLight
          position={[0, 0.18, 0]}
          color="#F2A65A"
          intensity={2.6 * intensity}
          distance={10}
          decay={2}
        />
      )}
    </group>
  )
}

function DockLantern({
  position,
  lit,
  intensity,
  castPointLight,
}: {
  position: [number, number, number]
  lit: boolean
  intensity: number
  castPointLight: boolean
}) {
  const flameRef = useRef<THREE.Group>(null)

  useFrame((state) => {
    if (!flameRef.current || !lit) return
    const pulse = 0.92 + 0.08 * Math.sin(state.clock.elapsedTime * 5.2 + position[2])
    flameRef.current.scale.setScalar(pulse)
  })

  return (
    <group position={position} ref={flameRef}>
      <ModelErrorBoundary
        fallback={<ProceduralLanternMesh lit={lit} intensity={castPointLight ? intensity : 0} />}
      >
        <Suspense
          fallback={<ProceduralLanternMesh lit={lit} intensity={castPointLight ? intensity : 0} />}
        >
          <DracoLanternInstance
            lit={lit}
            intensity={intensity}
            castPointLight={castPointLight}
          />
        </Suspense>
      </ModelErrorBoundary>
    </group>
  )
}

export function CabinAndDock({
  quality,
  dockProgress,
  lanternsLit,
  cabinVisible,
  showCouple,
  reducedMotion,
}: {
  quality: 'high' | 'low'
  dockProgress: number
  lanternsLit: number
  cabinVisible: boolean
  showCouple: boolean
  reducedMotion: boolean
}) {
  const anisotropy = quality === 'high' ? 8 : 2
  const wood = useMemo(() => getPBRTextures('wood', 3, anisotropy), [anisotropy])
  const snow = useMemo(() => getPBRTextures('snow', 3, anisotropy), [anisotropy])
  const rock = useMemo(() => getPBRTextures('rock', 3, anisotropy), [anisotropy])

  const cabinGroundY = useMemo(() => sampleTerrainHeight(12.2, -10.5), [])
  const windowLightRef = useRef<THREE.PointLight>(null)

  useFrame((state) => {
    if (!windowLightRef.current || reducedMotion) return
    const flicker =
      1 +
      Math.sin(state.clock.elapsedTime * 4.1) * 0.06 +
      Math.cos(state.clock.elapsedTime * 7.3) * 0.04
    windowLightRef.current.intensity = 4.2 * flicker
  })

  const planks = useMemo(() => Array.from({ length: 22 }, (_, i) => 13.4 - i * 0.46), [])
  const dockY = THREE.MathUtils.lerp(-1.9, 0.36, dockProgress)

  return (
    <group>
      {cabinVisible && (
        <group
          position={[12.2, Math.max(0.25, cabinGroundY - 0.15), -10.5]}
          rotation={[0, -0.58, 0]}
        >
          <Detailed distances={[0, 32]}>
            <group>
              <mesh position={[0, 0.2, 0]} receiveShadow castShadow>
                <boxGeometry args={[4.4, 0.5, 3.6]} />
                <meshStandardMaterial
                  map={rock.map}
                  normalMap={rock.normalMap}
                  roughnessMap={rock.roughnessMap}
                  roughness={0.92}
                />
              </mesh>
              <mesh position={[0, 1.45, 0]} castShadow receiveShadow>
                <boxGeometry args={[4.0, 2.0, 3.2]} />
                <meshStandardMaterial
                  map={wood.map}
                  normalMap={wood.normalMap}
                  roughnessMap={wood.roughnessMap}
                  roughness={0.78}
                  color="#6B4A35"
                />
              </mesh>
              <mesh position={[-1.08, 2.86, 0]} rotation={[0, 0, 0.58]} castShadow receiveShadow>
                <boxGeometry args={[2.75, 0.16, 3.8]} />
                <meshStandardMaterial
                  map={wood.map}
                  roughness={0.82}
                  color="#3B281E"
                />
              </mesh>
              <mesh position={[1.08, 2.86, 0]} rotation={[0, 0, -0.58]} castShadow receiveShadow>
                <boxGeometry args={[2.75, 0.16, 3.8]} />
                <meshStandardMaterial
                  map={wood.map}
                  roughness={0.82}
                  color="#3B281E"
                />
              </mesh>
              <mesh position={[-1.1, 2.98, 0]} rotation={[0, 0, 0.58]} receiveShadow>
                <boxGeometry args={[2.72, 0.14, 3.78]} />
                <meshPhysicalMaterial
                  map={snow.map}
                  normalMap={snow.normalMap}
                  roughness={0.72}
                  sheen={0.48}
                  sheenRoughness={0.52}
                  sheenColor="#DCE7FF"
                  transmission={0.08}
                  thickness={0.16}
                />
              </mesh>
              <mesh position={[1.1, 2.98, 0]} rotation={[0, 0, -0.58]} receiveShadow>
                <boxGeometry args={[2.72, 0.14, 3.78]} />
                <meshPhysicalMaterial
                  map={snow.map}
                  normalMap={snow.normalMap}
                  roughness={0.72}
                  sheen={0.48}
                  sheenRoughness={0.52}
                  sheenColor="#DCE7FF"
                  transmission={0.08}
                  thickness={0.16}
                />
              </mesh>
              <mesh position={[1.2, 3.3, -0.6]} castShadow>
                <boxGeometry args={[0.52, 1.5, 0.52]} />
                <meshStandardMaterial map={rock.map} roughness={0.94} />
              </mesh>
              <mesh position={[-0.8, 1.45, 1.62]}>
                <planeGeometry args={[0.85, 0.85]} />
                <meshBasicMaterial color={[2.1, 1.45, 0.72]} toneMapped={false} />
              </mesh>
              <mesh position={[0.85, 1.45, 1.62]}>
                <planeGeometry args={[0.85, 0.85]} />
                <meshBasicMaterial color={[2.25, 1.62, 0.88]} toneMapped={false} />
              </mesh>
              <mesh position={[-2.02, 1.45, 0]} rotation={[0, -Math.PI / 2, 0]}>
                <planeGeometry args={[0.9, 0.8]} />
                <meshBasicMaterial color={[2.0, 1.35, 0.65]} toneMapped={false} />
              </mesh>
              <pointLight
                ref={windowLightRef}
                position={[-0.2, 1.5, 2.8]}
                color="#F2A65A"
                intensity={4.2}
                distance={16}
                decay={2}
              />
            </group>

            <group>
              <mesh position={[0, 1.35, 0]}>
                <boxGeometry args={[4.0, 2.1, 3.2]} />
                <meshStandardMaterial color="#4A3224" roughness={0.85} />
              </mesh>
              <mesh position={[0, 2.9, 0]} rotation={[0, Math.PI / 4, 0]}>
                <coneGeometry args={[3.1, 1.4, 4]} />
                <meshStandardMaterial color="#E6ECF5" roughness={0.78} />
              </mesh>
              <mesh position={[-0.8, 1.45, 1.62]}>
                <planeGeometry args={[0.9, 0.8]} />
                <meshBasicMaterial color="#F2A65A" toneMapped={false} />
              </mesh>
            </group>
          </Detailed>
        </group>
      )}

      {dockProgress > 0.02 && (
        <group position={[0, dockY, 0]}>
          <mesh position={[-1.08, -0.06, 8.2]} castShadow receiveShadow>
            <boxGeometry args={[0.16, 0.14, 10.6]} />
            <meshStandardMaterial
              map={wood.map}
              normalMap={wood.normalMap}
              roughnessMap={wood.roughnessMap}
              roughness={0.32}
              color="#3A281F"
            />
          </mesh>
          <mesh position={[1.08, -0.06, 8.2]} castShadow receiveShadow>
            <boxGeometry args={[0.16, 0.14, 10.6]} />
            <meshStandardMaterial
              map={wood.map}
              normalMap={wood.normalMap}
              roughnessMap={wood.roughnessMap}
              roughness={0.32}
              color="#3A281F"
            />
          </mesh>

          {planks.map((z, idx) => (
            <mesh
              key={idx}
              position={[0, 0.04, z]}
              rotation={[0, ((idx % 3) - 1) * 0.008, 0]}
              castShadow
              receiveShadow
            >
              <boxGeometry args={[2.56, 0.075, 0.39]} />
              <meshStandardMaterial
                map={wood.map}
                normalMap={wood.normalMap}
                roughnessMap={wood.roughnessMap}
                aoMap={wood.aoMap}
                roughness={0.28 + (idx % 4) * 0.03}
                metalness={0.05}
                color="#4B3427"
              />
            </mesh>
          ))}

          {[
            [-1.18, 8.8],
            [1.18, 8.8],
            [-1.18, 5.9],
            [1.18, 5.9],
            [-1.18, 3.2],
            [1.18, 3.2],
          ].map(([px, pz], i) => (
            <mesh key={i} position={[px, -0.34, pz]} castShadow receiveShadow>
              <cylinderGeometry args={[0.11, 0.13, 2.25, 10]} />
              <meshStandardMaterial
                map={wood.map}
                normalMap={wood.normalMap}
                roughness={0.26}
                color="#2E2019"
              />
            </mesh>
          ))}

          <DockLantern
            position={[-1.18, 0.78, 8.8]}
            lit={lanternsLit >= 0.25}
            intensity={Math.min(1, Math.max(0, (lanternsLit - 0.15) * 3))}
            castPointLight={quality === 'high'}
          />
          <DockLantern
            position={[1.18, 0.78, 8.8]}
            lit={lanternsLit >= 0.5}
            intensity={Math.min(1, Math.max(0, (lanternsLit - 0.4) * 3))}
            castPointLight={false}
          />
          <DockLantern
            position={[-1.18, 0.78, 3.2]}
            lit={lanternsLit >= 0.75}
            intensity={Math.min(1, Math.max(0, (lanternsLit - 0.65) * 3))}
            castPointLight
          />
          <DockLantern
            position={[1.18, 0.78, 3.2]}
            lit={lanternsLit >= 0.92}
            intensity={Math.min(1, Math.max(0, (lanternsLit - 0.85) * 4))}
            castPointLight
          />

          {showCouple && (
            <group position={[0, 0.08, 4.1]}>
              <group position={[-0.22, 0, 0]}>
                <mesh position={[0, 0.62, 0]} castShadow>
                  <cylinderGeometry args={[0.16, 0.23, 1.15, 12]} />
                  <meshStandardMaterial color="#101320" roughness={0.85} />
                </mesh>
                <mesh position={[0, 1.32, 0]} castShadow>
                  <sphereGeometry args={[0.135, 14, 14]} />
                  <meshStandardMaterial color="#141726" roughness={0.78} />
                </mesh>
              </group>
              <group position={[0.2, 0, 0.03]}>
                <mesh position={[0, 0.58, 0]} castShadow>
                  <cylinderGeometry args={[0.145, 0.21, 1.06, 12]} />
                  <meshStandardMaterial color="#141624" roughness={0.84} />
                </mesh>
                <mesh position={[0, 1.23, 0]} castShadow>
                  <sphereGeometry args={[0.125, 14, 14]} />
                  <meshStandardMaterial color="#181A2A" roughness={0.76} />
                </mesh>
              </group>
            </group>
          )}
        </group>
      )}

      {showCouple && (
        <group position={[-9.5, 0.75, -26.5]}>
          {[-4.2, -2.6, -1.2, 0.4, 2.0, 3.8, 5.4].map((vx, i) => (
            <mesh key={i} position={[vx, (i % 3) * 0.28, (i % 2) * 0.6]}>
              <sphereGeometry args={[0.11, 8, 8]} />
              <meshBasicMaterial color={[2.2, 1.5, 0.7]} toneMapped={false} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  )
}
