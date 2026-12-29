# Asteroid Intelligence Analytics

A personal project combining my interest in astronomy with data engineering and data analysis.

I wanted to explore how astronomical data could be transformed into reliable datasets, meaningful visualizations and an interactive 3D experience.

[Explore the live project →](https://abirlouard.github.io/asteroid-intelligence-analytics/)

![Asteroid Explorer](docs/images/explorer.png)

![Analytics Dashboard](docs/images/analytics.png)

## About the project

The platform uses official NASA/JPL data to study near-Earth asteroids, their physical characteristics and their close approaches to Earth.

It includes two interfaces:

- **Explorer:** an interactive 3D simulation of selected asteroid encounters, based on NASA/JPL Horizons trajectory data.
- **Analytics:** an exploration of annual trends, close approaches and asteroid classifications.

## Data Architecture

```mermaid
flowchart TD
    A[NASA/JPL APIs] --> B

    subgraph MA["Medallion Architecture"]
        B[Bronze] --> C[Silver]
        C --> D[Gold]
    end

    B -->|Archive| H[Parquet Storage]
    H -.->|Restore| B

    D --> E[Serving]
    E --> F[Website]
```

The pipeline follows a medallion architecture:

- **Bronze:** raw data ingestion, metadata and snapshot historization.
- **Silver:** data cleaning, standardization and enrichment.
- **Gold:** dimensional models and analytical data marts.
- **Serving:** validated JSON exports consumed by the frontend.

DuckDB is used as the analytical database, with dbt handling transformations and data quality tests.

## Engineering Decisions

### Dimensional Modeling

The analytical layer follows a dimensional modeling approach, with fact and dimension tables designed around clearly defined grains and surrogate keys.

### Change Data Capture

Asteroid catalogs evolve as new observations become available.

Rather than replacing the catalog without tracking changes, I implemented snapshot historization and hash-based change data capture to identify inserted, updated and deleted records between ingestions.

### Incremental Processing

Catalog changes are processed incrementally to avoid recalculating historical comparisons that have already been processed.

### Persistent Storage

GitHub Actions runners are temporary. To preserve historical data between executions, snapshots are stored as compressed Parquet files in a dedicated branch and restored before each pipeline run.

### Data Quality

Data quality is validated throughout the pipeline using dbt tests and Python validation scripts.

The December 2026 validation run included 140 successful dbt data tests, covering:

- Uniqueness and completeness
- Referential integrity
- Row count reconciliation
- CDC reconciliation
- Physical consistency
- Trajectory continuity

## Data Overview

Results from the December 2026 validation snapshot:

| Metric | Count |
|---|---:|
| Catalogued asteroids | 43,538 |
| Close approach records | 21,390 |
| Future close approaches | 1,318 |
| Interactive 3D encounters | 43 |
| dbt models | 23 |
| dbt data tests | 140 |

Dataset volumes evolve as NASA/JPL publishes new data.

## Explorer

The Explorer presents asteroid encounters within an interactive 3D environment.

It includes geocentric trajectories, time simulation, trajectory interpolation, camera tracking and physical metrics such as distance, altitude and velocity.

## Analytics

The Analytics interface focuses on historical close approaches to Earth through interactive visualizations.

It includes annual trends, year-over-year comparisons, lunar distance analysis and potentially hazardous asteroid classifications.

## Automation

GitHub Actions orchestrates the entire pipeline, from restoring historical snapshots to deploying the website.

The pipeline runs daily at 10:17 UTC and can also be triggered manually.

[Pipeline execution history](https://github.com/AbirLOUARD/asteroid-intelligence-analytics/actions)

## Data Sources

All astronomical datasets come from NASA's Jet Propulsion Laboratory.

- [Close Approach Data API](https://ssd-api.jpl.nasa.gov/doc/cad.html)
- [Small-Body Database API](https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html)
- [Horizons API](https://ssd-api.jpl.nasa.gov/doc/horizons.html)

## Technology Stack

| Layer | Technologies |
|---|---|
| Ingestion | Python, Requests, Pandas |
| Storage | DuckDB, Parquet |
| Transformation | SQL, dbt Core |
| Visualization | React, Three.js |
| Orchestration | Bash, GitHub Actions |
| Deployment | GitHub Pages |

## Project Structure

```text
asteroid-intelligence-analytics/
├── ingestion/
├── exploration/
├── transformation/
│   ├── macros/
│   ├── models/
│   │   ├── staging/
│   │   ├── intermediate/
│   │   └── marts/
│   └── tests/
├── serving/
├── frontend/
├── .github/workflows/
├── refresh_all.sh
└── requirements.txt
```

## Running Locally

Requirements: Python 3.12 and Node.js 24.

```bash
git clone https://github.com/AbirLOUARD/asteroid-intelligence-analytics.git

cd asteroid-intelligence-analytics

python -m venv .venv
source .venv/bin/activate

pip install -r requirements.txt
npm ci --prefix frontend
```

Restore historical snapshots on a fresh installation:

```bash
git fetch origin pipeline-state

mkdir -p data/pipeline_state

git archive origin/pipeline-state snapshots metadata \
    | tar -x -C data/pipeline_state

python -m ingestion.state restore
```

Run the data pipeline:

```bash
bash refresh_all.sh
```

Start the frontend:

```bash
cd frontend
npm run dev
```

## Notes

Asteroid trajectories and orbital predictions may change as new observations become available.

A potentially hazardous asteroid classification does not imply a predicted collision with Earth.

## Future Development

This project will continue to evolve beyond Earth, with plans to explore asteroid encounters around other planets in the Solar System, expand the available datasets, and introduce new scientific visualizations.