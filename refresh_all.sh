#!/bin/bash

set -euo pipefail

cd "$(dirname "$0")"

echo "=== NASA DATA INGESTION ==="
python -m ingestion.pipeline

echo "=== HORIZONS TRAJECTORIES ==="
python -m ingestion.trajectory_pipeline
python -m ingestion.encounters

echo "=== DBT TRANSFORMATIONS AND TESTS ==="
(
    cd transformation

    dbt build --profiles-dir . \
        --vars '{"historical_encounters": true, "explorer_catalog": true}'
)

echo "=== DATA EXPORT ==="
python -m serving.export
python -m serving.validate

echo "=== EXPLORER EXPORT ==="
python -m serving.encounters
python -m serving.explorer_catalog

echo "=== FRONTEND BUILD ==="
(
    cd frontend
    npm run build -- --base=/asteroid-intelligence-analytics/
)

echo "=== PIPELINE COMPLETED SUCCESSFULLY ==="