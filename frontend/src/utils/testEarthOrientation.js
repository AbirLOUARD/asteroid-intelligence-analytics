
import assert from 'node:assert/strict'

import * as Astronomy from 'astronomy-engine'

import { Vector3 } from 'three'

import {
  julianTdbToAstroTime,
  getEarthOrientation,
  getInertialSunDirection,
  getAstronomicalState
} from './earthOrientation.js'

import {
  getSubsolarPoint,
  getSunDirection
} from './astronomy.js'


const CLOSEST_JULIAN_DATE = 2462240.40625

const EPSILON = 1e-9


const state = getAstronomicalState(
  CLOSEST_JULIAN_DATE
)

const {
  time,
  earthOrientation,
  sunDirection
} = state


console.log('\n--- SIMULATION TIME ---')

console.log('Julian date TDB:', CLOSEST_JULIAN_DATE)

console.log(
  'Approximate UTC:',
  time.date.toISOString()
)

console.log(
  'Sidereal time:',
  Astronomy.SiderealTime(time),
  'hours'
)


console.log('\n--- EARTH ORIENTATION ---')

console.log(
  'Quaternion:',
  earthOrientation.toArray()
)

console.log(
  'Quaternion length:',
  earthOrientation.length()
)

assert.ok(
  Math.abs(earthOrientation.length() - 1)
  < EPSILON
)


// Verify that the rotated axes remain orthogonal.

const xAxis = new Vector3(1, 0, 0)
  .applyQuaternion(earthOrientation)

const yAxis = new Vector3(0, 1, 0)
  .applyQuaternion(earthOrientation)

const zAxis = new Vector3(0, 0, 1)
  .applyQuaternion(earthOrientation)


console.log('\n--- ROTATED EARTH AXES ---')

console.log('X:', xAxis.toArray())
console.log('Y:', yAxis.toArray())
console.log('Z:', zAxis.toArray())


assert.ok(Math.abs(xAxis.dot(yAxis)) < EPSILON)
assert.ok(Math.abs(xAxis.dot(zAxis)) < EPSILON)
assert.ok(Math.abs(yAxis.dot(zAxis)) < EPSILON)

assert.ok(
  xAxis.clone()
    .cross(yAxis)
    .distanceTo(zAxis) < EPSILON
)


// Verify the solar direction.

console.log('\n--- SOLAR DIRECTION ---')

console.log(
  'Subsolar point:',
  getSubsolarPoint(time)
)

console.log(
  'Inertial sunlight:',
  sunDirection.toArray()
)

console.log(
  'Sun direction length:',
  sunDirection.length()
)

assert.ok(
  Math.abs(sunDirection.length() - 1)
  < EPSILON
)


// Transform sunlight back to Earth-fixed coordinates.

const reconstructedLocalSun =
  sunDirection.clone().applyQuaternion(
    earthOrientation.clone().invert()
  )

const originalLocalSun =
  getSunDirection(time)

assert.ok(
  reconstructedLocalSun.distanceTo(
    originalLocalSun
  ) < EPSILON
)


// Compare against Astronomy Engine's
// equatorial J2000 solar vector.

const solarVector = Astronomy.GeoVector(
  Astronomy.Body.Sun,
  time,
  true
)

const referenceSun = new Vector3(
  solarVector.x,
  solarVector.z,
  -solarVector.y
).normalize()

const solarDifferenceDegrees =
  sunDirection.angleTo(referenceSun)
  * 180 / Math.PI

console.log(
  'Solar reference difference:',
  solarDifferenceDegrees,
  'degrees'
)

assert.ok(solarDifferenceDegrees < 0.1)


// Verify Earth's rotation after six hours.

const laterTime = julianTdbToAstroTime(
  CLOSEST_JULIAN_DATE + 0.25
)

const laterOrientation =
  getEarthOrientation(laterTime)

const rotationDegrees =
  earthOrientation.angleTo(laterOrientation)
  * 180 / Math.PI


console.log('\n--- EARTH ROTATION ---')

console.log(
  'Rotation after 6 hours:',
  rotationDegrees,
  'degrees'
)

assert.ok(
  rotationDegrees > 89 &&
  rotationDegrees < 92
)


// Verify sunlight remains normalized.

assert.ok(
  Math.abs(
    getInertialSunDirection(laterTime).length() - 1
  ) < EPSILON
)


console.log('\nAll Earth orientation tests passed')
