import { useState, useEffect, useMemo } from 'react'
import { getSunDirection } from '../utils/astronomy'

export default function useSolarClock() {

  const [date, setDate] = useState(() => new Date())

  useEffect(() => {

    const timer = setInterval(() => {
      setDate(new Date())
    }, 1000)

    return () => clearInterval(timer)

  }, [])

  const sunDirection = useMemo(
    () => getSunDirection(date),
    [date]
  )

  return {
    date,
    sunDirection
  }
}