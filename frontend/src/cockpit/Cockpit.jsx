import Flybys, { useCatalog, unpack } from './Flybys.jsx'
import HudSelect from './HudSelect.jsx'
import { createRock, spinAt } from './rock.mjs'
import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Html, Line, OrbitControls, Stars } from '@react-three/drei'
import { Vector3 } from 'three'
import Earth from '../components/space/Earth'
import Clouds from '../components/space/Clouds'
import Atmosphere from '../components/space/Atmosphere'
import useAsteroidTrajectory from '../hooks/useAsteroidTrajectory'
import useSimulationClock from '../hooks/useSimulationClock'
import { getAstronomicalState } from '../utils/earthOrientation'
import { interpolateTrajectory } from '../utils/trajectoryInterpolation'
import { PLAYBACK_SPEEDS, SECONDS_PER_DAY } from '../utils/simulationTime'
import './cockpit.css'

const fmt = (v, n = 0) =>
  Number.isFinite(v)
    ? v.toLocaleString('en-US', {
        minimumFractionDigits: n,
        maximumFractionDigits: n,
      })
    : '—'

function Panel({ name, children, group }) {
  const [local, setLocal] = useState(false)
  const open = group ? group.active === name : local
  const toggle = () =>
    group ? group.setActive(open ? null : name) : setLocal(!local)
  return (
    <section className="plate">
      <div>
        <button className="head" aria-expanded={open} onClick={toggle}>
          {name}
          <i className="chevron" />
        </button>
        {open && <div className="contents">{children}</div>}
      </div>
    </section>
  )
}

