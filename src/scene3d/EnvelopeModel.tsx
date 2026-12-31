import { useEffect, useMemo, useRef, type RefObject } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { APP_CONFIG } from '../config'
import { computeConversionKinematics, motionState } from '../motion/sceneClock'
import { getPBRTextures } from './textures'

let cachedAirmailTex: THREE.CanvasTexture | null = null
let cachedBottomTex: THREE.CanvasTexture | null = null
let cachedStampTex: THREE.CanvasTexture | null = null
let cachedAtlasTex: THREE.CanvasTexture | null = null
let cachedBackdropTex: THREE.CanvasTexture | null = null

const normalizeEnvelopeUVs = (
  geo: THREE.BufferGeometry,
  halfW = 1.8,
  halfH = 1.2,
  yOffset = 0
): THREE.BufferGeometry => {
  const pos = geo.attributes.position
  const uvAttr = geo.attributes.uv
  if (pos && uvAttr) {
    for (let i = 0; i < pos.count; i += 1) {
      const x = pos.getX(i)
      const y = pos.getY(i) + yOffset
      uvAttr.setXY(i, (x + halfW) / (2 * halfW), (y + halfH) / (2 * halfH))
    }
    uvAttr.needsUpdate = true
  }
  return geo
}

const drawCreamPaperBase = (ctx: CanvasRenderingContext2D, w: number, h: number) => {
  ctx.fillStyle = '#F5E9D3'
  ctx.fillRect(0, 0, w, h)

  const edgeGrad = ctx.createRadialGradient(
    w * 0.5,
    h * 0.5,
    w * 0.24,
    w * 0.5,
    h * 0.5,
    w * 0.64
  )
  edgeGrad.addColorStop(0, 'rgba(255, 250, 240, 0.36)')
  edgeGrad.addColorStop(0.7, 'rgba(235, 215, 180, 0.16)')
  edgeGrad.addColorStop(1, 'rgba(116, 78, 50, 0.32)')
  ctx.fillStyle = edgeGrad
  ctx.fillRect(0, 0, w, h)

  for (let i = 0; i < 2000; i += 1) {
    const fx = Math.random() * w
    const fy = Math.random() * h
    ctx.fillStyle =
      i % 2 === 0 ? 'rgba(107, 74, 53, 0.048)' : 'rgba(255, 252, 245, 0.085)'
    ctx.fillRect(fx, fy, 2 + Math.random() * 6, 1)
  }
}

