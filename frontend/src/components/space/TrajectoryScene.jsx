
import { Suspense, useMemo } from 'react'

import { Canvas } from '@react-three/fiber'

import {
  OrbitControls,
  Stars,
  Html
} from '@react-three/drei'

import Earth from './Earth'
import Clouds from './Clouds'
import Atmosphere from './Atmosphere'

import Asteroid from './Asteroid'
import AsteroidTrajectory from './AsteroidTrajectory'
import ClosestApproach from './ClosestApproach'
import SimulationControls from './SimulationControls'

import useAsteroidTrajectory
  from '../../hooks/useAsteroidTrajectory'

import useSimulationClock
  from '../../hooks/useSimulationClock'

import { getAstronomicalState }
  from '../../utils/earthOrientation'

import { interpolateTrajectory }
  from '../../utils/trajectoryInterpolation'


function Loading() {

  return (

    <Html center>

      <div style={{
        color: 'white',
        whiteSpace: 'nowrap',
        fontFamily: 'sans-serif'
      }}>

        Loading simulation...

      </div>

    </Html>

  )

}


function SimulationContent({

  positions,
  closestSample,
  currentSample,
  currentTime

}) {

  const astronomicalState = useMemo(() => {

    return getAstronomicalState(currentTime)

  }, [currentTime])


  const {
    earthOrientation,
    sunDirection
  } = astronomicalState


  return (

    <>

      <ambientLight intensity={0.08} />

      <directionalLight

        position={sunDirection.toArray()}

        intensity={2.5}

      />


      {/* Earth rotates with simulation time. */}

      <group quaternion={earthOrientation}>

        <Earth sunDirection={sunDirection} />

        <Clouds />

        <Atmosphere sunDirection={sunDirection} />

      </group>


      {/* The trajectory remains inertial. */}

      <AsteroidTrajectory
        positions={positions}
      />


      {/* Apophis moves along the trajectory. */}

      <Asteroid
        sample={currentSample}
      />


      {/* Fixed reference to the closest sample. */}

      <ClosestApproach
        sample={closestSample}
      />

    </>

  )

}


export default function TrajectoryScene() {

  const {
    positions,
    closestSample,
    loading,
    error
  } = useAsteroidTrajectory()


  const startTime =
    positions[0]?.julian_date_tdb

  const endTime =
    positions[positions.length - 1]
      ?.julian_date_tdb

  const closestTime =
    closestSample?.julian_date_tdb


  const clock = useSimulationClock({

    startTime,
    endTime,
    closestTime

  })


  const currentSample = useMemo(() => {

    if (

      !clock.ready ||

      !Number.isFinite(clock.currentTime) ||

      positions.length < 2

    ) {

      return null

    }

    return interpolateTrajectory(

      positions,

      clock.currentTime

    )

  }, [
    positions,
    clock.ready,
    clock.currentTime
  ])


  return (

    <div style={{

      position: 'relative',
      width: '100%',
      height: '100%',
      overflow: 'hidden',
      background: '#000005'

    }}>

      <Canvas

        camera={{

          position: [10, 8, 14],

          fov: 45,

          near: 0.01,

          far: 2000

        }}

        dpr={[1, 2]}

      >

        <color
          attach="background"
          args={['#000005']}
        />

        <Stars

          radius={500}

          depth={100}

          count={6000}

          factor={4}

          saturation={0}

          fade

        />


        <Suspense fallback={<Loading />}>

          {loading && <Loading />}


          {error && (

            <Html center>

              <div style={{
                color: '#ff7777',
                whiteSpace: 'nowrap'
              }}>

                {error}

              </div>

            </Html>

          )}


          {!loading &&
           !error &&
           closestSample &&
           currentSample && (

            <SimulationContent

              positions={positions}

              closestSample={closestSample}

              currentSample={currentSample}

              currentTime={clock.currentTime}

            />

          )}

        </Suspense>


        <OrbitControls

          enableDamping

          enablePan

          minDistance={1.15}

          maxDistance={500}

        />

      </Canvas>


      {!loading &&
       !error &&
       currentSample && (

        <SimulationControls

          clock={clock}

          startTime={startTime}

          endTime={endTime}

          closestTime={closestTime}

          sample={currentSample}

        />

      )}

    </div>

  )

}
