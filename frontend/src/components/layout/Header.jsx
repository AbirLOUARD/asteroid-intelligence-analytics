
const navigation = [
  { id: 'explorer', label: 'Explorer' },
  { id: 'analytics', label: 'Analytics' },
  { id: 'data-engineering', label: 'Data Engineering' }
]

export default function Header({ activePage }) {
  return (
    <header className="app-header">

      <a className="brand" href="#explorer">

        <svg
          className="brand-icon"
          viewBox="0 0 48 48"
          fill="none"
          aria-hidden="true"
        >
          <circle
            cx="24"
            cy="24"
            r="13"
            stroke="currentColor"
            strokeWidth="1.5"
          />

          <ellipse
            cx="24"
            cy="24"
            rx="23"
            ry="7"
            transform="rotate(-35 24 24)"
            stroke="currentColor"
            strokeWidth="1.5"
          />

          <circle
            cx="39"
            cy="12"
            r="3"
            fill="#f5b942"
          />
        </svg>

        <div>
          <div className="brand-title">
            ASTEROID INTELLIGENCE
          </div>

          <div className="brand-subtitle">
            ANALYTICS PLATFORM
          </div>
        </div>

      </a>

      <nav
        className="main-navigation"
        aria-label="Main navigation"
      >

        {navigation.map(item => (

          <a
            key={item.id}
            href={`#${item.id}`}
            className={
              activePage === item.id
                ? 'nav-link active'
                : 'nav-link'
            }
            aria-current={
              activePage === item.id
                ? 'page'
                : undefined
            }
          >
            {item.label}
          </a>

        ))}

      </nav>

      <div className="header-right">

        <span className="source-label">
          NASA / JPL DATA
        </span>

        <a
          className="github-link"
          href="https://github.com/AbirLOUARD/asteroid-intelligence-analytics"
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub ↗
        </a>

      </div>

    </header>
  )
}
