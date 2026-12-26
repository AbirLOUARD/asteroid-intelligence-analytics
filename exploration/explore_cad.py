import requests
import pandas as pd

# 1. Extraction
url = "https://ssd-api.jpl.nasa.gov/cad.api"

params = {
    "date-min": "2000-01-01",
    "date-max": "2026-12-31",
    "body": "Earth",
    "kind": "a"
}

response = requests.get(url, params=params, timeout=30)
response.raise_for_status()

payload = response.json()

# 2. Validation
if not payload.get("data"):
    raise ValueError("No data returned by the API")

fields = payload["fields"]
rows = payload["data"]

print("API count:", payload["count"])
print("Extracted rows:", len(rows))

# 3. Transformation
records = []

for row in rows:
    record = dict(zip(fields, row, strict=True))
    records.append(record)

print("Transformed records:", len(records))

# 4. DataFrame
df = pd.DataFrame(records)

print("\n--- Dataset overview ---")
print(df.head())
print("Shape:", df.shape)
print(df.dtypes)

# 5. Uniqueness
print("\n--- Uniqueness analysis ---")

print("Total records:", len(df))
print("Unique asteroids:", df["des"].nunique())

print("Duplicates on des:",
      df.duplicated(subset=["des"]).sum())

print("Duplicates on jd:",
      df.duplicated(subset=["jd"]).sum())

print("Duplicates on des + jd:",
      df.duplicated(subset=["des", "jd"]).sum())

# 6. Completeness
print("\n--- Completeness analysis ---")
print(df.isna().sum())

# 7. Volume validation
assert len(df) == int(payload["count"]), "Row count mismatch"

print("\nVolume validation passed!")

print("\n--- Most frequent asteroids ---")

print(df["des"].value_counts().head(10))