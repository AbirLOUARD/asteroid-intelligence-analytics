
from pathlib import Path

# ==================================================
# PROJECT PATHS
# ==================================================

PROJECT_ROOT = Path(__file__).resolve().parents[1]

DB_PATH = PROJECT_ROOT / "data" / "asteroid.duckdb"

REQUEST_TIMEOUT = 60


# ==================================================
# NASA/JPL CLOSE APPROACH DATA
# ==================================================

CAD_URL = "https://ssd-api.jpl.nasa.gov/cad.api"

CAD_PARAMS = {
    "date-min": "2000-01-01",
    "date-max": "2026-12-31",
    "body": "Earth",
    "kind": "a"
}


# ==================================================
# NASA/JPL SMALL-BODY DATABASE
# ==================================================

SBDB_URL = "https://ssd-api.jpl.nasa.gov/sbdb_query.api"

SBDB_PARAMS = {
    "fields": "spkid,pdes,full_name,diameter,pha,neo,H,class",
    "sb-kind": "a",
    "sb-group": "neo"
}


# ==================================================
# FUTURE CLOSE APPROACHES
# ==================================================

FUTURE_CAD_PARAMS = {
    "date-min": "2027-01-01",
    "date-max": "2035-12-31",
    "body": "Earth",
    "kind": "a"
}


# ==================================================
# NASA/JPL HORIZONS
# ==================================================

HORIZONS_TARGETS = [
    {
        "asteroid_id": 20099942,
        "designation": "99942",
        "start_date": "2029-04-12",
        "stop_date": "2029-04-15",
        "step_size": "5 m"
    }
]
