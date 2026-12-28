import {
  getSubsolarPoint,
  getSunDirection
} from './astronomy.js'

const dates = [
  new Date(),
  new Date('2026-03-20T12:00:00Z'),
  new Date('2026-06-21T12:00:00Z'),
  new Date('2026-12-21T12:00:00Z')
]

for (const date of dates) {

  console.log({
    date: date.toISOString(),
    subsolarPoint: getSubsolarPoint(date),
    sunDirection: getSunDirection(date).toArray(),
    vectorLength: getSunDirection(date).length()
  })

}