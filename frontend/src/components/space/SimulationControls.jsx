
import {
  PLAYBACK_SPEEDS,
  SECONDS_PER_DAY
} from '../../utils/simulationTime.js'

import './SimulationControls.css'


export default function SimulationControls({
  clock,
  startTime,
  endTime,
  closestTime,
  sample
}) {

  if (!clock.ready || !sample) {
    return null
  }

  const durationSeconds =
    (endTime - startTime) * SECONDS_PER_DAY

  const elapsedSeconds =
    (clock.currentTime - startTime)
    * SECONDS_PER_DAY

  const closestProgress =
    (closestTime - startTime)
    / (endTime - startTime) * 100


  const formatNumber = (value, decimals = 0) => {

    return value.toLocaleString('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    })

  }


  return (

    <section className="simulation-panel">

      <div className="simulation-header">

        <div>

          <div className="simulation-eyebrow">
            ASTEROID ENCOUNTER SIMULATION
          </div>

          <h2>99942 Apophis</h2>

        </div>

        <span className="simulation-status">

          {clock.isPlaying
            ? 'PLAYING'
            : 'PAUSED'}

        </span>

      </div>


      <div className="simulation-metrics">

        <div className="simulation-metric">

          <span>Geocentric distance</span>

          <strong>
            {formatNumber(sample.distance_km)}
          </strong>

          <small>km</small>

        </div>


        <div className="simulation-metric">

          <span>Altitude</span>

          <strong>
            {formatNumber(sample.altitude_km)}
          </strong>

          <small>km above mean Earth radius</small>

        </div>


        <div className="simulation-metric">

          <span>Relative velocity</span>

          <strong>
            {formatNumber(sample.velocity_km_s, 3)}
          </strong>

          <small>km/s</small>

        </div>


        <div className="simulation-metric">

          <span>Lunar distance</span>

          <strong>
            {formatNumber(sample.distance_ld, 4)}
          </strong>

          <small>LD</small>

        </div>

      </div>


      <div className="simulation-date">

        {clock.formattedTime}

      </div>


      <div className="simulation-phase">

        <span
          className={
            `phase-${sample.movement_phase}`
          }
        >
          {sample.movement_phase
            .replaceAll('_', ' ')
            .toUpperCase()}
        </span>

        <span>
          {sample.is_interpolated
            ? 'Interpolated state'
            : 'Horizons sample'}
        </span>

      </div>


      <div className="simulation-timeline">

        <div
          className="closest-marker"
          style={{
            left: `${closestProgress}%`
          }}
          title="Closest sampled approach"
        />

        <input

          type="range"

          aria-label="Simulation time"

          min={0}

          max={durationSeconds}

          step={1}

          value={Math.round(elapsedSeconds)}

          onChange={event => {

            clock.pause()

            clock.seek(

              startTime +

              Number(event.target.value)
              / SECONDS_PER_DAY

            )

          }}

        />

      </div>


      <div className="simulation-timeline-labels">

        <span>12 Apr 2029</span>

        <span>15 Apr 2029</span>

      </div>


      <div className="simulation-actions">

        <button
          onClick={clock.jumpToStart}
          title="Jump to start"
        >
          |◀
        </button>

        <button
          onClick={() => clock.stepBackward()}
          title="Back five minutes"
        >
          −5m
        </button>

        <button
          className="play-button"
          onClick={clock.togglePlay}
        >
          {clock.isPlaying ? 'Pause' : 'Play'}
        </button>

        <button
          onClick={() => clock.stepForward()}
          title="Forward five minutes"
        >
          +5m
        </button>

        <button
          onClick={clock.jumpToEnd}
          title="Jump to end"
        >
          ▶|
        </button>

        <button
          onClick={clock.reverseDirection}
          title="Reverse playback direction"
        >
          {clock.direction === 1
            ? 'Forward →'
            : '← Reverse'}
        </button>

        <select

          aria-label="Playback speed"

          value={clock.playbackSpeed}

          onChange={event =>
            clock.changeSpeed(event.target.value)
          }

        >

          {PLAYBACK_SPEEDS.map(speed => (

            <option
              key={speed}
              value={speed}
            >
              {speed.toLocaleString('en-US')}×
            </option>

          ))}

        </select>

      </div>


      <button

        className="closest-button"

        onClick={clock.jumpToClosest}

      >

        Jump to closest sampled approach

      </button>


      <div className="simulation-footer">

        NASA/JPL Horizons · {sample.orbital_solution}
        {' · '}ICRF · TDB

      </div>

    </section>

  )

}
