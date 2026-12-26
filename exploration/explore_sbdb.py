import requests
import pandas as pd

url = "https://ssd-api.jpl.nasa.gov/sbdb_query.api"

params = {
    "fields": "spkid,pdes,full_name,diameter,pha,neo,H,class",
    "sb-kind": "a",
    "sb-group": "neo"
}

response = requests.get(url, params=params, timeout=60)
response.raise_for_status()

payload = response.json()

if not payload.get("data"):
    raise ValueError("No data returned by SBDB")

fields = payload["fields"]
rows = payload["data"]

records = []

for row in rows:
    record = dict(zip(fields, row, strict=True))
    records.append(record)

df = pd.DataFrame(records)

# 1. Volume
print("\n--- Dataset overview ---")
print("API count:", payload["count"])
print("Extracted rows:", len(df))
print("Shape:", df.shape)
print(df.dtypes)

# 2. Uniqueness
print("\n--- Uniqueness analysis ---")
print("Duplicates on spkid:",
      df.duplicated(subset=["spkid"]).sum())

print("Duplicates on pdes:",
      df.duplicated(subset=["pdes"]).sum())

# 3. Completeness
print("\n--- Completeness analysis ---")
print(df.isna().sum())

print("\n--- Missing values percentage ---")
print((df.isna().mean() * 100).round(2))

# 4. Orbital classification
print("\n--- Orbital classes ---")
print(df["class"].value_counts())

# 5. Potentially hazardous asteroids
print("\n--- PHA distribution ---")
print(df["pha"].value_counts())

# 6. Volume validation
assert len(df) == int(payload["count"]), "Row count mismatch"

print("\nVolume validation passed!")