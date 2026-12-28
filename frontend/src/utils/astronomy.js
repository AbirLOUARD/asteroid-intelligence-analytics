import * as Astronomy from 'astronomy-engine'
import { Vector3 } from 'three'

const DEG_TO_RAD = Math.PI / 180

export function getSubsolarPoint(date = new Date()) {

  const sun = Astronomy.SunPosition(date)

  const equatorial = Astronomy.EquatorFromVector(
    Astronomy.RotateVector(
      Astronomy.Rotation_ECT_EQD(date),
      sun.vec
    )
  )

  const siderealTime = Astronomy.SiderealTime(date)

  const latitude = equatorial.dec

  const rawLongitude =
    (equatorial.ra - siderealTime) * 15

  const longitude =
    ((rawLongitude + 180) % 360 + 360) % 360 - 180

  return {
    latitude,
    longitude
  }
}

export function getSunDirection(date = new Date()) {

  const { latitude, longitude } =
    getSubsolarPoint(date)

  const lat = latitude * DEG_TO_RAD
  const lon = longitude * DEG_TO_RAD

  return new Vector3(
    Math.cos(lat) * Math.cos(lon),
    Math.sin(lat),
    -Math.cos(lat) * Math.sin(lon)
  ).normalize()
}