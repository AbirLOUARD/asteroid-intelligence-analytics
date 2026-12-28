
export default function AnalyticsPage() {

  return (

    <section className="content-page">

      <div className="page-heading">

        <span className="eyebrow">
          ASTEROID DATA ANALYTICS
        </span>

        <h1>Near-Earth Object Intelligence</h1>

        <p>
          Explore historical close approaches,
          asteroid characteristics and future
          encounter predictions using NASA/JPL data.
        </p>

      </div>

      <div className="feature-grid">

        <article className="feature-card">
          <span className="feature-number">01</span>
          <h2>Historical Trends</h2>
          <p>
            Analyze recorded and reconstructed
            close approaches from 2000 to 2026.
          </p>
        </article>

        <article className="feature-card">
          <span className="feature-number">02</span>
          <h2>Closest Encounters</h2>
          <p>
            Explore asteroid encounters ranked
            by geocentric distance.
          </p>
        </article>

        <article className="feature-card">
          <span className="feature-number">03</span>
          <h2>Potentially Hazardous Asteroids</h2>
          <p>
            Explore the characteristics of objects
            classified as potentially hazardous.
          </p>
        </article>

        <article className="feature-card">
          <span className="feature-number">04</span>
          <h2>Future Encounters</h2>
          <p>
            Discover predicted close approaches
            between 2027 and 2035.
          </p>
        </article>

      </div>

      <div className="development-note">
        Analytics visualizations are under development.
      </div>

    </section>

  )

}
