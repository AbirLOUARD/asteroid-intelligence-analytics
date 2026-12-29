from pathlib import Path
from datetime import datetime, timezone

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DB_PATH = PROJECT_ROOT / "data" / "asteroid.duckdb"
REQUEST_TIMEOUT = 60

CURRENT_YEAR = datetime.now(timezone.utc).year

# NASA/JPL Close Approach Data

CAD_URL = "https://ssd-api.jpl.nasa.gov/cad.api"

CAD_PARAMS = {
    "date-min": "2000-01-01",
    "date-max": f"{CURRENT_YEAR}-12-31",
    "body": "Earth",
    "kind": "a",
}

# NASA/JPL Small-Body Database

SBDB_URL = "https://ssd-api.jpl.nasa.gov/sbdb_query.api"

SBDB_PARAMS = {
    "fields": "spkid,pdes,full_name,diameter,pha,neo,H,class",
    "sb-kind": "a",
    "sb-group": "neo",
}

# Future close approaches

FUTURE_CAD_PARAMS = {
    "date-min": f"{CURRENT_YEAR + 1}-01-01",
    "date-max": f"{CURRENT_YEAR + 9}-12-31",
    "body": "Earth",
    "kind": "a",
}

# NASA/JPL Horizons

HORIZONS_TARGETS = [
    {
        "asteroid_id": 20099942,
        "designation": "99942",
        "start_date": "2029-04-12",
        "stop_date": "2029-04-15",
        "step_size": "5 m",
    }
]