function Flight({
  sample,
  positions,
  time,
  path,
  marker,
  earthPin,
  view,
  setReleased,
  setView,
}) {
  const { earthOrientation, sunDirection } = useMemo(
    () => getAstronomicalState(time),
    [time],
  )
  const track = useMemo(
    () =>
      positions.map(
        (p) =>
          p.position ?? new Vector3(p.x_km, p.z_km, -p.y_km).divideScalar(6371),
      ),
    [positions],
  )
  const { camera, size } = useThree()
  const controls = useRef()
  const point = sample.position
  const projected = useMemo(() => new Vector3(), [])
  // Follow the midpoint, preserving the viewing angle. Manual zoom releases tracking.
  const previous = useRef(null)
  const offset = useMemo(() => new Vector3(), [])
  const localPoint = useMemo(() => new Vector3(), [])
  const rock = useMemo(createRock, [])
  useEffect(() => () => rock.dispose(), [rock])
  const inspecting = view.mode === 'Object'
  const following = view.mode === 'Follow'
  useFrame(() => {
    const orbit = controls.current
    if (inspecting && orbit) {
      offset.subVectors(camera.position, orbit.target)
      orbit.target.copy(point)
      camera.position.copy(point).add(offset)
      orbit.update()
      camera.updateMatrixWorld()
    }
    if (following && orbit && previous.current !== view) {
      const delta = offset.subVectors(camera.position, orbit.target).normalize()
      orbit.target.copy(point).multiplyScalar(0.5)
      camera.position.copy(orbit.target).add(delta)
      camera.lookAt(orbit.target)
      localPoint
        .copy(orbit.target)
        .applyQuaternion(camera.quaternion.clone().invert())
      const slope = Math.tan((camera.fov * Math.PI) / 360)
      const horizontal =
        ((slope * size.width) / size.height) * (size.width < 760 ? 0.73 : 0.47)
      const vertical = slope * (size.width < 760 ? 0.33 : 0.59)
      const fit = (sign, r) =>
        sign * localPoint.z +
        Math.max(
          (Math.abs(localPoint.x) + r) / horizontal,
          (Math.abs(localPoint.y) + r) / vertical,
        )
      const distance = Math.max(fit(1, 0.38), fit(-1, 1.13), 4)
      camera.position.copy(orbit.target).addScaledVector(delta, distance)
      orbit.update()
      camera.updateMatrixWorld()
    }

    const pin = earthPin.current
    if (pin) {
      const earth = projected.set(0, 0, 0).project(camera)
      const x = ((earth.x + 1) * size.width) / 2,
        y = ((1 - earth.y) * size.height) / 2
      const radius =
        (size.height * camera.projectionMatrix.elements[5]) /
        (2 * Math.max(camera.position.length(), 1))
      pin.hidden =
        ![x, y, earth.z].every(Number.isFinite) ||
        Math.abs(earth.z) > 1 ||
        Math.abs(earth.x) > 1 ||
        Math.abs(earth.y) > 1
      pin.classList.toggle('distant', radius < 12)
      const left = x > size.width * 0.52
      const below = y < size.height * 0.38
      pin.classList.toggle('leftward', left)
      pin.classList.toggle('below', below)
      const d = radius < 12 ? 0 : radius
      pin.style.transform =
        'translate(' +
        (x + (left ? -1 : 1) * d * 0.79) +
        'px,' +
        (y + (below ? 1 : -1) * d * 0.62) +
        'px)'
    }
    if (!marker.current) return
    const v = projected.copy(point).project(camera)
    marker.current.classList.toggle('leftward', v.x > 0.03)
    marker.current.classList.toggle('below', v.y > 0.45)
    marker.current.hidden =
      Math.abs(v.z) > 1 || Math.abs(v.x) > 1 || Math.abs(v.y) > 1
    marker.current.style.transform =
      'translate(' +
      ((1 + v.x) * size.width) / 2 +
      'px,' +
      ((1 - v.y) * size.height) / 2 +
      'px)'
  })
  // Use the optical centre for each single-object view.
  React.useLayoutEffect(() => {
    camera.clearViewOffset()
    camera.aspect = size.width / size.height
    camera.updateProjectionMatrix()
  }, [camera, size.width, size.height])
  useEffect(() => {
    const orbit = controls.current
    previous.current = null
    setReleased(false)
    const release = () => {
      previous.current = view
      if (view.mode === 'Follow') setReleased(true)
    }
    const pan = (e) => {
      if (e.button === 2 || e.shiftKey || e.ctrlKey || e.metaKey) release()
    }
    const canvas = orbit.domElement
    canvas.addEventListener('pointerdown', pan, true)
    canvas.addEventListener('wheel', release)
    const touch = (e) => {
      if (e.touches.length > 1) release()
    }
    canvas.addEventListener('touchstart', touch)
    const narrow = size.width < 760
    orbit.target.set(0, 0, 0)
    camera.position
      .set(10, 0, -4)
      .normalize()
      .multiplyScalar(
        view.mode === 'Overview'
          ? Math.max(410, ...track.map((v) => v.length() * 3)) *
              Math.max(1, size.height / size.width)
          : view.mode === 'Earth'
            ? Math.max(3.9, (3.25 * size.height) / size.width)
            : Math.max(narrow ? 22 : 11, (17 * size.height) / size.width),
      )
    if (view.mode === 'Follow' && sample.asteroid_id !== 20099942) {
      const side = new Vector3(-point.z, 0, point.x)
      if (side.length() > 0.001)
        camera.position.copy(side.normalize().multiplyScalar(12))
    }
    if (view.mode === 'Object')
      camera.position
        .set(0.63, 0.2, 0.94)
        .multiplyScalar(Math.max(0.84, (0.65 * size.height) / size.width))
    orbit.update()
    return () => {
      canvas.removeEventListener('pointerdown', pan, true)
      canvas.removeEventListener('wheel', release)
      canvas.removeEventListener('touchstart', touch)
    }
  }, [camera, view, size.width, size.height, setReleased])
  return (
    <>
      <OrbitControls
        ref={controls}
        enablePan={!inspecting}
        enableDamping={false}
        minDistance={inspecting ? 0.4 : 1.15}
        maxDistance={25000}
      />
      <ambientLight intensity={inspecting ? 0.54 : 0.13} />
      <directionalLight position={sunDirection.toArray()} intensity={2.5} />
      {!inspecting && (
        <Suspense
          fallback={
            <Html center>
              <span className="tag">Loading Earth…</span>
            </Html>
          }
        >
          <group
            quaternion={earthOrientation}
            onClick={(e) => {
              e.stopPropagation()
              if (e.delta < 4 && view.mode !== 'Earth')
                setView({ mode: 'Earth' })
            }}
          >
            <Earth sunDirection={sunDirection} />
            <Clouds />
            <Atmosphere sunDirection={sunDirection} />
          </group>
        </Suspense>
      )}
      {path && !inspecting && (
        <Line
          points={track}
          color="#81eedf"
          lineWidth={1.5}
          transparent
          opacity={0.88}
        />
      )}
      <group position={point} rotation={[0.36, 0.2, 0.48]}>
        <mesh
          onClick={(e) => {
            e.stopPropagation()
            if (e.delta < 4 && !inspecting) setView({ mode: 'Object' })
          }}
          geometry={rock}
          rotation={[0, sample.asteroid_id === 20099942 ? spinAt(time) : 0, 0]}
        >
          <meshStandardMaterial vertexColors roughness={0.97} metalness={0} />
        </mesh>
      </group>
    </>
  )
}

