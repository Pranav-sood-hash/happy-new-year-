import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { motionState } from '../motion/sceneClock'
import { sampleTerrainHeight } from './MountainTerrain'

interface TreePlacement {
  x: number
  y: number
  z: number
  scale: number
  rotY: number
  lod: 0 | 1
}

const buildDetailedPineGeometry = (): {
  trunk: THREE.BufferGeometry
  foliage: THREE.BufferGeometry
  snowCaps: THREE.BufferGeometry
} => {
  const trunk = new THREE.CylinderGeometry(0.14, 0.24, 2.2, 7)
  trunk.translate(0, 1.1, 0)

  const tiers = [
    { r: 1.5, h: 2.3, y: 2.2 },
    { r: 1.22, h: 2.0, y: 3.45 },
    { r: 0.92, h: 1.75, y: 4.55 },
    { r: 0.62, h: 1.4, y: 5.5 },
  ]

  const foliageGeoms: THREE.BufferGeometry[] = []
  const snowGeoms: THREE.BufferGeometry[] = []

  tiers.forEach((tier) => {
    const cone = new THREE.ConeGeometry(tier.r, tier.h, 8)
    cone.translate(0, tier.y, 0)
    foliageGeoms.push(cone)

    const cap = new THREE.ConeGeometry(tier.r * 0.78, tier.h * 0.52, 8)
    cap.translate(0, tier.y + tier.h * 0.27, 0)
    snowGeoms.push(cap)
    cone.dispose()
    cap.dispose()
  })

  const mergeGeoms = (list: THREE.BufferGeometry[]): THREE.BufferGeometry => {
    const positions: number[] = []
    const normals: number[] = []
    const indices: number[] = []
    let vertexOffset = 0

    for (const g of list) {
      const nonIndexed = g.index ? g.toNonIndexed() : g
      const pos = nonIndexed.attributes.position
      const nor = nonIndexed.attributes.normal
      for (let i = 0; i < pos.count; i += 1) {
        positions.push(pos.getX(i), pos.getY(i), pos.getZ(i))
        normals.push(nor.getX(i), nor.getY(i), nor.getZ(i))
        indices.push(vertexOffset + i)
      }
      vertexOffset += pos.count
    }

    const merged = new THREE.BufferGeometry()
    merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
    merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
    merged.setIndex(indices)
    return merged
  }

  return {
    trunk,
    foliage: mergeGeoms(foliageGeoms),
    snowCaps: mergeGeoms(snowGeoms),
  }
}

const buildLowDetailPineGeometry = (): THREE.BufferGeometry => {
  const g1 = new THREE.ConeGeometry(1.4, 3.6, 5)
  g1.translate(0, 2.5, 0)
  const g2 = new THREE.ConeGeometry(1.0, 2.8, 5)
  g2.translate(0, 4.1, 0)

  const positions: number[] = []
  const normals: number[] = []
  for (const g of [g1, g2]) {
    const ni = g.toNonIndexed()
    const pos = ni.attributes.position
    const nor = ni.attributes.normal
    for (let i = 0; i < pos.count; i += 1) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i))
      normals.push(nor.getX(i), nor.getY(i), nor.getZ(i))
    }
    g.dispose()
  }
  const merged = new THREE.BufferGeometry()
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3))
  return merged
}

