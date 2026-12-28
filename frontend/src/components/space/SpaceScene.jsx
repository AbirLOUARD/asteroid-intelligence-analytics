import { Suspense } from 'react'
import { Canvas } from '@react-three/fiber'

import {
  OrbitControls,
  Stars,
  Html
} from '@react-three/drei'

import Earth from './Earth'
import Clouds from './Clouds'
import Atmosphere from './Atmosphere'

import useSolarClock from '../../hooks/useSolarClock'

function Loading() {
  return (
    <Html center>
      <div style={{
        color: 'white',
        fontFamily: 'sans-serif',
        whiteSpace: 'nowrap'
      }}>
        Loading Earth...
      </div>
    </Html>
  )
}

export default function SpaceScene() {

  const { sunDirection } = useSolarClock()

  return (
    <Canvas
      camera={{
        position: [0, 0.8, 3.5],
        fov: 45
      }}
      dpr={[1, 2]}
    >

      <color
        attach="background"
        args={['#000005']}
      />

      <ambientLight intensity={0.08} />

      <directionalLight
        position={sunDirection.toArray()}
        intensity={2.5}
      />

      <Stars
        radius={100}
        depth={50}
        count={6000}
        factor={3}
        saturation={0}
        fade
      />

      <Suspense fallback={<Loading />}>

        <Earth sunDirection={sunDirection} />

        <Clouds />

        <Atmosphere sunDirection={sunDirection} />

      </Suspense>

      <OrbitControls
        enableDamping
        enablePan={false}
        minDistance={1.15}
        maxDistance={20}
      />

    </Canvas>
  )
}