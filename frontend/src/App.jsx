import React, { lazy, Suspense, useState, useEffect } from 'react'
import './cockpit/cockpit.css'
import './cockpit/analytics.css'
import './cockpit/console.css'
const Explorer = lazy(() => import('./cockpit/Cockpit.jsx'))
const Analytics = lazy(() => import('./cockpit/Analytics.jsx'))
const route = () => (location.hash === '#analytics' ? 'analytics' : 'explorer')

function Navigation({ page }) {
  return (
    <header className="console-nav">
      <a
        className="identity"
        href="#explorer"
        aria-label="Asteroid Intelligence home"
      >
        <svg
          viewBox="0 0 48 40"
          width="42"
          height="36"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <circle cx="24" cy="20" r="13" />
          <ellipse
            cx="24"
            cy="20"
            rx="24"
            ry="6"
            transform="rotate(-32 24 20)"
          />
          <circle cx="42" cy="7" r="2.5" fill="currentColor" />
        </svg>
        <span>Asteroid Intelligence</span>
      </a>
      <nav aria-label="Main">
        {['explorer', 'analytics'].map((name, i) => (
          <a
            key={name}
            className={name + '-link'}
            aria-current={page === name ? 'page' : undefined}
            href={'#' + name}
          >
            <small>0{i + 1}</small>
            {i ? 'Analytics' : 'Explorer'}
          </a>
        ))}
      </nav>
      <a
        className="repo"
        href="https://github.com/AbirLOUARD/asteroid-intelligence-analytics"
        target="_blank"
        rel="noreferrer"
      >
        GitHub ↗
      </a>
    </header>
  )
}
function View({ active, children }) {
  const [visited, visit] = useState(active)
  useEffect(() => {
    if (active) visit(true)
  }, [active])
  return (
    <div className="console-view" inert={!active} aria-hidden={!active}>
      {(active || visited) && (
        <Suspense
          fallback={
            <div className="console-load" role="status">
              Loading…
            </div>
          }
        >
          {children}
        </Suspense>
      )}
    </div>
  )
}
export default function App() {
  const [page, setPage] = useState(route)
  useEffect(() => {
    const sync = () => setPage(route())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])
  return (
    <div className="console-shell">
      <Navigation page={page} />
      <View active={page === 'explorer'}>
        <Explorer active={page === 'explorer'} />
      </View>
      <View active={page === 'analytics'}>
        <Analytics active={page === 'analytics'} />
      </View>
    </div>
  )
}