const drawAirmailBorder = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  borderW: number
) => {
  const pitch = 40
  const drawStrip = (sx: number, sy: number, sw: number, sh: number) => {
    ctx.save()
    ctx.beginPath()
    ctx.rect(sx, sy, sw, sh)
    ctx.clip()
    for (let s = sx - h; s < sx + w + h; s += pitch) {
      ctx.fillStyle = Math.floor((s - sx) / pitch) % 2 === 0 ? '#9E3B32' : '#1B2848'
      ctx.beginPath()
      ctx.moveTo(s, sy)
      ctx.lineTo(s + 18, sy)
      ctx.lineTo(s - sh + 18, sy + sh)
      ctx.lineTo(s - sh, sy + sh)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  }
  drawStrip(x, y, w, borderW)
  drawStrip(x, y + h - borderW, w, borderW)

  const drawSideStrip = (sx: number, sy: number, sw: number, sh: number) => {
    ctx.save()
    ctx.beginPath()
    ctx.rect(sx, sy, sw, sh)
    ctx.clip()
    for (let s = sy - sw; s < sy + sh + sw; s += pitch) {
      ctx.fillStyle = Math.floor((s - sy) / pitch) % 2 === 0 ? '#9E3B32' : '#1B2848'
      ctx.beginPath()
      ctx.moveTo(sx, s)
      ctx.lineTo(sx + sw, s - sw)
      ctx.lineTo(sx + sw, s - sw + 18)
      ctx.lineTo(sx, s + 18)
      ctx.closePath()
      ctx.fill()
    }
    ctx.restore()
  }
  drawSideStrip(x, y, borderW, h)
  drawSideStrip(x + w - borderW, y, borderW, h)
}

const getEnvelopeAirmailTex = (): THREE.CanvasTexture => {
  if (cachedAirmailTex) return cachedAirmailTex
  const w = 1024
  const h = 682
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (ctx) {
    drawCreamPaperBase(ctx, w, h)
    drawAirmailBorder(ctx, 0, 0, w, h, 20)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.needsUpdate = true
  cachedAirmailTex = tex
  return tex
}

const getEnvelopeBottomTex = (recipientName: string): THREE.CanvasTexture => {
  if (cachedBottomTex) return cachedBottomTex
  const w = 1024
  const h = 682
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (ctx) {
    drawCreamPaperBase(ctx, w, h)
    drawAirmailBorder(ctx, 0, 0, w, h, 20)
    ctx.fillStyle = '#3B2418'
    ctx.font = '600 50px "Caveat", cursive'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(`To: ${recipientName}`, w * 0.5, h * 0.77)

    ctx.strokeStyle = 'rgba(107, 74, 53, 0.34)'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(w * 0.31, h * 0.83)
    ctx.lineTo(w * 0.69, h * 0.83)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.needsUpdate = true
  cachedBottomTex = tex
  return tex
}

const getEnvelopeStampTex = (): THREE.CanvasTexture => {
  if (cachedStampTex) return cachedStampTex
  const w = 256
  const h = 300
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.fillStyle = '#FAF2E1'
    ctx.fillRect(0, 0, w, h)
    ctx.strokeStyle = 'rgba(107, 74, 53, 0.48)'
    ctx.lineWidth = 4
    ctx.strokeRect(10, 10, w - 20, h - 20)
    ctx.fillStyle = '#1B2848'
    ctx.fillRect(22, 22, w - 44, h - 44)
    ctx.fillStyle = '#E8C98A'
    ctx.beginPath()
    ctx.arc(w * 0.5, h * 0.42, 34, 0, Math.PI * 2)
    ctx.fill()
    ctx.font = '600 38px "Cormorant Garamond", Georgia, serif'
    ctx.textAlign = 'center'
    ctx.fillText('2027', w * 0.5, h - 48)
    ctx.strokeStyle = 'rgba(245, 233, 211, 0.42)'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(14, h * 0.55, 58, -0.7, 0.7)
    ctx.stroke()
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  cachedStampTex = tex
  return tex
}

const getLanternAtlasTex = (recipientName: string): THREE.CanvasTexture => {
  if (cachedAtlasTex) return cachedAtlasTex
  const w = 2048
  const h = 682
  const pw = w / 4
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (ctx) {
    for (let p = 0; p < 4; p += 1) {
      const px = p * pw
      ctx.save()
      ctx.translate(px, 0)
      drawCreamPaperBase(ctx, pw, h)
      drawAirmailBorder(ctx, 0, 0, pw, h, 14)

      if (p === 0) {
        ctx.fillStyle = 'rgba(225, 206, 174, 0.45)'
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(pw * 0.5, h * 0.5)
        ctx.lineTo(0, h)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = 'rgba(218, 196, 160, 0.45)'
        ctx.beginPath()
        ctx.moveTo(pw, 0)
        ctx.lineTo(pw * 0.5, h * 0.5)
        ctx.lineTo(pw, h)
        ctx.closePath()
        ctx.fill()

        ctx.fillStyle = 'rgba(252, 244, 228, 0.65)'
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(pw, 0)
        ctx.lineTo(pw * 0.5, h * 0.54)
        ctx.closePath()
        ctx.fill()

        ctx.strokeStyle = 'rgba(72, 48, 34, 0.28)'
        ctx.lineWidth = 3
        ctx.beginPath()
        ctx.moveTo(0, 0)
        ctx.lineTo(pw * 0.5, h * 0.54)
        ctx.lineTo(pw, 0)
        ctx.moveTo(0, h)
        ctx.lineTo(pw * 0.42, h * 0.45)
        ctx.moveTo(pw, h)
        ctx.lineTo(pw * 0.58, h * 0.45)
        ctx.stroke()

        const sx = pw - 102
        const sy = 26
        ctx.fillStyle = '#FAF2E1'
        ctx.fillRect(sx, sy, 68, 80)
        ctx.fillStyle = '#1B2848'
        ctx.fillRect(sx + 6, sy + 6, 56, 68)
        ctx.fillStyle = '#E8C98A'
        ctx.beginPath()
        ctx.arc(sx + 34, sy + 30, 12, 0, Math.PI * 2)
        ctx.fill()
        ctx.font = '600 13px "Cormorant Garamond", Georgia, serif'
        ctx.textAlign = 'center'
        ctx.fillText('2027', sx + 34, sy + 64)

        ctx.fillStyle = '#3B2418'
        ctx.font = '600 32px "Caveat", cursive'
        ctx.textAlign = 'center'
        ctx.fillText(`To: ${recipientName}`, pw * 0.5, h * 0.8)
      }
      ctx.restore()
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 8
  tex.needsUpdate = true
  cachedAtlasTex = tex
  return tex
}

const getBackdropVignetteTex = (): THREE.CanvasTexture => {
  if (cachedBackdropTex) return cachedBackdropTex
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 512
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 256, 40, 256, 256, 256)
    grad.addColorStop(0, 'rgba(6, 8, 16, 0.35)')
    grad.addColorStop(0.55, 'rgba(5, 6, 12, 0.72)')
    grad.addColorStop(1, 'rgba(5, 6, 10, 0.92)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, 512, 512)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  cachedBackdropTex = tex
  return tex
}

function EmbossedWaxSeal({
  sealRef,
  crestRef,
  leftRef,
  rightRef,
}: {
  sealRef?: React.RefObject<THREE.Group | null>
  crestRef?: React.RefObject<THREE.Group | null>
  leftRef?: React.RefObject<THREE.Mesh | null>
  rightRef?: React.RefObject<THREE.Mesh | null>
}) {
  return (
    <group ref={sealRef}>
      <mesh ref={leftRef} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.29, 0.33, 0.058, 24, 1, false, 0, Math.PI]} />
        <meshPhysicalMaterial
          color="#9E3B32"
          roughness={0.16}
          clearcoat={1}
          clearcoatRoughness={0.08}
          transmission={0.18}
          thickness={0.18}
          attenuationColor="#E04B35"
          attenuationDistance={0.24}
          ior={1.52}
        />
      </mesh>
      <mesh ref={rightRef} rotation={[Math.PI / 2, 0, Math.PI]} castShadow>
        <cylinderGeometry args={[0.29, 0.33, 0.058, 24, 1, false, 0, Math.PI]} />
        <meshPhysicalMaterial
          color="#8F322A"
          roughness={0.16}
          clearcoat={1}
          clearcoatRoughness={0.08}
          transmission={0.18}
          thickness={0.18}
          attenuationColor="#E04B35"
          attenuationDistance={0.24}
          ior={1.52}
        />
      </mesh>
      <group ref={crestRef}>
        <mesh position={[0, 0, 0.028]}>
          <torusGeometry args={[0.205, 0.022, 10, 28]} />
          <meshPhysicalMaterial
            color="#73231D"
            roughness={0.18}
            clearcoat={1}
            clearcoatRoughness={0.1}
          />
        </mesh>
        <mesh position={[0, 0, 0.035]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[0.135, 0.135, 0.02]} />
          <meshStandardMaterial color="#E2BA74" metalness={0.68} roughness={0.3} />
        </mesh>
      </group>
    </group>
  )
}

export function Envelope3DModel({
  reducedMotion,
  photoUrls,
}: {
  reducedMotion: boolean
  photoUrls: string[]
}) {
  const { size, camera } = useThree()
  const rootRef = useRef<THREE.Group>(null)
  const flapRef = useRef<THREE.Group>(null)
  const flapShadowRef = useRef<THREE.Mesh>(null)
  const sealGroupRef = useRef<THREE.Group>(null)
  const crestRef = useRef<THREE.Group>(null)
  const leftSealRef = useRef<THREE.Mesh>(null)
  const rightSealRef = useRef<THREE.Mesh>(null)
  const cardRef = useRef<THREE.Mesh>(null)
  const trailRef = useRef<THREE.Mesh>(null)

  const paper = useMemo(() => getPBRTextures('paper', 2, 4), [])
  const wood = useMemo(() => getPBRTextures('wood', 1, 2), [])
  const airmailTex = useMemo(() => getEnvelopeAirmailTex(), [])
  const bottomTex = useMemo(() => getEnvelopeBottomTex(APP_CONFIG.recipientName), [])
  const stampTex = useMemo(() => getEnvelopeStampTex(), [])
  const backdropTex = useMemo(() => getBackdropVignetteTex(), [])

  const leftFoldGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-1.8, -1.2)
    s.lineTo(-1.8, 1.2)
    s.lineTo(0.06, 0.02)
    s.closePath()
    return normalizeEnvelopeUVs(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.014,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.006,
        bevelSegments: 1,
      })
    )
  }, [])

  const rightFoldGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(1.8, -1.2)
    s.lineTo(1.8, 1.2)
    s.lineTo(-0.06, 0.02)
    s.closePath()
    return normalizeEnvelopeUVs(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.014,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.006,
        bevelSegments: 1,
      })
    )
  }, [])

  const bottomFoldGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-1.8, -1.2)
    s.lineTo(1.8, -1.2)
    s.lineTo(0.32, 0.14)
    s.lineTo(-0.32, 0.14)
    s.closePath()
    return normalizeEnvelopeUVs(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.016,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.006,
        bevelSegments: 1,
      })
    )
  }, [])

  const bottomShadowGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-1.78, -1.2)
    s.lineTo(1.78, -1.2)
    s.lineTo(0.35, 0.19)
    s.lineTo(-0.35, 0.19)
    s.closePath()
    return new THREE.ShapeGeometry(s)
  }, [])

  const topFlapGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-1.8, 0)
    s.lineTo(1.8, 0)
    s.lineTo(0, -1.32)
    s.closePath()
    return normalizeEnvelopeUVs(
      new THREE.ExtrudeGeometry(s, {
        depth: 0.016,
        bevelEnabled: true,
        bevelSize: 0.008,
        bevelThickness: 0.006,
        bevelSegments: 1,
      }),
      1.8,
      1.2,
      1.2
    )
  }, [])

  const topFlapShadowGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-1.76, -0.02)
    s.lineTo(1.76, -0.02)
    s.lineTo(0, -1.39)
    s.closePath()
    return new THREE.ShapeGeometry(s)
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
      leftFoldGeo.dispose()
      rightFoldGeo.dispose()
      bottomFoldGeo.dispose()
      bottomShadowGeo.dispose()
      topFlapGeo.dispose()
      topFlapShadowGeo.dispose()
      polaroidTextures.forEach((t) => t.dispose())
    }
  }, [
    bottomFoldGeo,
    bottomShadowGeo,
    leftFoldGeo,
    polaroidTextures,
    rightFoldGeo,
    topFlapGeo,
    topFlapShadowGeo,
  ])

  const aspect = size.width / Math.max(1, size.height)
  const isPhone = size.width < 768
  const fovRad = ((camera as THREE.PerspectiveCamera).fov || 46) * (Math.PI / 180)
  const visW = 2 * 4.4 * Math.tan(fovRad / 2) * aspect
  const targetRatio = isPhone ? 0.85 : 0.5
  const responsiveScale = THREE.MathUtils.clamp((visW * targetRatio) / 3.6, 0.36, 1.05)

  useFrame((state, delta) => {
    const step = Math.min(delta, 0.05)
    const t = state.clock.elapsedTime
    const openingStep = motionState.envelopeOpeningStep
    const maxTiltRad = THREE.MathUtils.degToRad(10)
    const tiltX = THREE.MathUtils.clamp(motionState.envelopeTiltX * 0.34, -maxTiltRad, maxTiltRad)
    const tiltY = THREE.MathUtils.clamp(motionState.envelopeTiltY * 0.34, -maxTiltRad, maxTiltRad)

    if (rootRef.current) {
      const bob = reducedMotion || openingStep > 0 ? 0 : Math.sin(t * 1.45) * 0.07
      rootRef.current.position.y = THREE.MathUtils.damp(
        rootRef.current.position.y,
        0.04 + bob,
        6,
        step
      )
      rootRef.current.rotation.x = THREE.MathUtils.damp(
        rootRef.current.rotation.x,
        openingStep > 0 ? -0.09 : tiltX,
        7,
        step
      )
      rootRef.current.rotation.y = THREE.MathUtils.damp(
        rootRef.current.rotation.y,
        openingStep > 0 ? 0 : tiltY,
        7,
        step
      )
      const targetScale = openingStep === 3 ? responsiveScale * 1.24 : responsiveScale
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

    if (flapShadowRef.current) {
      flapShadowRef.current.visible = openingStep === 0
    }

    if (sealGroupRef.current) {
      sealGroupRef.current.visible = openingStep < 2
    }

    if (crestRef.current) {
      crestRef.current.visible = openingStep === 0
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
      const targetCardZ = openingStep >= 2 ? 0.12 : -0.006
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
        trailRef.current.position.x = Math.cos(t * 1.1) * 2.08 * responsiveScale
        trailRef.current.position.y = Math.sin(t * 1.1) * 1.26 * responsiveScale + 0.04
      }
    }
  })

  return (
    <group position={[0, 1.48, 5.2]}>
      <mesh position={[0, 0, -2.6]}>
        <planeGeometry args={[20, 14]} />
        <meshBasicMaterial map={backdropTex} transparent depthWrite={false} />
      </mesh>

      <pointLight position={[0, 0.2, 2.4]} color="#FFEBD2" intensity={1.75} distance={7.5} />
      <directionalLight position={[3.2, 2.2, -1.5]} color="#FFB870" intensity={2.2} />
      <directionalLight position={[-3.1, -1.4, -1.3]} color="#94B0EE" intensity={0.85} />

      <group ref={rootRef} scale={responsiveScale}>
        <mesh position={[0, 0, -0.026]} castShadow receiveShadow>
          <boxGeometry args={[3.62, 2.42, 0.022]} />
          <meshPhysicalMaterial
            map={airmailTex}
            normalMap={paper.normalMap}
            roughnessMap={paper.roughnessMap}
            color="#DCC8A6"
            roughness={0.88}
            sheen={0.4}
            sheenColor="#FFE9C2"
          />
        </mesh>

        <mesh ref={cardRef} position={[0, 0, -0.006]} castShadow>
          <boxGeometry args={[3.34, 2.08, 0.02]} />
          <meshPhysicalMaterial
            map={paper.map}
            normalMap={paper.normalMap}
            color="#FAF2E1"
            roughness={0.82}
            transmission={0.14}
            thickness={0.06}
            attenuationColor="#F2C88C"
            attenuationDistance={0.36}
            sheen={0.45}
            sheenColor="#FFF4DC"
          />
        </mesh>

        <mesh geometry={leftFoldGeo} position={[0, 0, 0.004]} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={airmailTex}
            normalMap={paper.normalMap}
            roughnessMap={paper.roughnessMap}
            color="#EBD9BC"
            roughness={0.88}
            sheen={0.45}
            sheenColor="#FFF0CE"
          />
        </mesh>

        <mesh geometry={rightFoldGeo} position={[0, 0, 0.012]} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={airmailTex}
            normalMap={paper.normalMap}
            roughnessMap={paper.roughnessMap}
            color="#DFCBAA"
            roughness={0.88}
            sheen={0.4}
            sheenColor="#FFE8BE"
          />
        </mesh>

        <mesh geometry={bottomShadowGeo} position={[0, 0, 0.018]}>
          <meshBasicMaterial color="#2D1B12" transparent opacity={0.17} depthWrite={false} />
        </mesh>

        <mesh geometry={bottomFoldGeo} position={[0, 0, 0.022]} castShadow receiveShadow>
          <meshPhysicalMaterial
            map={bottomTex}
            normalMap={paper.normalMap}
            roughnessMap={paper.roughnessMap}
            color="#FAF0DC"
            roughness={0.84}
            transmission={0.12}
            thickness={0.07}
            attenuationColor="#F2BA78"
            attenuationDistance={0.32}
            sheen={0.55}
            sheenColor="#FFF2D6"
          />
        </mesh>

        <group ref={flapRef} position={[0, 1.2, 0.044]}>
          <mesh ref={flapShadowRef} geometry={topFlapShadowGeo} position={[0, 0, -0.007]}>
            <meshBasicMaterial color="#2A1810" transparent opacity={0.18} depthWrite={false} />
          </mesh>
          <mesh geometry={topFlapGeo} castShadow receiveShadow>
            <meshPhysicalMaterial
              map={airmailTex}
              normalMap={paper.normalMap}
              roughnessMap={paper.roughnessMap}
              color="#FFF6E6"
              roughness={0.82}
              transmission={0.14}
              thickness={0.07}
              attenuationColor="#F2BA78"
              attenuationDistance={0.32}
              sheen={0.62}
              sheenColor="#FFF8EA"
            />
          </mesh>
          <mesh position={[1.18, -0.32, 0.025]} rotation={[0, 0, -0.04]}>
            <planeGeometry args={[0.34, 0.4]} />
            <meshStandardMaterial map={stampTex} roughness={0.65} />
          </mesh>
        </group>

        <group ref={sealGroupRef} position={[0, -0.06, 0.072]}>
          <EmbossedWaxSeal
            crestRef={crestRef}
            leftRef={leftSealRef}
            rightRef={rightSealRef}
          />
        </group>

        <group position={[-1.38, -0.82, 0.065]}>
          {[0, 1, 2, 3, 4].map((p) => {
            const ang = (p / 5) * Math.PI * 2
            return (
              <mesh key={p} position={[Math.cos(ang) * 0.1, Math.sin(ang) * 0.1, 0]}>
                <sphereGeometry args={[0.07, 10, 10]} />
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
          <mesh position={[0, 0, 0.036]}>
            <sphereGeometry args={[0.046, 10, 10]} />
            <meshStandardMaterial color="#E8C98A" roughness={0.45} />
          </mesh>
        </group>
      </group>

      <mesh ref={trailRef} position={[1.9, 0.08, 0.1]}>
        <sphereGeometry args={[0.045, 10, 10]} />
        <meshBasicMaterial color={[1.45, 1.18, 0.72]} toneMapped={false} />
      </mesh>

      {polaroidTextures.map((tex, idx) => {
        const ang = (idx / Math.max(1, polaroidTextures.length)) * Math.PI * 2 - 0.5
        const px = Math.cos(ang) * 2.95 * responsiveScale
        const py = Math.sin(ang) * 1.65 * responsiveScale + 0.06
        return (
          <group
            key={idx}
            position={[px, py, -0.45]}
            rotation={[0, -px * 0.08, idx % 2 === 0 ? -0.14 : 0.14]}
            scale={responsiveScale}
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

const buildContinuousMorphGeometry = (): {
  geometry: THREE.BufferGeometry
  basePos: Float32Array
  unfoldPos: Float32Array
  inflatePos: Float32Array
} => {
  const segX = 10
  const segY = 14
  const panels = 4
  const vertsPerPanel = (segX + 1) * (segY + 1)
  const totalVerts = panels * vertsPerPanel

  const basePos = new Float32Array(totalVerts * 3)
  const unfoldPos = new Float32Array(totalVerts * 3)
  const inflatePos = new Float32Array(totalVerts * 3)
  const uvs = new Float32Array(totalVerts * 2)
  const indices: number[] = []

  const envHalfW = 1.65
  const envHalfH = 1.1
  const prismHalf = 0.62
  const prismHalfH = 0.9

  for (let p = 0; p < panels; p += 1) {
    const baseVertex = p * vertsPerPanel
    for (let iy = 0; iy <= segY; iy += 1) {
      const v = iy / segY
      for (let ix = 0; ix <= segX; ix += 1) {
        const u = ix / segX
        const idx = baseVertex + iy * (segX + 1) + ix
        const i3 = idx * 3
        const i2 = idx * 2

        uvs[i2] = u * 0.25 + p * 0.25
        uvs[i2 + 1] = v

        const eu = (u - 0.5) * 2
        const ev = (v - 0.5) * 2
        if (p === 0) {
          basePos[i3] = eu * envHalfW
          basePos[i3 + 1] = ev * envHalfH
          basePos[i3 + 2] = 0.022
        } else if (p === 1) {
          basePos[i3] = (1 - u) * envHalfW
          basePos[i3 + 1] = ev * envHalfH
          basePos[i3 + 2] = -0.004
        } else if (p === 2) {
          basePos[i3] = -eu * envHalfW
          basePos[i3 + 1] = ev * envHalfH
          basePos[i3 + 2] = -0.024
        } else {
          basePos[i3] = (u - 1) * envHalfW
          basePos[i3 + 1] = ev * envHalfH
          basePos[i3 + 2] = -0.009
        }

        const uy = ev * prismHalfH
        let ux = 0
        let uz = 0
        if (p === 0) {
          ux = eu * prismHalf
          uz = prismHalf
        } else if (p === 1) {
          ux = prismHalf
          uz = -eu * prismHalf
        } else if (p === 2) {
          ux = -eu * prismHalf
          uz = -prismHalf
        } else {
          ux = -prismHalf
          uz = eu * prismHalf
        }
        unfoldPos[i3] = ux
        unfoldPos[i3 + 1] = uy
        unfoldPos[i3 + 2] = uz

        const ang = Math.atan2(ux, uz)
        const crownTaper = 1 - 0.44 * Math.pow(Math.max(0, v - 0.72) / 0.28, 1.45)
        const baseRadius =
          THREE.MathUtils.lerp(0.46, 0.86, THREE.MathUtils.smoothstep(v, 0, 0.7)) * crownTaper +
          0.16 * Math.sin(Math.PI * v)
        const roundX = Math.sin(ang) * baseRadius
        const roundZ = Math.cos(ang) * baseRadius
        const curveBlend = 0.76 + 0.18 * Math.sin(Math.PI * v)

        inflatePos[i3] = THREE.MathUtils.lerp(ux, roundX, curveBlend)
        inflatePos[i3 + 1] = uy + 0.05 * Math.sin(Math.PI * v)
        inflatePos[i3 + 2] = THREE.MathUtils.lerp(uz, roundZ, curveBlend)
      }
    }

    for (let iy = 0; iy < segY; iy += 1) {
      for (let ix = 0; ix < segX; ix += 1) {
        const a = baseVertex + iy * (segX + 1) + ix
        const b = a + 1
        const c = a + (segX + 1)
        const d = c + 1
        indices.push(a, b, d, a, d, c)
      }
    }
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(basePos.slice(), 3))
  geometry.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  geometry.computeVertexNormals()

  return { geometry, basePos, unfoldPos, inflatePos }
}

export function HeroSkyLantern3D({
  reducedMotion,
  groupRef,
}: {
  reducedMotion: boolean
  groupRef?: RefObject<THREE.Group | null>
}) {
  const { size, camera } = useThree()
  const paper = useMemo(() => getPBRTextures('paper', 1, 4), [])
  const atlasTex = useMemo(() => getLanternAtlasTex(APP_CONFIG.recipientName), [])
  const scrimTex = useMemo(() => getBackdropVignetteTex(), [])
  const timeUniform = useRef({ value: 0 })
  const opacityUniform = useRef({ value: 1 })
  const flameUniform = useRef({ value: 0 })

  const heroGroupRef = useRef<THREE.Group>(null)
  const scrimMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const scrimMeshRef = useRef<THREE.Mesh>(null)
  const cardRef = useRef<THREE.Mesh>(null)
  const flapRef = useRef<THREE.Group>(null)
  const sealGroupRef = useRef<THREE.Group>(null)
  const ringRef = useRef<THREE.Mesh>(null)
  const flameMeshRef = useRef<THREE.Mesh>(null)
  const lightRef = useRef<THREE.PointLight>(null)
  const morphMeshRef = useRef<THREE.Mesh>(null)

  const setGroupRef = (el: THREE.Group | null) => {
    heroGroupRef.current = el
    if (groupRef) {
      groupRef.current = el
    }
  }

  const { geometry: morphGeo, basePos, unfoldPos, inflatePos } = useMemo(
    () => buildContinuousMorphGeometry(),
    []
  )

  const topFlapGeo = useMemo(() => {
    const s = new THREE.Shape()
    s.moveTo(-1.65, 0)
    s.lineTo(1.65, 0)
    s.lineTo(0, -1.2)
    s.closePath()
    return normalizeEnvelopeUVs(
      new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false }),
      1.65,
      1.1,
      1.1
    )
  }, [])

  const lanternMaterial = useMemo(() => {
    const mat = new THREE.MeshPhysicalMaterial({
      map: atlasTex,
      normalMap: paper.normalMap,
      roughnessMap: paper.roughnessMap,
      color: '#F5E9D3',
      roughness: 0.8,
      transmission: 0.24,
      thickness: 0.14,
      attenuationColor: '#F29A49',
      attenuationDistance: 0.25,
      transparent: true,
      side: THREE.DoubleSide,
    })

    const uTime = timeUniform.current
    const uOpacity = opacityUniform.current
    const uFlame = flameUniform.current

    mat.customProgramCacheKey = () => 'morph-lantern-sss-v3'
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uLanternTime = uTime
      shader.uniforms.uLanternOpacity = uOpacity
      shader.uniforms.uFlameStrength = uFlame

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
uniform float uFlameStrength;
varying vec3 vLanternLocalPos;`
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>
float flameDist = length(vLanternLocalPos - vec3(0.0, -0.52, 0.0));
float flicker = 0.9 + 0.1 * sin(uLanternTime * 6.5 + vLanternLocalPos.x * 3.2);
float fiberThickness = clamp(diffuseColor.r * 0.72 + 0.28, 0.3, 1.0);
float ribShadow = smoothstep(0.02, 0.18, abs(sin(atan(vLanternLocalPos.z, vLanternLocalPos.x) * 4.0)));
float sssCore = exp(-flameDist * 2.05) * flicker * (1.25 - fiberThickness * 0.36) * mix(0.64, 1.0, ribShadow);
vec3 sssGlow = mix(vec3(1.15, 0.44, 0.12), vec3(2.5, 1.85, 0.95), clamp(sssCore, 0.0, 1.0));
totalEmissiveRadiance += sssGlow * sssCore * 1.65 * uFlameStrength * uLanternOpacity;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.96, 0.7, 0.42), uFlameStrength * 0.38);
diffuseColor.a = uLanternOpacity;`
        )
    }

    return mat
  }, [atlasTex, paper])

  useEffect(() => {
    return () => {
      morphGeo.dispose()
      topFlapGeo.dispose()
      lanternMaterial.dispose()
    }
  }, [lanternMaterial, morphGeo, topFlapGeo])

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.05)
    if (!reducedMotion) {
      timeUniform.current.value += step
    }

    const aspect = size.width / Math.max(1, size.height)
    const fovDeg = (camera as THREE.PerspectiveCamera).fov || 46
    const k = computeConversionKinematics(aspect, fovDeg, reducedMotion)

    const cardClose = k.cardClose
    const morph = k.morph
    const flame = k.flame
    const lift = k.lift
    const midnight = k.midnight

    const opacity = Math.max(0, 1 - Math.max(0, (midnight - 0.72) / 0.28))
    opacityUniform.current.value = opacity
    flameUniform.current.value = flame

    const posAttr = morphGeo.attributes.position as THREE.BufferAttribute
    const arr = posAttr.array as Float32Array

    if (reducedMotion) {
      const m = THREE.MathUtils.smoothstep(morph, 0, 1)
      for (let i = 0; i < arr.length; i += 1) {
        arr[i] = THREE.MathUtils.lerp(basePos[i], inflatePos[i], m)
      }
    } else if (morph <= 0.45) {
      const u = THREE.MathUtils.smoothstep(morph / 0.45, 0, 1)
      for (let i = 0; i < arr.length; i += 1) {
        arr[i] = THREE.MathUtils.lerp(basePos[i], unfoldPos[i], u)
      }
    } else {
      const v = THREE.MathUtils.smoothstep((morph - 0.45) / 0.55, 0, 1)
      for (let i = 0; i < arr.length; i += 1) {
        arr[i] = THREE.MathUtils.lerp(unfoldPos[i], inflatePos[i], v)
      }
    }
    posAttr.needsUpdate = true
    morphGeo.computeVertexNormals()

    if (heroGroupRef.current) {
      heroGroupRef.current.position.set(0, k.objY, k.objZ)
      heroGroupRef.current.rotation.set(0, k.heroRotY, 0)
      heroGroupRef.current.scale.setScalar(Math.max(0.14, 1 - midnight * 0.85))
    }

    if (scrimMeshRef.current && scrimMatRef.current) {
      scrimMeshRef.current.position.set(0, k.lookY, k.objZ - 3.2)
      scrimMeshRef.current.rotation.set(0, k.orbitAngle * 0.6, 0)
      scrimMatRef.current.opacity = THREE.MathUtils.lerp(0.86, 0.28, lift) * opacity
    }

    if (cardRef.current) {
      cardRef.current.visible = cardClose < 0.96
      cardRef.current.position.y = THREE.MathUtils.lerp(1.22, 0, Math.min(1, cardClose * 1.45))
      cardRef.current.position.z = THREE.MathUtils.lerp(0.012, 0.005, cardClose)
    }

    if (flapRef.current) {
      flapRef.current.visible = morph < 0.14
      const flapT = THREE.MathUtils.clamp((cardClose - 0.2) / 0.58, 0, 1)
      flapRef.current.rotation.x = THREE.MathUtils.lerp(-Math.PI * 0.68, 0.01, flapT)
      flapRef.current.position.z = THREE.MathUtils.lerp(
        0.036,
        0.004,
        THREE.MathUtils.smoothstep(morph, 0, 0.12)
      )
    }

    if (sealGroupRef.current) {
      const sealReady = THREE.MathUtils.clamp((cardClose - 0.65) / 0.35, 0, 1)
      const sealZ =
        morph <= 0.45
          ? THREE.MathUtils.lerp(0.058, 0.65, THREE.MathUtils.smoothstep(morph / 0.45, 0, 1))
          : THREE.MathUtils.lerp(0.65, 0.9, THREE.MathUtils.smoothstep((morph - 0.45) / 0.55, 0, 1))
      const stampOffset = (1 - sealReady) * 0.36
      sealGroupRef.current.position.set(0, -0.04, sealZ + stampOffset)
      sealGroupRef.current.scale.setScalar(
        THREE.MathUtils.lerp(1.22, 1.0, sealReady) * Math.max(0.55, 1 - morph * 0.32)
      )
      sealGroupRef.current.visible = opacity > 0.02
    }

    if (ringRef.current) {
      ringRef.current.visible = morph > 0.55 && opacity > 0.02
      ringRef.current.scale.setScalar(THREE.MathUtils.smoothstep(morph, 0.55, 1))
    }

    if (flameMeshRef.current) {
      flameMeshRef.current.visible = flame > 0.04 && opacity > 0.02
      const flk = 0.92 + 0.1 * Math.sin(timeUniform.current.value * 7.2)
      flameMeshRef.current.scale.setScalar(flame * flk)
    }

    if (lightRef.current) {
      lightRef.current.intensity = 4.6 * flame * opacity
    }
  })

  return (
    <group>
      <mesh ref={scrimMeshRef} name="morph-bg-scrim" position={[0, 6.2, 1.4]} renderOrder={-1}>
        <planeGeometry args={[28, 20]} />
        <meshBasicMaterial
          ref={scrimMatRef}
          map={scrimTex}
          transparent
          opacity={0.86}
          depthWrite={false}
        />
      </mesh>

      <group ref={setGroupRef} position={[0, 5.4, 4.6]}>
        <pointLight position={[0.3, 0.4, 4.2]} color="#FFEBD0" intensity={2.2} distance={14} />
        <pointLight position={[3.4, 2.0, -2.4]} color="#FFC078" intensity={3.2} distance={12} />
        <pointLight position={[-3.2, 1.6, -2.2]} color="#9CB9F4" intensity={1.7} distance={12} />

        <mesh ref={morphMeshRef} geometry={morphGeo} material={lanternMaterial} castShadow />

        <mesh ref={cardRef} position={[0, 1.22, 0.012]} castShadow>
          <boxGeometry args={[2.98, 1.85, 0.014]} />
          <meshPhysicalMaterial
            map={paper.map}
            normalMap={paper.normalMap}
            color="#FAF2E1"
            roughness={0.82}
            transmission={0.14}
            thickness={0.06}
          />
        </mesh>

        <group ref={flapRef} position={[0, 1.1, 0.036]} rotation={[-Math.PI * 0.68, 0, 0]}>
          <mesh geometry={topFlapGeo} castShadow>
            <meshPhysicalMaterial
              map={paper.map}
              normalMap={paper.normalMap}
              roughnessMap={paper.roughnessMap}
              color="#FFF5E2"
              roughness={0.82}
            />
          </mesh>
        </group>

        <group ref={sealGroupRef} position={[0, -0.04, 0.45]}>
          <EmbossedWaxSeal />
        </group>

        <mesh ref={ringRef} position={[0, -0.9, 0]} rotation={[Math.PI / 2, 0, 0]} visible={false}>
          <torusGeometry args={[0.45, 0.024, 8, 24]} />
          <meshStandardMaterial color="#3A261A" roughness={0.6} />
        </mesh>

        <mesh ref={flameMeshRef} position={[0, -0.68, 0]} visible={false}>
          <sphereGeometry args={[0.16, 12, 12]} />
          <meshBasicMaterial color={[2.8, 2.2, 1.35]} toneMapped={false} />
        </mesh>

        <pointLight
          ref={lightRef}
          position={[0, -0.55, 0]}
          color="#F2A65A"
          intensity={0}
          distance={18}
          decay={2}
        />
      </group>
    </group>
  )
}
