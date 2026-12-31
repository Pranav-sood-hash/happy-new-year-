import { useMemo } from 'react'
import { MeshReflectorMaterial } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getWaterNormalTexture } from './textures'

export function LakeWater({
  quality,
  timeOfDay,
  reducedMotion,
}: {
  quality: 'high' | 'low'
  timeOfDay: number
  reducedMotion: boolean
}) {
  const waterNormal = useMemo(() => getWaterNormalTexture(), [])
  const normalScale = useMemo(() => new THREE.Vector2(0.24, 0.24), [])

  useFrame((_, delta) => {
    if (reducedMotion) return
    const step = Math.min(delta, 0.05)
    waterNormal.offset.x = (waterNormal.offset.x + step * 0.025) % 1
    waterNormal.offset.y = (waterNormal.offset.y + step * 0.018) % 1
  })

  const waterTint =
    timeOfDay < 0.5 ? '#202636' : timeOfDay < 0.85 ? '#0C162F' : '#060A18'

  return (
    <mesh position={[0, 0, -10]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[72, 64]} />
      <MeshReflectorMaterial
        blur={quality === 'high' ? [220, 60] : [120, 30]}
        resolution={quality === 'high' ? 512 : 256}
        mixBlur={0.75}
        mixStrength={1.65}
        roughness={0.28}
        depthScale={0.6}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.4}
        color={waterTint}
        metalness={0.35}
        mirror={0.72}
        normalMap={waterNormal}
        normalScale={normalScale}
      />
    </mesh>
  )
}
