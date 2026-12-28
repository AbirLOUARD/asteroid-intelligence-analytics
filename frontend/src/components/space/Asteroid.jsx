
import { Billboard, Text } from '@react-three/drei'


export default function Asteroid({
  sample,
  showLabel = true
}) {

  if (!sample) {
    return null
  }

  return (

    <group position={sample.position}>

      <mesh>

        <icosahedronGeometry args={[0.075, 1]} />

        <meshStandardMaterial
          color="#8c8174"
          roughness={0.95}
          metalness={0.05}
          emissive="#b68c45"
          emissiveIntensity={0.25}
        />

      </mesh>

      <Billboard>

        <mesh>

          <ringGeometry args={[0.13, 0.145, 48]} />

          <meshBasicMaterial
            color="#f5b942"
            transparent
            opacity={0.8}
            depthWrite={false}
          />

        </mesh>

        {showLabel && (

          <Text
            position={[0, 0.25, 0]}
            fontSize={0.13}
            color="#f5d59a"
            anchorX="center"
            anchorY="bottom"
          >
            {sample.asteroid_name}
          </Text>

        )}

      </Billboard>

    </group>

  )

}
