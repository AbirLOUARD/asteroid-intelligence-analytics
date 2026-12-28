
import {
  icrfToScene,
  EARTH_RADIUS_KM,
  MEAN_LUNAR_DISTANCE_KM
} from './coordinates.js'


const SECONDS_PER_DAY = 86400


// Find the two samples surrounding a Julian date.
export function findSampleIndex(positions, julianDate) {

  let low = 0
  let high = positions.length - 1

  while (low < high) {

    const mid = Math.floor((low + high + 1) / 2)

    if (positions[mid].julian_date_tdb <= julianDate) {
      low = mid
    } else {
      high = mid - 1
    }

  }

  return Math.min(low, positions.length - 2)

}


// Cubic Hermite position interpolation.
export function hermite(p0, p1, v0, v1, t, duration) {

  const t2 = t * t
  const t3 = t2 * t

  const h00 = 2 * t3 - 3 * t2 + 1
  const h10 = t3 - 2 * t2 + t
  const h01 = -2 * t3 + 3 * t2
  const h11 = t3 - t2

  return (
    h00 * p0 +
    h10 * duration * v0 +
    h01 * p1 +
    h11 * duration * v1
  )

}


// Derivative of the Hermite position curve.
export function hermiteVelocity(
  p0, p1, v0, v1, t, duration
) {

  const t2 = t * t

  return (

    (6 * t2 - 6 * t) * p0 +

    (3 * t2 - 4 * t + 1) * duration * v0 +

    (-6 * t2 + 6 * t) * p1 +

    (3 * t2 - 2 * t) * duration * v1

  ) / duration

}


// Calculate an interpolated asteroid state.
export function interpolateTrajectory(
  positions,
  julianDate
) {

  if (positions.length < 2) {
    return null
  }

  if (!Number.isFinite(julianDate)) {
    throw new Error('Invalid simulation time')
  }

  const first = positions[0]
  const last = positions[positions.length - 1]

  if (julianDate <= first.julian_date_tdb) {
    return first
  }

  if (julianDate >= last.julian_date_tdb) {
    return last
  }

  const index = findSampleIndex(
    positions,
    julianDate
  )

  const a = positions[index]
  const b = positions[index + 1]

  if (julianDate === a.julian_date_tdb) {
    return a
  }

  const duration = (
    b.julian_date_tdb -
    a.julian_date_tdb
  ) * SECONDS_PER_DAY

  if (duration <= 0) {
    throw new Error('Invalid sample duration')
  }

  const t = (
    julianDate - a.julian_date_tdb
  ) * SECONDS_PER_DAY / duration

  const state = {}

  for (const axis of ['x', 'y', 'z']) {

    const positionField = `${axis}_km`
    const velocityField = `v${axis}_km_s`

    const args = [
      a[positionField],
      b[positionField],
      a[velocityField],
      b[velocityField],
      t,
      duration
    ]

    if (!args.every(Number.isFinite)) {
      throw new Error('Invalid interpolation input')
    }

    state[positionField] = hermite(...args)

    state[velocityField] =
      hermiteVelocity(...args)

  }

  const distance = Math.hypot(
    state.x_km,
    state.y_km,
    state.z_km
  )

  const velocity = Math.hypot(
    state.vx_km_s,
    state.vy_km_s,
    state.vz_km_s
  )

  const radialVelocity = (

    state.x_km * state.vx_km_s +

    state.y_km * state.vy_km_s +

    state.z_km * state.vz_km_s

  ) / distance


  return {

    asteroid_id: a.asteroid_id,
    asteroid_name: a.asteroid_name,
    asteroid_designation: a.asteroid_designation,

    reference_frame: a.reference_frame,
    center_body: a.center_body,
    time_scale: a.time_scale,
    orbital_solution: a.orbital_solution,

    julian_date_tdb: julianDate,

    ...state,

    position: icrfToScene(
      state.x_km,
      state.y_km,
      state.z_km
    ),

    distance_km: distance,

    altitude_km:
      distance - EARTH_RADIUS_KM,

    distance_ld:
      distance / MEAN_LUNAR_DISTANCE_KM,

    velocity_km_s: velocity,

    velocity_km_h: velocity * 3600,

    radial_velocity_km_s: radialVelocity,

    movement_phase:
      radialVelocity < 0
        ? 'approaching'
        : radialVelocity > 0
          ? 'receding'
          : 'stationary_radial',

    is_closest_sample: false,

    is_interpolated: true

  }

}