function HUD({
  catalog,
  mission,
  name,
  selectMission,
  sample: s,
  closest,
  clock: c,
  start,
  end,
  path,
  setPath,
  labels,
  setLabels,
  view,
  setView,
  frame,
  setFrame,
}) {
  const [active, setActive] = useState('Encounter details')
  const group = { active, setActive }
  const [visible, setVisible] = useState(true)
  const [timeline, setTimeline] = useState(true)
  const duration = Math.round((end - start) * SECONDS_PER_DAY)
  const elapsed = Math.round((c.currentTime - start) * SECONDS_PER_DAY)
  const t = c.formattedTime
  const jump = () => {
    c.pause()
    c.jumpToClosest()
    setView({ mode: 'Follow' })
  }
  return (
    <>
      <button
        className="hud-toggle"
        aria-pressed={visible}
        onClick={() => setVisible(!visible)}
      >
        {visible ? 'Hide HUD' : 'Show HUD'}
      </button>
      <div className="camera-switch" role="group" aria-label="Camera target">
        {['Earth', 'Object', 'Follow'].map((mode) => (
          <button
            key={mode}
            type="button"
            aria-pressed={view.mode === mode}
            onClick={() => setView({ mode })}
          >
            {mode === 'Object' ? name : mode}
          </button>
        ))}
      </div>
      {visible && (
        <>
          <div className="mission">
            <small>
              {mission === 'duende'
                ? '2012 DA14'
                : closest.asteroid_designation}
              　/　EARTH FLYBY
            </small>
            <h1
              style={
                name.length > 8
                  ? {
                      fontSize: 'clamp(17px,2.1vw,34px)',
                      letterSpacing: '.1em',
                    }
                  : undefined
              }
            >
              {name.toUpperCase()}
            </h1>
            <div
              style={{
                pointerEvents: 'auto',
                width: 'max-content',
                marginBottom: 7,
              }}
            >
              <Flybys {...{ catalog, mission, selectMission }} clock={c} />
            </div>
            {view.mode === 'Object' && (
              <div className="rock-note">
                <small>
                  Illustrative model
                  {mission === 'apophis' ? ' · 30.56 h spin' : ''}
                </small>
                <button onClick={() => setView({ mode: 'Follow' })}>
                  ← Follow
                </button>
              </div>
            )}
            <time>{t.slice(0, 10)}</time>
            <Panel name="Trajectory">
              <label>
                <input
                  type="checkbox"
                  checked={path}
                  onChange={() => setPath(!path)}
                />{' '}
                Flight path
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={labels}
                  onChange={() => setLabels(!labels)}
                />{' '}
                Earth & asteroid labels
              </label>
              <p>
                Asteroid enlarged · Drag to rotate. Shift + drag to pan in Earth
                or Follow.
              </p>
              {['Overview'].map((mode) => (
                <button
                  key={mode}
                  aria-pressed={view.mode === mode}
                  onClick={() => setView({ mode })}
                >
                  {mode}
                </button>
              ))}
            </Panel>
          </div>
          <aside>
            <Panel group={group} name="Encounter details">
              <dl>
                {[
                  ['Distance', fmt(s.distance_km) + ' km'],
                  ['Altitude', fmt(s.altitude_km) + ' km'],
                  ['Velocity', fmt(s.velocity_km_s, 3) + ' km/s'],
                  ['Lunar distance', fmt(s.distance_ld, 4) + ' LD'],
                ].map(([key, val]) => (
                  <div key={key}>
                    <dt>{key}</dt>
                    <dd>{val}</dd>
                  </div>
                ))}
              </dl>
              <small>
                {s.movement_phase?.replaceAll('_', ' ')} ·{' '}
                {s.is_interpolated ? 'Interpolated' : 'Sample'}
              </small>
            </Panel>
            <Panel group={group} name="Asteroid profile">
              <button onClick={() => setView({ mode: 'Object' })}>
                Inspect {name}
              </button>
              <p>{closest.asteroid_name}</p>
              <p>
                Diameter{' '}
                {closest.best_available_diameter_km
                  ? fmt(closest.best_available_diameter_km, 3) + ' km'
                  : 'unknown'}{' '}
                · {closest.orbital_class}
              </p>
              <p>NASA/JPL Horizons · {closest.orbital_solution} · ICRF</p>
            </Panel>
            <Panel group={group} name="Closest approach">
              <p>Nearest 5-minute sample</p>
              <p>
                {closest.trajectory_at_tdb?.replace('T', ' ').slice(0, 19)} TDB
              </p>
              <button onClick={jump}>
                Jump to {fmt(closest.distance_km)} km
              </button>
            </Panel>
            <Panel group={group} name="Settings">
              <label>
                <input
                  type="checkbox"
                  checked={frame}
                  onChange={() => setFrame(!frame)}
                />{' '}
                Cockpit frame
              </label>
              <button onClick={c.jumpToStart}>Start</button>
              <button onClick={c.reverseDirection}>
                {c.direction === 1 ? 'Reverse' : 'Forward'}
              </button>
              <button onClick={c.jumpToEnd}>End</button>
            </Panel>
          </aside>
        </>
      )}
      <footer className={'plate ' + (!timeline ? 'mini' : '')}>
        <div>
          <button
            className="play"
            aria-label={c.isPlaying ? 'Pause' : 'Play'}
            onClick={c.togglePlay}
          >
            {c.isPlaying ? 'Ⅱ' : '▷'}
          </button>
          <div className="stamp">
            {t.slice(11)}
            <small>NASA / JPL Horizons</small>
          </div>
          {timeline && (
            <>
              <button onClick={() => c.stepBackward()}>−5m</button>
              <div className="rail">
                <input
                  type="range"
                  aria-label="Simulation time"
                  aria-valuetext={t}
                  min="0"
                  max={duration}
                  step="1"
                  value={elapsed}
                  style={{ '--progress': (100 * elapsed) / duration + '%' }}
                  onChange={(e) => {
                    c.pause()
                    c.seek(start + Number(e.target.value) / SECONDS_PER_DAY)
                  }}
                />
              </div>
              <button onClick={() => c.stepForward()}>+5m</button>
              <HudSelect
                aria-label="Playback speed"
                value={c.playbackSpeed}
                onChange={(e) => c.changeSpeed(e.target.value)}
              >
                {PLAYBACK_SPEEDS.map((v) => (
                  <option key={v} value={v}>
                    {fmt(v)}×
                  </option>
                ))}
              </HudSelect>
              <button onClick={jump} title="Jump to closest sample">
                Closest
              </button>
            </>
          )}
          <button
            aria-expanded={timeline}
            aria-label="Timeline"
            onClick={() => setTimeline(!timeline)}
          >
            <i className="chevron" />
          </button>
        </div>
      </footer>
    </>
  )
}

