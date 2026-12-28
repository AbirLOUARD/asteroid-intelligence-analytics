import React, { useEffect, useRef, useState } from 'react'
import './flybys.css'

const pinned = [
  {
    id: 'apophis',
    name: 'Apophis',
    des: '99942',
    full: '99942 Apophis (2004 MN4)',
    date: '2029-04-13',
    km: 38014,
  },
  {
    id: 'duende',
    name: 'Duende',
    des: '367943',
    full: '367943 Duende (2012 DA14)',
    date: '2013-02-15',
    km: 34055,
  },
  {
    id: 'bu',
    name: '2023 BU',
    des: '2023 BU',
    full: '2023 BU',
    date: '2023-01-27',
    km: 9983,
  },
]
export function useCatalog() {
  const [catalog, set] = useState({ items: pinned, asOf: '2026-12-28' })
  useEffect(() => {
    const abort = new AbortController()
    fetch(import.meta.env.BASE_URL + 'data/flybys.json', {
      signal: abort.signal,
      cache: 'no-cache',
    })
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d.items))
          set({ ...d, items: [...pinned, ...d.items] })
      })
      .catch(() => {
        if (!abort.signal.aborted) set((c) => ({ ...c, offline: true }))
      })
    return () => abort.abort()
  }, [])
  return catalog
}

export function unpack(data, item) {
  if (data.id !== item.id) throw Error('Unexpected encounter')
  const states = data.rows.map(([jd, x, y, z, vx, vy, vz], i) => {
    const d = Math.hypot(x, y, z),
      v = Math.hypot(vx, vy, vz),
      radial = (x * vx + y * vy + z * vz) / d
    return {
      asteroid_name: item.full,
      asteroid_id: Number(item.id.split('-')[0]),
      asteroid_designation: item.des,
      mission: item.id,
      reference_frame: 'ICRF',
      center_body: 'Earth',
      time_scale: 'TDB',
      orbital_solution: data.solution,
      orbital_class: item.orbit,
      best_available_diameter_km: item.diameter,
      julian_date_tdb: jd,
      trajectory_at_tdb: new Date(Math.round((jd - 2440587.5) * 86400) * 1000)
        .toISOString()
        .slice(0, -1),
      x_km: x,
      y_km: y,
      z_km: z,
      vx_km_s: vx,
      vy_km_s: vy,
      vz_km_s: vz,
      distance_km: d,
      altitude_km: d - 6371,
      distance_ld: d / 384400,
      velocity_km_s: v,
      velocity_km_h: v * 3600,
      radial_velocity_km_s: radial,
      movement_phase: radial < 0 ? 'approaching' : 'receding',
      position_sequence: i + 1,
      is_closest_sample: false,
    }
  })
  if (states.length)
    states.reduce((a, b) =>
      a.distance_km <= b.distance_km ? a : b,
    ).is_closest_sample = true
  return states
}
const filters = [
  'All',
  'Featured',
  'Historical',
  'Upcoming',
  'Closest',
  'Fastest',
  'Largest',
]
export default function Flybys({ catalog, mission, selectMission, clock }) {
  const dialog = useRef(null),
    list = useRef(null)
  const [query, search] = useState(''),
    [filter, set] = useState('All')
  const [reverse, flip] = useState(false)
  const field =
    filter === 'Fastest' ? 'speed' : filter === 'Largest' ? 'diameter' : 'km'
  const title =
    field === 'km' ? 'Distance' : field === 'speed' ? 'Speed' : 'Diameter'
  const desc = (field !== 'km') !== reverse
  const action =
    'Sort by ' + title.toLowerCase() + (desc ? ' ascending' : ' descending')
  const rows = catalog.items
    .filter((r) => {
      const match = (r.full + ' ' + r.des + ' ' + r.date)
        .toLowerCase()
        .includes(query.trim().toLowerCase())
      return (
        match &&
        (filter === 'All' ||
          (filter === 'Featured'
            ? !r.rank
            : filter === 'Historical'
              ? r.date <= catalog.asOf
              : filter === 'Upcoming'
                ? r.date > catalog.asOf
                : !!r.rank?.[filter]))
      )
    })
    .sort(
      (a, b) =>
        (desc ? -1 : 1) * (a[field] - b[field]) || a.date.localeCompare(b.date),
    )
  useEffect(() => {
    list.current.scrollTop = 0
  }, [filter, query, reverse])
  return (
    <>
      <button
        className="hud-pick"
        aria-haspopup="dialog"
        onClick={() => {
          clock.pause()
          dialog.current.showModal()
          dialog.current.querySelector('input').focus()
        }}
      >
        Flybys · {catalog.items.length}
        <i />
      </button>
      <dialog
        ref={dialog}
        className="flyby-panel"
        aria-label="Select encounter"
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="flyby-body">
          <div className="flyby-heading">
            <svg
              width="31"
              height="31"
              viewBox="0 0 32 32"
              fill="none"
              stroke="currentColor"
              aria-hidden="true"
            >
              <circle cx="16" cy="16" r="11" strokeDasharray="14 3.28" />
              <circle cx="16" cy="16" r="6" />
              <path d="M16 0v9m0 14v9M0 16h9m14 0h9" />
              <circle cx="16" cy="16" r="2" fill="currentColor" />
            </svg>
            Select encounter
            <button aria-label="Close" onClick={() => dialog.current.close()}>
              ×
            </button>
          </div>
          <input
            type="search"
            placeholder="Name, designation or year"
            aria-label="Search flybys"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
          <div className="flyby-filters">
            {filters.map((f) => (
              <button
                key={f}
                aria-pressed={filter === f}
                onClick={() => {
                  set(f)
                  flip(false)
                }}
              >
                {f}
              </button>
            ))}
          </div>
          <div className="flyby-toolbar">
            <span aria-live="polite">{rows.length} results</span>
            <button
              className="order"
              onClick={() => flip((v) => !v)}
              aria-label={action}
              title={action}
            >
              {title}
              <svg
                aria-hidden="true"
                width="20"
                height="20"
                viewBox="0 0 20 20"
                stroke="currentColor"
                strokeWidth="1.6"
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path
                  d={desc ? 'M2 5h9M2 10h6M2 15h3' : 'M2 5h3M2 10h6M2 15h9'}
                />
                <path
                  d={desc ? 'M15 3v14m-3-3 3 3 3-3' : 'M15 17V3m-3 3 3-3 3 3'}
                />
              </svg>
            </button>
          </div>
          <div ref={list} className="flyby-list">
            {!rows.length && <p>No matches. Try another year or filter.</p>}
            {rows.map((r) => (
              <button
                className="flyby-choice"
                key={r.id}
                aria-pressed={r.id === mission}
                onClick={() => {
                  dialog.current.close()
                  selectMission(r.id)
                }}
              >
                <span>
                  {r.name}
                  <em>{r.date}</em>
                </span>
                <span>
                  {filter === 'Fastest'
                    ? r.speed + ' km/s'
                    : filter === 'Largest'
                      ? r.diameter + ' km'
                      : r.km.toLocaleString('en-US') + ' km'}
                  <em>
                    {filter === 'Fastest'
                      ? 'Relative speed'
                      : filter === 'Largest'
                        ? 'Diameter'
                        : 'From Earth’s center'}
                  </em>
                </span>
              </button>
            ))}
          </div>
          <div className="flyby-note">
            {catalog.offline
              ? 'Offline catalog'
              : 'NASA / JPL · ' + catalog.asOf}{' '}
            · TDB · 5 min
          </div>
        </div>
      </dialog>
    </>
  )
}
