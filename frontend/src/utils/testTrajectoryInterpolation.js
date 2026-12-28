
import assert from 'node:assert/strict'

import { readFileSync } from 'node:fs'

import { icrfToScene } from './coordinates.js'

import {
  hermite,
  hermiteVelocity,
  interpolateTrajectory
} from './trajectoryInterpolation.js'


const data = JSON.parse(

  readFileSync(
    new URL(
      '../../public/data/asteroid_trajectories.json',
      import.meta.url
    ),
    'utf8'
  )

)


const positions = data

  .filter(row => row.asteroid_id === 20099942)

  .sort(
    (a, b) =>
      a.julian_date_tdb - b.julian_date_tdb
  )

  .map(row => ({

    ...row,

    position: icrfToScene(
      row.x_km,
      row.y_km,
      row.z_km
    )

  }))


assert.equal(positions.length, 865)


// Simple mathematical tests.

assert.equal(
  hermite(0, 10, 1, 1, 0, 10),
  0
)

assert.equal(
  hermite(0, 10, 1, 1, 1, 10),
  10
)

assert.equal(
  hermite(0, 10, 1, 1, 0.5, 10),
  5
)

assert.equal(
  hermiteVelocity(0, 10, 1, 1, 0.5, 10),
  1
)


// Exact sample reconstruction.

for (const sample of positions) {

  const result = interpolateTrajectory(
    positions,
    sample.julian_date_tdb
  )

  assert.ok(
    result.position.distanceTo(sample.position)
    < 1e-9
  )

}


// Interpolation between two real samples.

const closestIndex = positions.findIndex(
  row => row.is_closest_sample
)

const a = positions[closestIndex]
const b = positions[closestIndex + 1]

const midpoint = (
  a.julian_date_tdb +
  b.julian_date_tdb
) / 2

const result = interpolateTrajectory(
  positions,
  midpoint
)


console.log('\n--- SAMPLE A ---')

console.log({
  time: a.trajectory_at_tdb,
  distance_km: a.distance_km,
  velocity_km_s: a.velocity_km_s
})


console.log('\n--- INTERPOLATED STATE ---')

console.log(result)


console.log('\n--- SAMPLE B ---')

console.log({
  time: b.trajectory_at_tdb,
  distance_km: b.distance_km,
  velocity_km_s: b.velocity_km_s
})


assert.ok(result.is_interpolated)

assert.ok(Number.isFinite(result.distance_km))

assert.ok(Number.isFinite(result.velocity_km_s))

assert.ok(
  Math.abs(
    result.position.length() * 6371 -
    result.distance_km
  ) < 1e-6
)


// Validate every interval.

for (let i = 0; i < positions.length - 1; i++) {

  const start = positions[i]
  const end = positions[i + 1]

  for (const fraction of [0.25, 0.5, 0.75]) {

    const time = start.julian_date_tdb +

      fraction * (
        end.julian_date_tdb -
        start.julian_date_tdb
      )

    const sample = interpolateTrajectory(
      positions,
      time
    )

    assert.ok(Number.isFinite(sample.distance_km))

    assert.ok(sample.distance_km > 6371)

    assert.ok(sample.velocity_km_s > 0)

    assert.ok(
      Math.abs(sample.radial_velocity_km_s)
      <= sample.velocity_km_s + 1e-9
    )

  }

}


console.log('\n--- VALIDATION SUMMARY ---')

console.log('Original samples:', positions.length)

console.log(
  'Intervals:',
  positions.length - 1
)

console.log(
  'Intermediate states tested:',
  (positions.length - 1) * 3
)

console.log('\nAll interpolation tests passed')
