
import {
  useState,
  useEffect,
  useRef,
  useCallback
} from 'react'

import {
  clampTime,
  secondsToJulianDays,
  advanceSimulationTime,
  getSimulationProgress,
  formatTdb,
  PLAYBACK_SPEEDS
} from '../utils/simulationTime.js'


export default function useSimulationClock({

  startTime,
  endTime,
  closestTime

}) {

  const [currentTime, setCurrentTime] =
    useState(null)

  const [isPlaying, setIsPlaying] =
    useState(false)

  const [playbackSpeed, setPlaybackSpeed] =
    useState(3600)

  const [direction, setDirection] =
    useState(1)

  const timeRef = useRef(null)


  // Check whether trajectory data is available.

  const dataReady =

    Number.isFinite(startTime) &&

    Number.isFinite(endTime) &&

    Number.isFinite(closestTime) &&

    endTime > startTime &&

    closestTime >= startTime &&

    closestTime <= endTime


  // Check whether the clock is initialized.

  const ready =

    dataReady &&

    Number.isFinite(currentTime) &&

    currentTime >= startTime &&

    currentTime <= endTime


  // Initialize the clock when data becomes available.

  useEffect(() => {

    if (!dataReady) {

      timeRef.current = null

      setCurrentTime(null)

      setIsPlaying(false)

      return

    }

    timeRef.current = closestTime

    setCurrentTime(closestTime)

    setIsPlaying(false)

  }, [
    dataReady,
    startTime,
    endTime,
    closestTime
  ])


  // Animation loop.

  useEffect(() => {

    if (!ready || !isPlaying) {
      return
    }

    let frameId

    let previousTimestamp = null


    function tick(timestamp) {

      if (!Number.isFinite(timeRef.current)) {

        setIsPlaying(false)

        return

      }

      if (previousTimestamp === null) {

        previousTimestamp = timestamp

      }

      const elapsedSeconds = Math.min(

        (timestamp - previousTimestamp) / 1000,

        0.1

      )

      previousTimestamp = timestamp


      const nextTime = advanceSimulationTime(

        timeRef.current,

        elapsedSeconds,

        playbackSpeed * direction,

        startTime,

        endTime

      )


      timeRef.current = nextTime

      setCurrentTime(nextTime)


      const reachedBoundary =

        (direction > 0 && nextTime >= endTime) ||

        (direction < 0 && nextTime <= startTime)


      if (reachedBoundary) {

        setIsPlaying(false)

        return

      }

      frameId = requestAnimationFrame(tick)

    }


    frameId = requestAnimationFrame(tick)


    return () => {

      cancelAnimationFrame(frameId)

    }

  }, [
    ready,
    isPlaying,
    playbackSpeed,
    direction,
    startTime,
    endTime
  ])


  const seek = useCallback((julianDate) => {

    if (!ready || !Number.isFinite(julianDate)) {
      return
    }

    const nextTime = clampTime(

      julianDate,

      startTime,

      endTime

    )

    timeRef.current = nextTime

    setCurrentTime(nextTime)

  }, [ready, startTime, endTime])


  const play = useCallback(() => {

    if (!ready) {
      return
    }

    if (
      direction > 0 &&
      timeRef.current >= endTime
    ) {

      seek(startTime)

    } else if (
      direction < 0 &&
      timeRef.current <= startTime
    ) {

      seek(endTime)

    }

    setIsPlaying(true)

  }, [
    ready,
    direction,
    startTime,
    endTime,
    seek
  ])


  const pause = useCallback(() => {

    setIsPlaying(false)

  }, [])


  const togglePlay = useCallback(() => {

    if (isPlaying) {

      pause()

    } else {

      play()

    }

  }, [isPlaying, pause, play])


  const jumpToStart = useCallback(() => {

    pause()

    seek(startTime)

  }, [pause, seek, startTime])


  const jumpToEnd = useCallback(() => {

    pause()

    seek(endTime)

  }, [pause, seek, endTime])


  const jumpToClosest = useCallback(() => {

    pause()

    seek(closestTime)

  }, [pause, seek, closestTime])


  const stepForward = useCallback(
    (seconds = 300) => {

      if (!ready) {
        return
      }

      pause()

      seek(

        timeRef.current +
        secondsToJulianDays(seconds)

      )

    },
    [ready, pause, seek]
  )


  const stepBackward = useCallback(
    (seconds = 300) => {

      if (!ready) {
        return
      }

      pause()

      seek(

        timeRef.current -
        secondsToJulianDays(seconds)

      )

    },
    [ready, pause, seek]
  )


  const changeSpeed = useCallback((speed) => {

    const value = Number(speed)

    if (PLAYBACK_SPEEDS.includes(value)) {

      setPlaybackSpeed(value)

    }

  }, [])


  const reverseDirection = useCallback(() => {

    setDirection(previous => -previous)

  }, [])


  const progress = ready

    ? getSimulationProgress(
        currentTime,
        startTime,
        endTime
      )

    : 0


  return {

    ready,

    currentTime,

    formattedTime:
      ready ? formatTdb(currentTime) : '',

    progress,

    isPlaying,

    playbackSpeed,

    direction,

    play,

    pause,

    togglePlay,

    seek,

    jumpToStart,

    jumpToEnd,

    jumpToClosest,

    stepForward,

    stepBackward,

    changeSpeed,

    reverseDirection

  }

}
