
export const SECONDS_PER_DAY = 86400

export const UNIX_EPOCH_JD = 2440587.5


export const PLAYBACK_SPEEDS = [
  1,
  60,
  600,
  1800,
  3600,
  7200,
  14400
]


export function clampTime(
  julianDate,
  start,
  end
) {

  return Math.min(
    end,
    Math.max(start, julianDate)
  )

}


// Convert elapsed seconds to Julian days.
export function secondsToJulianDays(seconds) {

  return seconds / SECONDS_PER_DAY

}


// Convert Julian days to elapsed seconds.
export function julianDaysToSeconds(days) {

  return days * SECONDS_PER_DAY

}


// Advance the simulation clock.
export function advanceSimulationTime(
  currentTime,
  realElapsedSeconds,
  playbackSpeed,
  start,
  end
) {

  const simulatedSeconds =
    realElapsedSeconds * playbackSpeed

  const nextTime = currentTime +
    secondsToJulianDays(simulatedSeconds)

  return clampTime(
    nextTime,
    start,
    end
  )

}


// Format a Julian TDB date as a calendar label.
// JavaScript Date is used only for calendar formatting.
// This is NOT a TDB-to-UTC conversion.
export function formatTdb(julianDate) {

  const milliseconds = Math.round(

    (julianDate - UNIX_EPOCH_JD)
    * SECONDS_PER_DAY
    * 1000

  )

  return new Date(milliseconds)

    .toISOString()
    .slice(0, 19)
    .replace('T', ' ') + ' TDB'

}


// Calculate simulation progress between 0 and 1.
export function getSimulationProgress(
  currentTime,
  start,
  end
) {

  if (end <= start) {
    return 0
  }

  return Math.min(

    1,

    Math.max(
      0,
      (currentTime - start) / (end - start)
    )

  )

}
