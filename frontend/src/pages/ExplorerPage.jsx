
import { useState } from 'react'

import SpaceScene
  from '../components/space/SpaceScene'

import TrajectoryScene
  from '../components/space/TrajectoryScene'


export default function ExplorerPage() {

  const [mode, setMode] = useState('encounter')


  return (

    <section className="explorer-page">

      <div className="explorer-toolbar">

        <div className="explorer-heading">

          <span className="eyebrow">
            INTERACTIVE SPACE EXPLORER
          </span>

          <h1>
            {mode === 'encounter'
              ? 'Asteroid Encounter'
              : 'Earth Observatory'}
          </h1>

        </div>

        <div className="mode-switch">

          <button
            className={
              mode === 'encounter' ? 'selected' : ''
            }
            onClick={() => setMode('encounter')}
          >
            Encounter Simulation
          </button>

          <button
            className={
              mode === 'live' ? 'selected' : ''
            }
            onClick={() => setMode('live')}
          >
            Live Earth
          </button>

        </div>

      </div>


      <div className="explorer-viewport">

        {mode === 'encounter'
          ? <TrajectoryScene />
          : <SpaceScene />
        }

        {mode === 'encounter' && (

          <div className="trajectory-legend">

            <div>
              <span className="legend-line approaching" />
              Approaching Earth
            </div>

            <div>
              <span className="legend-line receding" />
              Receding from Earth
            </div>

            <small>
              Distances to scale · Asteroid enlarged
            </small>

          </div>

        )}

      </div>

    </section>

  )

}