export function InstancedForest({
  quality,
  isWorldMode,
}: {
  quality: 'high' | 'low'
  isWorldMode: boolean
}) {
  const targetCount = quality === 'high' ? 210 : 110

  const placements = useMemo<TreePlacement[]>(() => {
    const list: TreePlacement[] = []
    let seed = 42
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296
      return seed / 4294967296
    }

    let attempts = 0
    while (list.length < targetCount && attempts < targetCount * 10) {
      attempts += 1
      const x = (rand() - 0.5) * 94
      const z = -48 + rand() * 64
      if (Math.abs(x) < 6.5 && z > -2) continue
      if (x > 6 && x < 18 && z > -18 && z < -6) continue
      if (x < -3 && z > 6) continue

      const y = sampleTerrainHeight(x, z)
      if (y < 0.35 || y > 13) continue

      const distToDock = Math.hypot(x, z - 8)
      const lod: 0 | 1 = distToDock < 34 ? 0 : 1
      list.push({
        x,
        y: y - 0.2,
        z,
        scale: 0.72 + rand() * 0.85,
        rotY: rand() * Math.PI * 2,
        lod,
      })
    }
    return list
  }, [targetCount])

  const lod0Trees = useMemo(() => placements.filter((p) => p.lod === 0), [placements])
  const lod1Trees = useMemo(() => placements.filter((p) => p.lod === 1), [placements])

  const detailed = useMemo(() => buildDetailedPineGeometry(), [])
  const lowDetail = useMemo(() => buildLowDetailPineGeometry(), [])

  const trunkRef = useRef<THREE.InstancedMesh>(null)
  const foliageRef = useRef<THREE.InstancedMesh>(null)
  const snowRef = useRef<THREE.InstancedMesh>(null)
  const farRef = useRef<THREE.InstancedMesh>(null)
  const leftPineRef = useRef<THREE.Group>(null)
  const rightPineRef = useRef<THREE.Group>(null)

  useEffect(() => {
    return () => {
      detailed.trunk.dispose()
      detailed.foliage.dispose()
      detailed.snowCaps.dispose()
      lowDetail.dispose()
    }
  }, [detailed, lowDetail])

  useEffect(() => {
    const dummy = new THREE.Object3D()
    lod0Trees.forEach((tree, i) => {
      dummy.position.set(tree.x, tree.y, tree.z)
      dummy.rotation.set(0, tree.rotY, 0)
      dummy.scale.setScalar(tree.scale)
      dummy.updateMatrix()
      trunkRef.current?.setMatrixAt(i, dummy.matrix)
      foliageRef.current?.setMatrixAt(i, dummy.matrix)
      snowRef.current?.setMatrixAt(i, dummy.matrix)
    })
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true
    if (foliageRef.current) foliageRef.current.instanceMatrix.needsUpdate = true
    if (snowRef.current) snowRef.current.instanceMatrix.needsUpdate = true

    lod1Trees.forEach((tree, i) => {
      dummy.position.set(tree.x, tree.y, tree.z)
      dummy.rotation.set(0, tree.rotY, 0)
      dummy.scale.setScalar(tree.scale * 1.1)
      dummy.updateMatrix()
      farRef.current?.setMatrixAt(i, dummy.matrix)
    })
    if (farRef.current) farRef.current.instanceMatrix.needsUpdate = true
  }, [lod0Trees, lod1Trees])

  useFrame((_, delta) => {
    const spread = isWorldMode
      ? Math.min(1, Math.max(0, motionState.scrollProgress / 0.3))
      : 1
    const step = Math.min(delta, 0.05)
    if (leftPineRef.current) {
      leftPineRef.current.position.x = THREE.MathUtils.damp(
        leftPineRef.current.position.x,
        -4.2 - spread * 9.5,
        8,
        step
      )
    }
    if (rightPineRef.current) {
      rightPineRef.current.position.x = THREE.MathUtils.damp(
        rightPineRef.current.position.x,
        4.5 + spread * 9.5,
        8,
        step
      )
    }
  })

  return (
    <group>
      {lod0Trees.length > 0 && (
        <>
          <instancedMesh
            ref={trunkRef}
            args={[detailed.trunk, undefined, lod0Trees.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#3B281E" roughness={0.94} />
          </instancedMesh>
          <instancedMesh
            ref={foliageRef}
            args={[detailed.foliage, undefined, lod0Trees.length]}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#162822" roughness={0.86} />
          </instancedMesh>
          <instancedMesh
            ref={snowRef}
            args={[detailed.snowCaps, undefined, lod0Trees.length]}
            castShadow
            receiveShadow
          >
            <meshPhysicalMaterial
              color="#EAEFF7"
              roughness={0.72}
              sheen={0.48}
              sheenRoughness={0.55}
              sheenColor="#D4E3FF"
              transmission={0.08}
              thickness={0.14}
            />
          </instancedMesh>
        </>
      )}

      {lod1Trees.length > 0 && (
        <instancedMesh
          ref={farRef}
          args={[lowDetail, undefined, lod1Trees.length]}
          receiveShadow
        >
          <meshStandardMaterial color="#132122" roughness={0.9} />
        </instancedMesh>
      )}

      <group ref={leftPineRef} position={[-4.2, -0.2, 13.5]} scale={1.15}>
        <mesh geometry={detailed.trunk} castShadow>
          <meshStandardMaterial color="#332219" roughness={0.95} />
        </mesh>
        <mesh geometry={detailed.foliage} castShadow>
          <meshStandardMaterial color="#0F1F1B" roughness={0.88} />
        </mesh>
        <mesh geometry={detailed.snowCaps}>
          <meshStandardMaterial color="#DFE7F2" roughness={0.78} />
        </mesh>
      </group>

      <group ref={rightPineRef} position={[4.5, -0.2, 13.2]} scale={1.2}>
        <mesh geometry={detailed.trunk} castShadow>
          <meshStandardMaterial color="#332219" roughness={0.95} />
        </mesh>
        <mesh geometry={detailed.foliage} castShadow>
          <meshStandardMaterial color="#0F1F1B" roughness={0.88} />
        </mesh>
        <mesh geometry={detailed.snowCaps}>
          <meshStandardMaterial color="#DFE7F2" roughness={0.78} />
        </mesh>
      </group>
    </group>
  )
}
