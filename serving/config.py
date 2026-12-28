
from pathlib import Path


PROJECT_ROOT = Path(__file__).resolve().parents[1]

DB_PATH = PROJECT_ROOT / "data" / "asteroid.duckdb"

EXPORT_DIR = PROJECT_ROOT / "frontend" / "public" / "data"


# ==================================================
# EXPORT DATASETS
# ==================================================

EXPORT_MODELS = {
    "annual_approaches": "gold.mart_annual_approaches",
    "asteroids": "gold.dim_asteroid",
    "asteroid_statistics": "gold.mart_asteroid_statistics",
    "closest_approaches": "gold.mart_closest_approaches",
    "upcoming_approaches": "gold.mart_upcoming_approaches",
    "hazardous_asteroids": "gold.mart_potentially_hazardous",
    "data_quality": "gold.mart_data_quality",
    "catalog_changes": "gold.mart_asteroid_changes_history",
    "overview": "gold.mart_overview",
    "asteroid_trajectories": "gold.mart_asteroid_trajectories",
}


# ==================================================
# DATASET GRAIN
# ==================================================

EXPORT_KEYS = {
    "annual_approaches": "year",
    "asteroids": "asteroid_id",
    "asteroid_statistics": "asteroid_key",
    "closest_approaches": "close_approach_key",
    "upcoming_approaches": "future_approach_key",
    "hazardous_asteroids": "asteroid_key",
    "data_quality": "metric_name",
    "catalog_changes": "comparison_id",
    "asteroid_trajectories": "trajectory_key",
}
