
const pipeline = [
  {
    name: 'NASA / JPL',
    subtitle: 'Data Sources',
    description: 'CAD API, SBDB API and Horizons API'
  },
  {
    name: 'Bronze',
    subtitle: 'Raw Ingestion',
    description: 'Python, DuckDB, ingestion metadata and snapshots'
  },
  {
    name: 'Silver',
    subtitle: 'Transformation',
    description: 'dbt, SQL, standardization and scientific conversions'
  },
  {
    name: 'Gold',
    subtitle: 'Dimensional Modeling',
    description: 'Facts, dimensions, analytical marts and CDC'
  },
  {
    name: 'Serving',
    subtitle: 'Data Delivery',
    description: 'Validated JSON exports'
  },
  {
    name: 'Application',
    subtitle: 'Data Visualization',
    description: 'React, Three.js and scientific simulation'
  }
]


const technologies = [
  'Python',
  'SQL',
  'DuckDB',
  'dbt',
  'Pandas',
  'React',
  'Three.js',
  'Astronomy Engine',
  'Git'
]


export default function DataEngineeringPage() {

  return (

    <section className="content-page">

      <div className="page-heading">

        <span className="eyebrow">
          BEHIND THE SIMULATION
        </span>

        <h1>Data Engineering Architecture</h1>

        <p>
          An end-to-end data platform transforming
          NASA/JPL astronomical data into analytical
          datasets and interactive 3D experiences.
        </p>

      </div>


      <h2 className="section-title">
        Data Pipeline
      </h2>

      <div className="pipeline-grid">

        {pipeline.map((stage, index) => (

          <article
            className="pipeline-card"
            key={stage.name}
          >

            <span className="feature-number">
              {String(index + 1).padStart(2, '0')}
            </span>

            <h3>{stage.name}</h3>

            <span className="pipeline-subtitle">
              {stage.subtitle}
            </span>

            <p>{stage.description}</p>

          </article>

        ))}

      </div>


      <h2 className="section-title">
        Engineering Capabilities
      </h2>

      <div className="feature-grid">

        <article className="feature-card">
          <h2>Data Quality</h2>
          <p>
            Schema validation, uniqueness,
            referential integrity, reconciliation
            and scientific consistency tests.
          </p>
        </article>

        <article className="feature-card">
          <h2>Change Data Capture</h2>
          <p>
            Snapshot comparison using row hashes
            to detect catalog inserts, updates
            and deletions.
          </p>
        </article>

        <article className="feature-card">
          <h2>Incremental Processing</h2>
          <p>
            Incremental catalog change monitoring
            using dbt merge strategies.
          </p>
        </article>

        <article className="feature-card">
          <h2>Scientific Transformations</h2>
          <p>
            Astronomical unit conversions,
            Cartesian vectors, reference frames
            and trajectory interpolation.
          </p>
        </article>

      </div>


      <h2 className="section-title">
        Technology Stack
      </h2>

      <div className="technology-list">

        {technologies.map(technology => (

          <span key={technology}>
            {technology}
          </span>

        ))}

      </div>

    </section>

  )

}
