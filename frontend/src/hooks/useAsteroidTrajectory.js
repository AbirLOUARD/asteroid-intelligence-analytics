
import { useEffect, useMemo, useState } from 'react'

import { icrfToScene } from '../utils/coordinates'


export default function useAsteroidTrajectory(
  asteroidId = 20099942
) {

  const [records, setRecords] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {

    const controller = new AbortController()

    async function loadTrajectory() {

      try {

        setLoading(true)
        setError(null)

        const url =
          `${import.meta.env.BASE_URL}data/asteroid_trajectories.json`

        const response = await fetch(url, {
          signal: controller.signal
        })

        if (!response.ok) {
          throw new Error(
            `Trajectory request failed: ${response.status}`
          )
        }

        const data = await response.json()

        if (!Array.isArray(data)) {
          throw new Error('Invalid trajectory dataset')
        }

        const filtered = data
          .filter(row => row.asteroid_id === asteroidId)
          .sort(
            (a, b) =>
              a.julian_date_tdb - b.julian_date_tdb
          )

        if (filtered.length < 2) {
          throw new Error('Insufficient trajectory positions')
        }

        for (const row of filtered) {

          const fields = [
            'x_km',
            'y_km',
            'z_km',
            'julian_date_tdb',
            'distance_km',
            'velocity_km_s'
          ]

          for (const field of fields) {

            if (!Number.isFinite(row[field])) {
              throw new Error(
                `Invalid trajectory field: ${field}`
              )
            }

          }

          if (
            row.reference_frame !== 'ICRF' ||
            row.center_body !== 'Earth' ||
            row.time_scale !== 'TDB'
          ) {
            throw new Error('Invalid reference metadata')
          }

        }

        for (let i = 1; i < filtered.length; i++) {

          if (
            filtered[i].julian_date_tdb <=
            filtered[i - 1].julian_date_tdb
          ) {
            throw new Error('Invalid trajectory chronology')
          }

        }

        const closestSamples = filtered.filter(
          row => row.is_closest_sample === true
        )

        if (closestSamples.length !== 1) {
          throw new Error('Invalid closest sample count')
        }

        if (!controller.signal.aborted) {
          setRecords(filtered)
        }

      } catch (err) {

        if (!controller.signal.aborted) {
          setError(err.message)
          setRecords([])
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      }

    }

    loadTrajectory()

    return () => controller.abort()

  }, [asteroidId])


  const positions = useMemo(() => {

    return records.map(row => ({
      ...row,

      position: icrfToScene(
        row.x_km,
        row.y_km,
        row.z_km
      )
    }))

  }, [records])


  const closestSample = useMemo(() => {

    return positions.find(
      row => row.is_closest_sample === true
    ) ?? null

  }, [positions])


  return {
    positions,
    closestSample,
    loading,
    error
  }

}
