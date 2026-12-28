
import { useMemo } from 'react'

import { Line } from '@react-three/drei'


export default function AsteroidTrajectory({
  positions
}) {

  const { approaching, receding } = useMemo(() => {

    const closestIndex = positions.findIndex(
      row => row.is_closest_sample === true
    )

    if (closestIndex === -1) {
      return {
        approaching: [],
        receding: []
      }
    }

    return {

      approaching: positions
        .slice(0, closestIndex + 1)
        .map(row => row.position),

      receding: positions
        .slice(closestIndex)
        .map(row => row.position)

    }

  }, [positions])


  return (

    <group>

      {approaching.length >= 2 && (

        <Line
          points={approaching}
          color="#f5b942"
          lineWidth={1.8}
          transparent
          opacity={0.9}
        />

      )}

      {receding.length >= 2 && (

        <Line
          points={receding}
          color="#55c8f5"
          lineWidth={1.8}
          transparent
          opacity={0.9}
        />

      )}

    </group>

  )

}
