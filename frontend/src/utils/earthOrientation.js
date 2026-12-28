
import * as Astronomy from 'astronomy-engine'

import {
  Vector3,
  Matrix4,
  Quaternion
} from 'three'

import { getSunDirection } from './astronomy.js'


const J2000 = 2451545.0

const DEG_TO_RAD = Math.PI / 180


// Convert a Horizons Julian date (TDB)
// to an Astronomy Engine time object.
// TDB is approximated as TT.
export function julianTdbToAstroTime(julianDateTdb) {

  if (!Number.isFinite(julianDateTdb)) {
    throw new Error('Invalid Julian date')
  }

  return Astronomy.AstroTime.FromTerrestrialTime(
    julianDateTdb - J2000
  )

}


// Convert an equator-of-date direction
// into our Y-up inertial scene.
function equatorialToScene(x, y, z, time) {

  const vector = new Astronomy.Vector(
    x,
    y,
    z,
    time
  )

  const rotation =
    Astronomy.Rotation_EQD_EQJ(time)

  const rotated = Astronomy.RotateVector(
    rotation,
    vector
  )

  return new Vector3(
    rotated.x,
    rotated.z,
    -rotated.y
  ).normalize()

}


// Calculate Earth's orientation in the inertial frame.
export function getEarthOrientation(time) {

  const siderealHours =
    Astronomy.SiderealTime(time)

  const angle =
    siderealHours * 15 * DEG_TO_RAD

  const cos = Math.cos(angle)
  const sin = Math.sin(angle)

  // Local X: Greenwich meridian at the equator
  const xAxis = equatorialToScene(
    cos,
    sin,
    0,
    time
  )

  // Local Y: Earth's north pole
  const yAxis = equatorialToScene(
    0,
    0,
    1,
    time
  )

  // Local Z: 90 degrees west at the equator
  const zAxis = equatorialToScene(
    sin,
    -cos,
    0,
    time
  )

  const matrix = new Matrix4().makeBasis(
    xAxis,
    yAxis,
    zAxis
  )

  return new Quaternion()
    .setFromRotationMatrix(matrix)
    .normalize()

}


// Calculate sunlight in the inertial scene.
export function getInertialSunDirection(time) {

  const earthOrientation =
    getEarthOrientation(time)

  const localSunDirection =
    getSunDirection(time)

  return localSunDirection
    .applyQuaternion(earthOrientation)
    .normalize()

}


// Prepare all astronomical properties
// for a trajectory sample.
export function getAstronomicalState(julianDateTdb) {

  const time =
    julianTdbToAstroTime(julianDateTdb)

  return {

    time,

    earthOrientation:
      getEarthOrientation(time),

    sunDirection:
      getInertialSunDirection(time)

  }

}
