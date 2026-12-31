import { useMemo, useRef } from 'react'
import { Environment, useEnvironment } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

interface AtmosphereRigProps {
  timeOfDay: number
  quality: 'high' | 'low'
  reducedMotion: boolean
}

export function AtmosphereRig({
  timeOfDay,
  quality,
  reducedMotion,
}: AtmosphereRigProps) {
  const skyUniforms = useMemo(
    () => ({
      uTimeOfDay: { value: timeOfDay },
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
  const fogRef = useRef<THREE.FogExp2>(null)

  const goldenWeight = Math.max(0, 1 - timeOfDay * 1.6)
  const blueWeight =
    timeOfDay <= 0.55
      ? timeOfDay / 0.55
      : Math.max(0, 1 - (timeOfDay - 0.55) / 0.45)
  const nightWeight = Math.max(0, (timeOfDay - 0.45) / 0.55)

  const sunColor = useMemo(() => {
    const c = new THREE.Color('#FFB26B')
    const blue = new THREE.Color('#6F8FD6')
    const moon = new THREE.Color('#9BB5E8')
    if (timeOfDay < 0.55) {
      c.lerp(blue, timeOfDay / 0.55)
    } else {
      c.copy(blue).lerp(moon, (timeOfDay - 0.55) / 0.45)
    }
    return c
  }, [timeOfDay])

  const fogColor = useMemo(() => {
    const c = new THREE.Color('#A86F6A')
    const blue = new THREE.Color('#18254A')
    const night = new THREE.Color('#060812')
    if (timeOfDay < 0.55) {
      c.lerp(blue, timeOfDay / 0.55)
    } else {
      c.copy(blue).lerp(night, (timeOfDay - 0.55) / 0.45)
    }
    return c
  }, [timeOfDay])

  const sunPosition = useMemo<[number, number, number]>(() => {
    const elevation = 13 - timeOfDay * 9
    const azimuth = -24 + timeOfDay * 16
    return [azimuth, Math.max(3.5, elevation), -42]
  }, [timeOfDay])

  useFrame(() => {
    skyUniforms.uTimeOfDay.value = timeOfDay
    if (fogRef.current) {
      fogRef.current.color.copy(fogColor)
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
  const envMap = timeOfDay < 0.62 ? goldenEnv : nightEnv
  const envIntensity =
    goldenWeight * 0.85 + blueWeight * 0.52 + nightWeight * 0.36

  return (
    <>
      <fogExp2
        ref={fogRef}
        attach="fog"
        args={[fogColor, 0.014 + goldenWeight * 0.008]}
      />

      <Environment map={envMap} environmentIntensity={envIntensity} />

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

      <hemisphereLight
        args={[
          timeOfDay < 0.55 ? '#F6B88F' : '#4E67A3',
          '#101528',
          0.32 + goldenWeight * 0.35 + blueWeight * 0.25,
        ]}
      />

      <directionalLight
        ref={sunLightRef}
        position={sunPosition}
        color={sunColor}
        intensity={0.45 + goldenWeight * 2.25 + blueWeight * 0.45}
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

      {!reducedMotion && goldenWeight > 0.15 && (
        <mesh position={[0, 0.6, -12]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[2, 34, 48]} />
          <meshBasicMaterial
            color="#F6B88E"
            transparent
            opacity={0.06 * goldenWeight}
            depthWrite={false}
          />
        </mesh>
      )}
    </>
  )
}
