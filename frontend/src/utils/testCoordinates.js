
import assert from 'node:assert/strict'

import {
  EARTH_RADIUS_KM,
  kmToSceneUnits,
  sceneUnitsToKm,
  icrfToScene,
  sceneToIcrf,
  getGeocentricDistance,
  getAltitude,
  kmToLunarDistance
} from './coordinates.js'


const apophis = {
  x_km: -19566.90275993943,
  y_km: 27063.17195422947,
  z_km: 18160.92838376388,
  distance_km: 38014.44830063062
}


const position = icrfToScene(
  apophis.x_km,
  apophis.y_km,
  apophis.z_km
)

const distance = getGeocentricDistance(
  apophis.x_km,
  apophis.y_km,
  apophis.z_km
)

const reconstructed = sceneToIcrf(position)

const sceneDistance = position.length()

const expectedSceneDistance =
  apophis.distance_km / EARTH_RADIUS_KM


console.log('\n--- ORIGINAL ICRF COORDINATES ---')
console.log(apophis)

console.log('\n--- THREE.JS COORDINATES ---')
console.log(position.toArray())

console.log('\n--- DISTANCES ---')
console.log('Geocentric distance (km):', distance)
console.log('Altitude (km):', getAltitude(distance))
console.log('Lunar distance:', kmToLunarDistance(distance))
console.log('Scene distance:', sceneDistance)

console.log('\n--- RECONSTRUCTED ICRF ---')
console.log(reconstructed)


// Validate distance preservation
assert.ok(
  Math.abs(distance - apophis.distance_km) < 1e-6
)

assert.ok(
  Math.abs(sceneDistance - expectedSceneDistance) < 1e-9
)


// Validate inverse transformation
for (const field of ['x_km', 'y_km', 'z_km']) {
  assert.ok(
    Math.abs(reconstructed[field] - apophis[field]) < 1e-6
  )
}


// Validate Earth scale
assert.equal(kmToSceneUnits(6371), 1)
assert.equal(sceneUnitsToKm(1), 6371)


// Validate axis orientation
assert.deepEqual(
  icrfToScene(6371, 0, 0).toArray(),
  [1, 0, -0]
)

assert.deepEqual(
  icrfToScene(0, 6371, 0).toArray(),
  [0, 0, -1]
)

assert.deepEqual(
  icrfToScene(0, 0, 6371).toArray(),
  [0, 1, -0]
)

console.log('\nAll coordinate tests passed')
