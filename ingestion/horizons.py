
import csv
import logging
import re

import pandas as pd
import requests

logger = logging.getLogger(__name__)

HORIZONS_URL = "https://ssd.jpl.nasa.gov/api/horizons.api"

VECTOR_COLUMNS = [
    "julian_date_tdb",
    "calendar_date_tdb",
    "x_km",
    "y_km",
    "z_km",
    "vx_km_s",
    "vy_km_s",
    "vz_km_s"
]


def fetch_trajectory(
    asteroid_id,
    designation,
    start_date,
    stop_date,
    step_size="5 m"
):

    params = {
        "format": "json",
        "COMMAND": f"'{designation};'",
        "OBJ_DATA": "YES",
        "MAKE_EPHEM": "YES",
        "EPHEM_TYPE": "VECTORS",
        "CENTER": "'500@399'",
        "START_TIME": f"'{start_date}'",
        "STOP_TIME": f"'{stop_date}'",
        "STEP_SIZE": f"'{step_size}'",
        "REF_SYSTEM": "ICRF",
        "REF_PLANE": "FRAME",
        "OUT_UNITS": "KM-S",
        "VEC_TABLE": "2",
        "VEC_CORR": "NONE",
        "TIME_TYPE": "TDB",
        "CSV_FORMAT": "YES"
    }

    logger.info(
        "Fetching trajectory for %s",
        designation
    )

    # 1. API request

    response = requests.get(
        HORIZONS_URL,
        params=params,
        timeout=60
    )

    response.raise_for_status()

    payload = response.json()

    if payload.get("error"):
        raise ValueError(payload["error"])

    result = payload["result"]

    # 2. Validate ephemeris markers

    if "$$SOE" not in result or "$$EOE" not in result:
        raise ValueError("Ephemeris data not found")

    header, remaining = result.split("$$SOE", 1)
    data, footer = remaining.split("$$EOE", 1)

    # 3. Validate astronomical metadata

    required_metadata = [
        "Center body name: Earth (399)",
        "Reference frame : ICRF",
        "Output units    : KM-S",
        "Output type     : GEOMETRIC cartesian states",
        "Calendar Date (TDB)"
    ]

    for expected in required_metadata:

        if expected not in header:

            raise ValueError(
                f"Unexpected Horizons metadata: {expected}"
            )

    # 4. Extract orbital solution

    solution_match = re.search(
        r"Target body name:.*?\{source:\s*(JPL#\d+)\}",
        header
    )

    if not solution_match:
        raise ValueError("Orbital solution not found")

    orbital_solution = solution_match.group(1)

    logger.info(
        "Orbital solution: %s",
        orbital_solution
    )

    # 5. Parse CSV records

    records = []

    for row in csv.reader(data.splitlines()):

        if not row or not any(value.strip() for value in row):
            continue

        values = [value.strip() for value in row]

        if values[-1] == "":
            values.pop()

        if len(values) != len(VECTOR_COLUMNS):

            raise ValueError(
                f"Unexpected column count: {values}"
            )

        record = dict(
            zip(VECTOR_COLUMNS, values, strict=True)
        )

        # 6. Add metadata

        record["asteroid_id"] = asteroid_id
        record["asteroid_designation"] = designation
        record["reference_frame"] = "ICRF"
        record["center_body"] = "Earth"
        record["time_scale"] = "TDB"
        record["api_version"] = payload["signature"]["version"]
        record["orbital_solution"] = orbital_solution

        records.append(record)

    # 7. Validate extraction

    if not records:
        raise ValueError("Empty trajectory")

    df = pd.DataFrame(records)

    logger.info(
        "Extracted %s trajectory positions",
        len(df)
    )

    return df

