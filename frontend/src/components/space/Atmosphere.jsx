import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'

import {
  BackSide,
  AdditiveBlending
} from 'three'

import vertexShader from './shaders/atmosphere.vert.glsl?raw'
import fragmentShader from './shaders/atmosphere.frag.glsl?raw'

export default function Atmosphere({ sunDirection }) {

  const atmosphereRef = useRef()

  const uniforms = useMemo(() => ({
    uSunDirection: {
      value: sunDirection.clone()
    }
  }), [sunDirection])

  useFrame(() => {
    if (atmosphereRef.current) {
      atmosphereRef.current.uniforms
        .uSunDirection.value.copy(sunDirection)
    }
  })

  return (
    <mesh>

      <sphereGeometry args={[1.035, 128, 128]} />

      <shaderMaterial
        ref={atmosphereRef}
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        side={BackSide}
        blending={AdditiveBlending}
      />

    </mesh>
  )
}