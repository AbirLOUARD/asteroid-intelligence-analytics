#!/bin/bash
set -eu
cd "$(dirname "$0")"
python -m ingestion.pipeline
(cd transformation && dbt run --profiles-dir . --vars '{"explorer_catalog": true}' --select explorer_candidates)
python -m serving.explorer_catalog "$@"