export default function Cockpit({ active = true }) {
  const [mission, selectMission] = useState('apophis')
  const catalog = useCatalog()
  const item = catalog.items.find((r) => r.id === mission)
  const props = {
    active,
    mission,
    selectMission,
    catalog,
    item,
    name: item.name,
  }
  return mission === 'apophis' ? (
    <Original {...props} />
  ) : (
    <Historical key={mission} {...props} />
  )
}
function Original(props) {
  const data = useAsteroidTrajectory()
  return <Scene {...props} {...data} />
}
function Historical(props) {
  const [data, setData] = useState(null)
  const [error, fail] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    fetch(
      import.meta.env.BASE_URL +
        'data/' +
        (props.item.rank ? 'tracks/' : 'encounter-') +
        props.mission +
        '.json',
      { signal: controller.signal },
    )
      .then((r) => {
        if (!r.ok) throw Error('Missing trajectory')
        return r.json()
      })
      .then((payload) => {
        const rows = props.item.rank ? unpack(payload, props.item) : payload
        if (
          rows.length !== 865 ||
          rows.some((r) => r.mission !== props.mission)
        )
          throw Error('Invalid trajectory')
        const positions = rows.map((r) => ({
          ...r,
          position: new Vector3(r.x_km, r.z_km, -r.y_km).divideScalar(6371),
        }))
        const closestSample = positions.find((r) => r.is_closest_sample)
        if (!closestSample) throw Error('No closest sample')
        setData({ positions, closestSample })
      })
      .catch((e) => {
        if (!controller.signal.aborted) fail(e.message)
      })
    return () => controller.abort()
  }, [props.mission])
  return data ? (
    <Scene {...props} {...data} />
  ) : (
    <main className="ship">
      <div className="message">
        {error || 'Loading ' + props.name + '…'}{' '}
        <button
          style={{ pointerEvents: 'auto' }}
          onClick={() => props.selectMission('apophis')}
        >
          ← Apophis
        </button>
      </div>
    </main>
  )
}
function Scene({
  catalog,
  active,
  mission,
  name,
  selectMission,
  positions,
  closestSample,
  loading,
  error,
}) {
  const start = positions[0]?.julian_date_tdb
  const end = positions.at(-1)?.julian_date_tdb
  const clock = useSimulationClock({
    startTime: start,
    endTime: end,
    closestTime: closestSample?.julian_date_tdb,
  })
  const [path, setPath] = useState(true)
  const marker = useRef(null),
    earthPin = useRef(null)
  const [labels, setLabels] = useState(true)
  const [frame, setFrame] = useState(true)
  const [released, setReleased] = useState(false)
  const [view, setView] = useState({ mode: 'Follow' })
  useEffect(() => {
    if (!active && clock.isPlaying) clock.pause()
  }, [active, clock.isPlaying, clock.pause])
  const initialized = useRef(false)
  useEffect(() => {
    if (clock.ready && closestSample && !initialized.current) {
      initialized.current = true
      clock.pause()
      clock.jumpToClosest()
    }
  }, [clock, closestSample])
  const sample = useMemo(
    () =>
      clock.ready && positions.length > 1 && Number.isFinite(clock.currentTime)
        ? interpolateTrajectory(positions, clock.currentTime)
        : null,
    [clock.ready, clock.currentTime, positions],
  )
  const ready = !loading && !error && sample && closestSample
  return (
    <main className="ship">
      <style>{`
      .ship .camera-switch{position:absolute;z-index:9;top:calc(var(--top) + 2vh);left:50%;transform:translateX(-50%);display:flex;white-space:nowrap;clip-path:polygon(9px 0,100% 0,100% calc(100% - 9px),calc(100% - 9px) 100%,0 100%,0 9px);border:1px solid #639b9f;background:#04121ef2}
      .ship .camera-switch button{font:inherit;font-size: .92em;letter-spacing:.08em;padding:.58em 1.1em}
      .ship .camera-switch button[aria-pressed=true]{color:#06171b;background:#87f9e0;text-shadow:none}
      .ship .camera-switch button:hover{box-shadow:inset 0 -2px #87f9e0}
      @media(max-width:900px){
       .ship .camera-switch{left:5%;transform:none;top:calc(var(--top) + 10px)}
       .ship .camera-switch button{font-size:11px;padding:.7em .66em}
       .console-shell .ship .mission{top:calc(var(--top) + 56px)}
       .console-shell .ship .hud-toggle{right:4%;top:calc(var(--top) + 10px)}
      }
      `}</style>
      <Canvas
        frameloop={active ? 'always' : 'never'}
        gl={{ alpha: true }}
        camera={{ position: [10, 0, -4], fov: 46, near: 0.01, far: 50000 }}
        dpr={[1, 1.6]}
      >
        <Stars
          radius={2200}
          depth={450}
          count={6500}
          factor={30}
          saturation={0}
          fade={false}
          speed={0}
        />
        {ready && (
          <Flight
            {...{
              sample,
              positions,
              path,
              marker,
              earthPin,
              view,
              setReleased,
              setView,
            }}
            time={clock.currentTime}
          />
        )}
      </Canvas>
      {labels && ready && view.mode !== 'Object' && view.mode !== 'Earth' && (
        <>
          <div ref={earthPin} className="earth-pin">
            <button
              className="tag target"
              aria-label="Center Earth"
              onClick={() => setView({ mode: 'Earth' })}
            >
              Earth
            </button>
          </div>
          <div
            ref={marker}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              zIndex: 2,
              pointerEvents: 'none',
            }}
          >
            <button
              type="button"
              className="tag target"
              style={{
                pointerEvents: 'auto',
                background: '#06141de6',
                borderBottom: '1px solid #87f9e0',
              }}
              onClick={() => setView({ mode: 'Object' })}
            >
              {mission === 'apophis' ? '99942 Apophis' : name}
            </button>
          </div>
        </>
      )}
      {frame && <div className="rim" aria-hidden="true" />}
      {ready ? (
        <HUD
          catalog={catalog}
          mission={mission}
          selectMission={selectMission}
          name={name}
          {...{
            sample,
            clock,
            start,
            end,
            path,
            setPath,
            labels,
            setLabels,
            view: released ? { mode: 'Manual' } : view,
            setView,
            frame,
            setFrame,
          }}
          closest={closestSample}
        />
      ) : (
        <div className="message">
          {error
            ? String(error)
            : loading
              ? 'Loading Horizons…'
              : 'Preparing trajectory…'}
        </div>
      )}
    </main>
  )
}
