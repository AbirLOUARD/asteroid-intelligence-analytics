import duckdb

from pathlib import Path

db_path = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "asteroid.duckdb"
)

with duckdb.connect(str(db_path), read_only=True) as conn:

    for table in [
        "stg_close_approaches",
        "stg_asteroids"
    ]:

        print(f"\n--- {table} ---")

        print(conn.execute(f"""
            SELECT COUNT(*) AS row_count
            FROM silver.{table}
        """).df())

        print(conn.execute(f"""
            DESCRIBE silver.{table}
        """).df())

        print(conn.execute(f"""
            SELECT *
            FROM silver.{table}
            LIMIT 5
        """).df())