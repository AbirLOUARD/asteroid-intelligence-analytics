import HudSelect from './HudSelect.jsx'
import Globe from './Globe.jsx'
import React, { useEffect, useState } from 'react'
import './analytics.css'
const explanations = {
  PHA: [
    'Potentially Hazardous Asteroid',
    'An asteroid whose orbit can come close to Earth’s orbit and whose brightness meets NASA’s size screening criterion. This classification does not predict an impact. A PHA flyby can also count under “Within 1 LD”.',
  ],
  LD: [
    'Lunar distance',
    'One LD is the average distance from Earth’s center to the Moon’s center, about 384,400 km. “Within 1 LD” counts flybys closer than that distance.',
  ],
  Data: [
    'Reading the charts',
    'Select a year on the curve or dial. Longer spokes mean more flybys. Each pass counts separately, even for the same asteroid. The latest year may be incomplete.',
  ],
}
function Help({ term }) {
  const id = React.useId()
  const anchor = React.useRef(null)
  const [title, body] = explanations[term]
  useEffect(() => {
    const panel = document.getElementById(id)
    const place = () => {
      if (!panel.matches(':popover-open')) return
      const rect = anchor.current.getBoundingClientRect()
      const w = panel.offsetWidth,
        h = panel.offsetHeight
      const clamp = (v, max) => Math.max(12, Math.min(v, max - 12))
      panel.style.left =
        clamp(rect.left - 12, document.documentElement.clientWidth - w) + 'px'
      panel.style.top =
        clamp(
          rect.bottom + h + 20 < innerHeight
            ? rect.bottom + 8
            : rect.top - h - 8,
          innerHeight - h,
        ) + 'px'
    }
    panel.addEventListener('toggle', place)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      panel.removeEventListener('toggle', place)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [id])
  return (
    <>
      <button
        ref={anchor}
        className="define"
        popoverTarget={id}
        aria-label={'Explain ' + term}
      >
        {term === 'Data' ? 'Data notes' : term}
      </button>
      <span
        id={id}
        popover="auto"
        role="dialog"
        aria-label={title}
        className="definition"
      >
        <button
          aria-label="Close"
          popoverTarget={id}
          popoverTargetAction="hide"
        >
          ×
        </button>
        <b>{title}</b>
        {body}
        {term === 'PHA' && (
          <a
            href="https://cneos.jpl.nasa.gov/about/neo_groups.html"
            target="_blank"
            rel="noreferrer"
          >
            NASA / JPL ↗
          </a>
        )}
        {term === 'Data' && (
          <a href={url} download>
            NASA / JPL · Download JSON ↓
          </a>
        )}
      </span>
    </>
  )
}
function MetricName({ label }) {
  if (label === 'PHA flybys')
    return (
      <span>
        <Help term="PHA" /> flybys
      </span>
    )
  if (label === 'Within 1 LD')
    return (
      <span>
        Within 1 <Help term="LD" />
      </span>
    )
  return <span>{label}</span>
}

const metrics = [
  ['total_approaches', 'All approaches', 'Recorded Earth flybys'],
  ['approaches_within_one_ld', 'Within 1 LD', 'Within one lunar distance'],
  ['pha_approaches', 'PHA flybys', 'Flybys by potentially hazardous asteroids'],
]
const number = (n) => n.toLocaleString('en-US')
const share = (n, total) => (total ? ((n * 100) / total).toFixed(1) + '%' : '—')
const url = import.meta.env.BASE_URL + 'data/annual_approaches.json'
function validate(rows) {
  if (!Array.isArray(rows) || !rows.length)
    throw Error('No annual records found.')
  const seen = new Set()
  for (const row of rows) {
    for (const key of [
      'year',
      'unique_asteroids',
      ...metrics.map((m) => m[0]),
    ]) {
      if (!Number.isSafeInteger(row[key]) || row[key] < 0)
        throw Error('Invalid annual value for ' + key)
      if (key !== 'year' && row[key] > row.total_approaches)
        throw Error('Inconsistent counts for ' + row.year)
    }
    if (seen.has(row.year)) throw Error('Duplicate year ' + row.year)
    seen.add(row.year)
  }
  return rows.sort((a, b) => a.year - b.year)
}
const xy = (a, r) => [
  220 + r * Math.sin((a * Math.PI) / 180),
  220 - r * Math.cos((a * Math.PI) / 180),
]
function Dial({ active, rows, focus, pick, field, max }) {
  const [run, toggle] = useState(
    () => !matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const step = 300 / rows.length
  return (
    <div className="dial">
      <Globe running={active && run} />
      <svg
        viewBox="0 0 440 440"
        aria-label="Annual counts, clockwise from bottom left"
      >
        <g fill="none" stroke="#80e7e5">
          {[101, 110, 121, 151, 181, 202].map((r, i) => (
            <circle
              key={r}
              cx="220"
              cy="220"
              r={r}
              opacity={i === 2 ? 0.58 : 0.2}
              strokeDasharray={i === 1 ? '1 4' : i === 5 ? '2 7' : 'none'}
            />
          ))}
          {[0, 30, 60, 90, 120, 150].map((a) => (
            <ellipse
              key={a}
              cx="220"
              cy="220"
              rx="99"
              ry="36"
              opacity=".13"
              transform={'rotate(' + a + ' 220 220)'}
            />
          ))}
          <ellipse
            cx="220"
            cy="220"
            rx="116"
            ry="37"
            transform="rotate(-24 220 220)"
            opacity=".6"
          />
        </g>
        {rows.map((r, i) => {
          const a = -150 + step * (i + 0.5),
            v = 121 + (60 * r[field]) / max
          const [x, y] = xy(a, 121),
            [u, w] = xy(a, v),
            [tx, ty] = xy(a, 199)
          const selected = focus.year === r.year
          const pt = (deg, d) => xy(deg, d).join(',')
          const sector =
            'M' +
            pt(a - step / 2, 115) +
            'L' +
            pt(a - step / 2, 211) +
            'A211 211 0 ' +
            (step > 180 ? 1 : 0) +
            ' 1 ' +
            pt(a + step / 2, 211) +
            'L' +
            pt(a + step / 2, 115) +
            'A115 115 0 ' +
            (step > 180 ? 1 : 0) +
            ' 0 ' +
            pt(a - step / 2, 115) +
            'Z'
          return (
            <g
              key={r.year}
              className={selected ? 'active' : ''}
              role="button"
              tabIndex="0"
              aria-label={r.year + ' · ' + number(r[field])}
              aria-pressed={selected}
              onPointerEnter={() => pick(r.year)}
              onFocus={() => pick(r.year)}
              onClick={() => pick(r.year)}
              onKeyDown={(e) => {
                if (['Enter', ' '].includes(e.key)) {
                  e.preventDefault()
                  pick(r.year)
                }
              }}
            >
              <path d={sector} fill="transparent" />
              <line
                x1={x}
                y1={y}
                x2={u}
                y2={w}
                stroke="currentColor"
                strokeWidth={Math.min(11, step * 0.76)}
              />
              <circle cx={u} cy={w} r={selected ? 5 : 2} fill="currentColor" />
              {(selected || i % Math.ceil(rows.length / 9) === 0) && (
                <text x={tx} y={ty + 4} textAnchor="middle" fill="currentColor">
                  {r.year}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <button
        className="spin"
        aria-label="Rotate globe"
        aria-pressed={run}
        onClick={() => toggle(!run)}
      >
        {run ? 'Ⅱ' : '▷'}　GLOBE
      </button>
    </div>
  )
}
function Trend({ rows, field, focus, pick, max, data }) {
  const [changes, mode] = useState(false)
  const diffs = rows.map((r) => {
    const prior = data.find((d) => d.year === r.year - 1)
    return prior ? r[field] - prior[field] : null
  })
  const limit = Math.max(1, ...diffs.map(Math.abs))
  const signed = (d) => (d == null ? 'N/A' : (d > 0 ? '+' : '') + number(d))

  const [mean, setMean] = useState(true)
  const x = (i) =>
    rows.length === 1 ? 500 : 10 + (980 * i) / (rows.length - 1)
  const y = (v) => 110 - (100 * v) / max
  const line = rows.map((r, i) => x(i) + ',' + y(r[field])).join(' ')
  const avg = rows.flatMap((r, i) =>
    i >= 2 && r.year - rows[i - 2].year === 2
      ? [
          x(i) +
            ',' +
            y((r[field] + rows[i - 1][field] + rows[i - 2][field]) / 3),
        ]
      : [],
  )
  const n = rows.indexOf(focus)
  return (
    <section className="trend">
      <div className="row">
        <small className="trend-title">
          <span>03　/</span>
          <HudSelect
            aria-label="Trend mode"
            value={changes ? 'change' : 'volume'}
            onChange={(e) => mode(e.target.value === 'change')}
          >
            <option value="volume">Annual trend</option>
            <option value="change">Annual change</option>
          </HudSelect>
        </small>
        {changes ? (
          <span>
            {focus.year} · {signed(diffs[n])} vs prior year
          </span>
        ) : avg.length ? (
          <label>
            <input
              type="checkbox"
              checked={mean}
              onChange={() => setMean(!mean)}
            />{' '}
            3-year trailing mean
          </label>
        ) : null}
      </div>
      {changes ? (
        <div className="graph changes">
          <span className="scale">+{limit}</span>
          <span className="zero">−{limit}</span>
          {rows.map((r, i) => (
            <button
              key={r.year}
              style={{
                left: x(i) / 10 + '%',
                width: Math.min(7, 98 / Math.max(1, rows.length - 1)) + '%',
              }}
              aria-label={r.year + ' change ' + signed(diffs[i])}
              onMouseEnter={() => pick(r.year)}
              onClick={() => pick(r.year)}
              onFocus={() => pick(r.year)}
              aria-pressed={r.year === focus.year}
            >
              {diffs[i] !== null && (
                <i
                  style={{
                    top: 50 - (Math.max(0, diffs[i]) * 42) / limit + '%',
                    height: (Math.abs(diffs[i]) * 42) / limit + '%',
                    background: diffs[i] < 0 ? '#b4a9ff' : 'var(--mint)',
                  }}
                />
              )}
              {i % Math.ceil(rows.length / 6) === 0 && <span>{r.year}</span>}
            </button>
          ))}
        </div>
      ) : (
        <div className="graph">
          <svg viewBox="0 0 1000 118" preserveAspectRatio="none">
            <defs>
              <linearGradient id="area" x2="0" y2="1">
                <stop stopColor="#69ffe2" stopOpacity=".4" />
                <stop offset="1" stopColor="#47e5fd" stopOpacity=".01" />
              </linearGradient>
            </defs>
            {[10, 60, 110].map((v) => (
              <path
                key={v}
                d={'M0 ' + v + 'H1000'}
                stroke="#86d6dc38"
                strokeDasharray="3 4"
              />
            ))}
            <polygon
              points={'10,110 ' + line + ' ' + x(rows.length - 1) + ',110'}
              fill="url(#area)"
            />
            <polyline
              points={line}
              stroke="#77ffe4"
              strokeWidth="2"
              fill="none"
            />
            {mean && avg.length > 0 && (
              <polyline
                points={avg.join(' ')}
                stroke="#b2b4ff"
                strokeDasharray="6 4"
                strokeWidth="2"
                fill="none"
              />
            )}
            <line
              x1={x(n)}
              x2={x(n)}
              y1="0"
              y2="110"
              stroke="white"
              strokeDasharray="2 3"
            />
          </svg>
          <span className="scale">{number(max)}</span>
          <span className="zero">0</span>
          {rows.map((r, i) => (
            <button
              key={r.year}
              style={{
                left: x(i) / 10 + '%',
                width: Math.min(7, 98 / Math.max(1, rows.length - 1)) + '%',
              }}
              aria-label={'Inspect ' + r.year}
              onMouseEnter={() => pick(r.year)}
              onClick={() => pick(r.year)}
              onFocus={() => pick(r.year)}
              aria-pressed={r.year === focus.year}
            >
              <i style={{ top: y(r[field]) / 1.18 + '%' }} />
              {i % Math.ceil(rows.length / 6) === 0 && <span>{r.year}</span>}
            </button>
          ))}
        </div>
      )}
    </section>
  )
}
function Board({ data, active }) {
  const [from, start] = useState(data[0].year),
    [to, end] = useState(data.at(-1).year)
  const [year, pick] = useState(to),
    [index, choose] = useState(0)
  const [base, compare] = useState('previous')
  const rows = data.filter((r) => r.year >= from && r.year <= to)
  const [key, title] = metrics[index]
  const focus = rows.find((r) => r.year === year) ?? rows.at(-1)
  const other = data.find(
    (r) => r.year === (base === 'previous' ? focus.year - 1 : Number(base)),
  )
  const total = (k) => rows.reduce((s, r) => s + r[k], 0)
  const peak = rows.reduce((a, b) => (a[key] > b[key] ? a : b))
  const unit = 10 ** Math.floor(Math.log10(Math.max(1, peak[key])))
  const max = Math.max(2, (Math.ceil((2 * peak[key]) / unit) * unit) / 2)
  const diff = other ? focus[key] - other[key] : null
  const inc = other?.[key] ? ((diff / other[key]) * 100).toFixed(1) : null
  const options = data.map((r) => <option key={r.year}>{r.year}</option>)
  return (
    <>
      <div className="title row">
        <div>
          <small>Earth　/　Annual records</small>
          <h1>Earth flybys</h1>
        </div>
        <div className="years">
          <HudSelect
            aria-label="From"
            value={from}
            onChange={(e) => {
              start(+e.target.value)
              pick(to)
            }}
          >
            {data
              .filter((r) => r.year <= to)
              .map((r) => (
                <option key={r.year}>{r.year}</option>
              ))}
          </HudSelect>{' '}
          ─
          <HudSelect
            aria-label="To"
            value={to}
            onChange={(e) => {
              end(+e.target.value)
              pick(+e.target.value)
            }}
          >
            {data
              .filter((r) => r.year >= from)
              .map((r) => (
                <option key={r.year}>{r.year}</option>
              ))}
          </HudSelect>
          <button
            onClick={() => {
              start(data[0].year)
              end(data.at(-1).year)
              pick(data.at(-1).year)
              compare('previous')
            }}
          >
            ↺ Reset
          </button>
        </div>
      </div>
      <div className="deck">
        <div className="metrics">
          <small>01　/　Select signal</small>
          {metrics.map(([k, label], i) => {
            const top = Math.max(1, ...rows.map((r) => r[k]))
            return (
              <div key={k} className="metric-card" data-selected={index === i}>
                <button
                  className="choose-signal"
                  aria-label={label + ' · ' + number(total(k))}
                  aria-pressed={index === i}
                  onClick={() => choose(i)}
                />
                <MetricName label={label} />
                <div className="row">
                  <strong>{number(total(k))}</strong>
                  <svg viewBox="0 0 110 42">
                    <polyline
                      points={rows
                        .map((r, j) =>
                          [
                            (j * 106) / Math.max(rows.length - 1, 1) + 2,
                            40 - (r[k] / top) * 36,
                          ].join(','),
                        )
                        .join(' ')}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    />
                  </svg>
                </div>
                <em>
                  {i
                    ? share(total(k), total('total_approaches')) +
                      ' of all flybys'
                    : rows.length + ' annual records'}
                </em>
              </div>
            )
          })}
        </div>
        <div className="instrument">
          <Dial active={active} {...{ rows, focus, pick, field: key, max }} />
          <div className="caption">
            {title} · Peak {peak.year} / {number(peak[key])}
          </div>
        </div>
        <section className="compare">
          <small>02　/　Year comparison</small>
          <div className="row">
            <HudSelect
              aria-label="Focus year"
              value={focus.year}
              onChange={(e) => pick(+e.target.value)}
            >
              {rows.map((r) => (
                <option key={r.year}>{r.year}</option>
              ))}
            </HudSelect>
            vs{' '}
            <HudSelect
              aria-label="Baseline year"
              value={base}
              onChange={(e) => compare(e.target.value)}
            >
              <option value="previous">Prior year</option>
              {options}
            </HudSelect>
          </div>
          <div className="signal">
            <strong>{number(focus[key])}</strong> <MetricName label={title} />
          </div>
          <div className="delta">
            {other
              ? (diff > 0 ? '+' : '') +
                number(diff) +
                ' flybys' +
                (inc !== null
                  ? '  /  ' + (diff > 0 ? '+' : '') + inc + '%'
                  : '') +
                ' vs ' +
                other.year
              : 'No prior year in export'}
          </div>
          {[[...metrics[1]], [...metrics[2]]].map(([k, label]) => {
            const pct = (r) =>
              r?.total_approaches ? (100 * r[k]) / r.total_approaches : 0
            return (
              <div className="pair" key={k}>
                <div className="row">
                  <MetricName label={label} />
                  <b>{share(focus[k], focus.total_approaches)}</b>
                </div>
                <div className="meter">
                  <i style={{ width: pct(focus) + '%' }} />
                </div>
                {other && (
                  <div className="meter ref">
                    <i style={{ width: pct(other) + '%' }} />
                  </div>
                )}
                {other && (
                  <em>
                    {other.year} · {share(other[k], other.total_approaches)}
                  </em>
                )}
              </div>
            )
          })}
          <div className="row distinct">
            Distinct asteroids <b>{number(focus.unique_asteroids)}</b>
          </div>
        </section>
      </div>
      <Trend {...{ data, rows, field: key, focus, pick, max }} />
      <div className="data-notes">
        <Help term="Data" />
      </div>
    </>
  )
}
export default function Analytics({ active = true }) {
  const [data, setData] = useState(null)
  const [error, fail] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    fetch(url, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error('HTTP ' + r.status)
        return r.json()
      })
      .then(validate)
      .then(setData)
      .catch((e) => {
        if (!controller.signal.aborted) fail(e.message)
      })
    return () => controller.abort()
  }, [])
  return (
    <main className="analytics">
      <div className="dashboard">
        {error ? (
          <p role="alert">
            Cannot read annual_approaches.json · {error}{' '}
            <button onClick={() => location.reload()}>Retry</button>
          </p>
        ) : data ? (
          <Board active={active} data={data} />
        ) : (
          <p>Loading annual data…</p>
        )}
      </div>
    </main>
  )
}
