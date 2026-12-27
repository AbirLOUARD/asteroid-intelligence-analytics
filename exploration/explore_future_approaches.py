from ingestion.extract import fetch_data
from ingestion.config import CAD_URL

params = {
    "date-min": "2027-01-01",
    "date-max": "2035-12-31",
    "body": "Earth",
    "kind": "a"
}

df = fetch_data(CAD_URL, params)

print("\n--- SAMPLE ---")
print(df.head())

print("\n--- SHAPE ---")
print(df.shape)

print("\n--- DATA TYPES ---")
print(df.dtypes)

print("\n--- MISSING VALUES ---")
print(df.isna().sum())

print("\n--- UNIQUE ASTEROIDS ---")
print(df["des"].nunique())

print("\n--- DUPLICATE EVENTS ---")
print(df.duplicated(subset=["des", "jd"]).sum())

print("\n--- DATE RANGE ---")
print("First Julian date:", df["jd"].astype(float).min())
print("Last Julian date:", df["jd"].astype(float).max())