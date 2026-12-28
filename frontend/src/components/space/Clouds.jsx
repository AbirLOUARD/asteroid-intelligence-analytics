import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useTexture } from '@react-three/drei'
import { NoColorSpace } from 'three'

export default function Clouds() {

  const cloudsRef = useRef()

  const cloudTexture = useTexture(
    `${import.meta.env.BASE_URL}textures/earth_clouds.jpg`
  )

  cloudTexture.colorSpace = NoColorSpace



  return (
    <mesh ref={cloudsRef}>

      <sphereGeometry args={[1.006, 128, 128]} />

      <meshPhongMaterial
        color="#ffffff"
        alphaMap={cloudTexture}
        transparent
        opacity={0.85}
        depthWrite={false}
        shininess={0}
        specular="#000000"
      />

    </mesh>
  )
}