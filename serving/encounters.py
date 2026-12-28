import json
import duckdb
from serving.config import DB_PATH, EXPORT_DIR
from ingestion.encounters import TARGETS


def export(conn, output):
    output.mkdir(parents=True, exist_ok=True)
    files = {}
    for ident, _, _, _, slug, name, _ in TARGETS:
        df = conn.execute("""
            select * from gold.mart_historical_encounters
            where mission=? and asteroid_id=? order by julian_date_tdb
        """, [slug, ident]).fetchdf()
        rows = json.loads(df.to_json(orient="records", date_format="iso", double_precision=15))
        if (len(rows) != 865 or len(set(r["julian_date_tdb"] for r in rows)) != 865
                or sum(r["is_closest_sample"] for r in rows) != 1
                or any(None in r.values() or r["altitude_km"] <= 0 for r in rows)):
            raise ValueError(name)
        near = min(rows, key=lambda r: r["distance_km"])
        print(name, len(rows), near["trajectory_at_tdb"], near["altitude_km"])
        files[output / f"encounter-{slug}.json"] = json.dumps(rows, allow_nan=False, separators=(",", ":"))
    for path, data in files.items():
        temp = path.with_suffix(".tmp")
        temp.write_text(data, encoding="utf-8")
        temp.replace(path)


if __name__ == "__main__":
    with duckdb.connect(str(DB_PATH), read_only=True) as conn:
        export(conn, EXPORT_DIR)
