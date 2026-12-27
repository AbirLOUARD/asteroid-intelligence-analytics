from pathlib import Path

# Project paths
PROJECT_ROOT = Path(__file__).resolve().parents[1]

DB_PATH = PROJECT_ROOT / "data" / "asteroid.duckdb"

# CAD configuration
CAD_URL = "https://ssd-api.jpl.nasa.gov/cad.api"

CAD_PARAMS = {
    "date-min": "2000-01-01",
    "date-max": "2026-12-31",
    "body": "Earth",
    "kind": "a"
}
FUTURE_CAD_PARAMS = {
    "date-min": "2027-01-01",
    "date-max": "2035-12-31",
    "body": "Earth",
    "kind": "a"
}
# SBDB configuration
SBDB_URL = "https://ssd-api.jpl.nasa.gov/sbdb_query.api"

SBDB_PARAMS = {
    "fields": "spkid,pdes,full_name,diameter,pha,neo,H,class",
    "sb-kind": "a",
    "sb-group": "neo"
}

REQUEST_TIMEOUT = 60