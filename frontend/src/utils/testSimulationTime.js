
import assert from 'node:assert/strict'

import {
  clampTime,
  secondsToJulianDays,
  julianDaysToSeconds,
  advanceSimulationTime,
  formatTdb,
  getSimulationProgress
} from './simulationTime.js'


const START = 2462238.5

const END = 2462241.5

const CLOSEST = 2462240.40625


function assertClose(
  actual,
  expected,
  tolerance = 1e-9
) {

  assert.ok(

    Math.abs(actual - expected) < tolerance,

    `Expected ${expected}, received ${actual}`

  )

}


console.log('\n--- SIMULATION RANGE ---')

console.log('Start:', formatTdb(START))

console.log('End:', formatTdb(END))

console.log('Closest:', formatTdb(CLOSEST))


assert.equal(

  formatTdb(START),

  '2029-04-12 00:00:00 TDB'

)

assert.equal(

  formatTdb(END),

  '2029-04-15 00:00:00 TDB'

)

assert.equal(

  formatTdb(CLOSEST),

  '2029-04-13 21:45:00 TDB'

)


console.log('\n--- TIME CONVERSION ---')

assert.equal(
  secondsToJulianDays(86400),
  1
)

assert.equal(
  julianDaysToSeconds(1),
  86400
)

assert.equal(
  julianDaysToSeconds(END - START),
  259200
)

console.log('Duration: 72 hours')


// Playback speed test.

console.log('\n--- PLAYBACK SPEED ---')

const nextTime = advanceSimulationTime(

  START,

  1,

  3600,

  START,

  END

)

assertClose(
  nextTime,
  START + 1 / 24
)

console.log(
  'After 1 real second at 3600x:',
  formatTdb(nextTime)
)


// Reverse playback test.

console.log('\n--- REVERSE PLAYBACK ---')

const reversed = advanceSimulationTime(

  CLOSEST,

  1,

  -3600,

  START,

  END

)

assertClose(
  reversed,
  CLOSEST - 1 / 24
)

console.log(
  'Reverse by one simulated hour:',
  formatTdb(reversed)
)


// Boundary tests.

console.log('\n--- BOUNDARY VALIDATION ---')

assert.equal(
  clampTime(START - 10, START, END),
  START
)

assert.equal(
  clampTime(END + 10, START, END),
  END
)

assert.equal(

  advanceSimulationTime(
    END,
    10,
    7200,
    START,
    END
  ),

  END

)

assert.equal(

  advanceSimulationTime(
    START,
    10,
    -7200,
    START,
    END
  ),

  START

)

console.log('Boundary tests passed')


// Progress tests.

console.log('\n--- SIMULATION PROGRESS ---')

assert.equal(
  getSimulationProgress(START, START, END),
  0
)

assert.equal(
  getSimulationProgress(END, START, END),
  1
)

const progress = getSimulationProgress(
  CLOSEST,
  START,
  END
)

console.log(
  'Closest sample progress:',
  (progress * 100).toFixed(2) + '%'
)

assertClose(
  progress,
  0.6354166666666666
)

console.log('\nAll simulation time tests passed')
