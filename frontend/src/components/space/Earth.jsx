import { useRef, useMemo } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'

import {
  SRGBColorSpace,
  NoColorSpace
} from 'three'

import vertexShader from './shaders/earth.vert.glsl?raw'
import fragmentShader from './shaders/earth.frag.glsl?raw'

export default function Earth({ sunDirection }) {

  const earthRef = useRef()
  const { gl } = useThree()

  const base = `${import.meta.env.BASE_URL}textures/`

  const [day, night, normal, specular] = useTexture([
    `${base}earth_day.jpg`,
    `${base}earth_night.jpg`,
    `${base}earth_normal.png`,
    `${base}earth_specular.png`
  ])

  day.colorSpace = SRGBColorSpace
  night.colorSpace = SRGBColorSpace
  normal.colorSpace = NoColorSpace
  specular.colorSpace = NoColorSpace

  const anisotropy = Math.min(
    8,
    gl.capabilities.getMaxAnisotropy()
  )

  for (const texture of [day, night, normal, specular]) {
    texture.anisotropy = anisotropy
  }

  const uniforms = useMemo(() => ({
    uDayTexture: { value: day },
    uNightTexture: { value: night },
    uNormalTexture: { value: normal },
    uSpecularTexture: { value: specular },

    uSunDirection: {
    value: sunDirection.clone()
    }

  }), [day, night, normal, specular])

  useFrame(() => {

  if (earthRef.current) {
    earthRef.current.material.uniforms
      .uSunDirection.value.copy(sunDirection)
  }

})

  return (
    <mesh ref={earthRef}>

      <sphereGeometry args={[1, 128, 128]} />

      <shaderMaterial
        vertexShader={vertexShader}
        fragmentShader={fragmentShader}
        uniforms={uniforms}
      />

    </mesh>
  )
}