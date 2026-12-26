import requests
import pandas as pd


def fetch_data(url, params):
    response = requests.get(
        url,
        params=params,
        timeout=60
    )

    response.raise_for_status()

    payload = response.json()

    if not payload.get("data"):
        raise ValueError("No data returned")

    fields = payload["fields"]
    rows = payload["data"]

    records = []

    for row in rows:
        record = dict(zip(fields, row, strict=True))
        records.append(record)

    return pd.DataFrame(records)

cad = fetch_data(
    "https://ssd-api.jpl.nasa.gov/cad.api",
    {
        "date-min": "2000-01-01",
        "date-max": "2026-12-31",
        "body": "Earth",
        "kind": "a"
    }
)

sbdb = fetch_data(
    "https://ssd-api.jpl.nasa.gov/sbdb_query.api",
    {
        "fields": "spkid,pdes,full_name,diameter,pha,neo,H,class",
        "sb-kind": "a",
        "sb-group": "neo"
    }
)

print("CAD rows:", len(cad))
print("SBDB rows:", len(sbdb))

enriched = cad.merge(
    sbdb,
    how="left",
    left_on="des",
    right_on="pdes",
    validate="many_to_one",
    indicator=True
)

print("\n--- Join analysis ---")

print("Before join:", len(cad))
print("After join:", len(enriched))

print("\nMatching status:")
print(enriched["_merge"].value_counts())

print("\nMatching percentage:")
print(
    enriched["_merge"]
    .value_counts(normalize=True) * 100
)

print("\nUnmatched asteroids:")

print(
    enriched.loc[
        enriched["_merge"] == "left_only",
        "des"
    ].drop_duplicates().head(20)
)