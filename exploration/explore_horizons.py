
import requests

URL = "https://ssd.jpl.nasa.gov/api/horizons.api"

params = {
    "format": "json",
    "COMMAND": "'99942;'",
    "OBJ_DATA": "YES",
    "MAKE_EPHEM": "YES",
    "EPHEM_TYPE": "VECTORS",
    "CENTER": "'500@399'",
    "START_TIME": "'2029-04-12'",
    "STOP_TIME": "'2029-04-15'",
    "STEP_SIZE": "'5 m'",
    "REF_SYSTEM": "ICRF",
    "REF_PLANE": "FRAME",
    "OUT_UNITS": "KM-S",
    "VEC_TABLE": "2",
    "VEC_CORR": "NONE",
    "TIME_TYPE": "TDB",
    "CSV_FORMAT": "YES"
}

response = requests.get(
    URL,
    params=params,
    timeout=60
)

response.raise_for_status()

payload = response.json()

print("HTTP status:", response.status_code)
print("Signature:", payload.get("signature"))
print("JSON keys:", list(payload.keys()))

if payload.get("error"):
    raise ValueError(payload["error"])

result = payload["result"]

if "$$SOE" not in result or "$$EOE" not in result:
    raise ValueError("No ephemeris data found")

header, remaining = result.split("$$SOE", 1)
data, footer = remaining.split("$$EOE", 1)

rows = [
    line.strip()
    for line in data.splitlines()
    if line.strip()
]

print("\n--- METADATA ---")
print(header)

print("\n--- FIRST 5 ROWS ---")
for row in rows[:5]:
    print(row)

print("\n--- LAST ROW ---")
print(rows[-1])

print("\nTotal rows:", len(rows))
