import { useMemo, useRef, type MutableRefObject } from 'react'
import { Environment, useEnvironment } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface AtmosphereRigProps {
  timeOfDayRef: MutableRefObject<number>
  quality: 'high' | 'low'
  reducedMotion: boolean
}

const GOLDEN_SUN = new THREE.Color('#FFB26B')
const BLUE_SUN = new THREE.Color('#6F8FD6')
const MOON_SUN = new THREE.Color('#9BB5E8')
const GOLDEN_FOG = new THREE.Color('#A86F6A')
const BLUE_FOG = new THREE.Color('#18254A')
const NIGHT_FOG = new THREE.Color('#060812')
const GOLDEN_HEMI = new THREE.Color('#F6B88F')
const NIGHT_HEMI = new THREE.Color('#4E67A3')

export function AtmosphereRig({
  timeOfDayRef,
  quality,
  reducedMotion,
}: AtmosphereRigProps) {
  const skyUniforms = useMemo(
    () => ({
      uTimeOfDay: { value: timeOfDayRef.current },
      uGoldenZenith: { value: new THREE.Color('#273256') },
      uGoldenHorizon: { value: new THREE.Color('#F29A63') },
      uGoldenGlow: { value: new THREE.Color('#FFE0A3') },
      uBlueZenith: { value: new THREE.Color('#0E1A3D') },
      uBlueHorizon: { value: new THREE.Color('#344A7E') },
      uNightZenith: { value: new THREE.Color('#04050A') },
      uNightHorizon: { value: new THREE.Color('#0B1026') },
    }),
    []
  )

  const goldenEnv = useEnvironment({ files: '/assets/hdr/golden_hour.hdr' })
  const nightEnv = useEnvironment({ files: '/assets/hdr/night_sky.hdr' })

  const sunLightRef = useRef<THREE.DirectionalLight>(null)
  const hemiLightRef = useRef<THREE.HemisphereLight>(null)
  const fogRef = useRef<THREE.FogExp2>(null)
  const hazeMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const isNightEnv = timeOfDayRef.current >= 0.62

  useFrame(() => {
    const t = timeOfDayRef.current
    skyUniforms.uTimeOfDay.value = t

    const goldenWeight = Math.max(0, 1 - t * 1.6)
    const blueWeight = t <= 0.55 ? t / 0.55 : Math.max(0, 1 - (t - 0.55) / 0.45)

    if (fogRef.current) {
      if (t < 0.55) {
        fogRef.current.color.copy(GOLDEN_FOG).lerp(BLUE_FOG, t / 0.55)
      } else {
        fogRef.current.color.copy(BLUE_FOG).lerp(NIGHT_FOG, (t - 0.55) / 0.45)
      }
      fogRef.current.density = 0.014 + goldenWeight * 0.008
    }

    if (sunLightRef.current) {
      const elevation = Math.max(3.5, 13 - t * 9)
      const azimuth = -24 + t * 16
      sunLightRef.current.position.set(azimuth, elevation, -42)
      if (t < 0.55) {
        sunLightRef.current.color.copy(GOLDEN_SUN).lerp(BLUE_SUN, t / 0.55)
      } else {
        sunLightRef.current.color.copy(BLUE_SUN).lerp(MOON_SUN, (t - 0.55) / 0.45)
      }
      sunLightRef.current.intensity = 0.45 + goldenWeight * 2.25 + blueWeight * 0.45
    }

    if (hemiLightRef.current) {
      hemiLightRef.current.color.copy(GOLDEN_HEMI).lerp(NIGHT_HEMI, Math.min(1, t * 1.4))
      hemiLightRef.current.intensity = 0.32 + goldenWeight * 0.35 + blueWeight * 0.25
    }

    if (hazeMatRef.current) {
      hazeMatRef.current.opacity = 0.06 * goldenWeight
    }
  })

  const skyVertex = `
    varying vec3 vWorldPos;
    void main() {
      vec4 wp = modelMatrix * vec4(position, 1.0);
      vWorldPos = wp.xyz;
      gl_Position = projectionMatrix * viewMatrix * wp;
    }
  `

  const skyFragment = `
    uniform float uTimeOfDay;
    uniform vec3 uGoldenZenith;
    uniform vec3 uGoldenHorizon;
    uniform vec3 uGoldenGlow;
    uniform vec3 uBlueZenith;
    uniform vec3 uBlueHorizon;
    uniform vec3 uNightZenith;
    uniform vec3 uNightHorizon;
    varying vec3 vWorldPos;

    void main() {
      vec3 dir = normalize(vWorldPos);
      float h = clamp(dir.y * 1.4, 0.0, 1.0);

      vec3 golden = mix(uGoldenHorizon, uGoldenZenith, pow(h, 0.58));
      vec3 sunDir = normalize(vec3(-0.36, 0.14 - uTimeOfDay * 0.18, -0.9));
      float sunSpot = pow(max(0.0, dot(dir, sunDir)), 14.0);
      golden = mix(golden, uGoldenGlow, sunSpot * 0.72);

      vec3 blue = mix(uBlueHorizon, uBlueZenith, pow(h, 0.65));
      vec3 night = mix(uNightHorizon, uNightZenith, pow(h, 0.7));

      vec3 col = golden;
      if (uTimeOfDay < 0.55) {
        col = mix(golden, blue, uTimeOfDay / 0.55);
      } else {
        col = mix(blue, night, (uTimeOfDay - 0.55) / 0.45);
      }
      gl_FragColor = vec4(col, 1.0);
    }
  `

  const shadowMapSize = quality === 'high' ? 2048 : 1024

  return (
    <>
      <fogExp2 ref={fogRef} attach="fog" args={[GOLDEN_FOG, 0.022]} />

      <Environment
        map={isNightEnv ? nightEnv : goldenEnv}
        environmentIntensity={isNightEnv ? 0.38 : 0.78}
      />

      <mesh scale={190}>
        <sphereGeometry args={[1, 32, 24]} />
        <shaderMaterial
          uniforms={skyUniforms}
          vertexShader={skyVertex}
          fragmentShader={skyFragment}
          side={THREE.BackSide}
          depthWrite={false}
        />
      </mesh>

      <hemisphereLight ref={hemiLightRef} args={['#F6B88F', '#101528', 0.65]} />

      <directionalLight
        ref={sunLightRef}
        position={[-24, 13, -42]}
        color="#FFB26B"
        intensity={2.6}
        castShadow
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-camera-near={5}
        shadow-camera-far={120}
        shadow-camera-left={-36}
        shadow-camera-right={36}
        shadow-camera-top={30}
        shadow-camera-bottom={-18}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />

      {!reducedMotion && (
        <mesh position={[0, 0.6, -12]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2, 34, 48]} />
          <meshBasicMaterial
            ref={hazeMatRef}
            color="#F6B88E"
            transparent
            opacity={0.06}
            depthWrite={false}
          />
        </mesh>
      )}
    </>
  )
}
