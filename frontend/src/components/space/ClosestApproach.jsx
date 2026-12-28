
import { Vector3 } from 'three'

import { Line, Billboard, Text } from '@react-three/drei'


export default function ClosestApproach({
  sample
}) {

  if (!sample) {
    return null
  }

  const earthCenter = new Vector3(0, 0, 0)

  const midpoint = sample.position
    .clone()
    .multiplyScalar(0.5)

  const distanceLabel =
    Math.round(sample.distance_km)
      .toLocaleString('en-US')


  return (

    <group>

      <Line
        points={[
          earthCenter,
          sample.position
        ]}
        color="#ffffff"
        lineWidth={1}
        dashed
        dashSize={0.12}
        gapSize={0.08}
        transparent
        opacity={0.5}
      />

      <Billboard position={midpoint}>

        <Text
          fontSize={0.14}
          color="#ffffff"
          anchorX="center"
          anchorY="bottom"
          outlineWidth={0.008}
          outlineColor="#000000"
        >
          {`${distanceLabel} km`}
        </Text>

      </Billboard>

    </group>

  )

}
