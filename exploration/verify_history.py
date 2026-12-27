
import duckdb

from pathlib import Path

DB_PATH = (
    Path(__file__).resolve().parents[1]
    / "data"
    / "asteroid.duckdb"
)

conn = duckdb.connect(
    str(DB_PATH),
    read_only=True
)

print("\n--- Current vs History ---")

print(conn.execute("""
    SELECT
        'Current' AS dataset,
        COUNT(*) AS total_rows
    FROM bronze.raw_asteroids

    UNION ALL

    SELECT
        'History',
        COUNT(*)
    FROM bronze.raw_asteroids_history
""").df().to_string(index=False))


print("\n--- Snapshot history ---")

print(conn.execute("""
    SELECT
        run_id,
        ingested_at,
        COUNT(*) AS total_asteroids

    FROM bronze.raw_asteroids_history

    GROUP BY
        run_id,
        ingested_at

    ORDER BY ingested_at
""").df().to_string(index=False))


print("\n--- Snapshot reconciliation ---")

print(conn.execute("""
    WITH history_counts AS (

        SELECT
            run_id,
            COUNT(*) AS archived_rows

        FROM bronze.raw_asteroids_history

        GROUP BY run_id

    )

    SELECT

        h.run_id,
        h.archived_rows,
        m.row_count AS expected_rows,

        CASE
            WHEN h.archived_rows = m.row_count
                THEN 'PASS'
            ELSE 'FAIL'
        END AS validation_status

    FROM history_counts AS h

    LEFT JOIN bronze.raw_ingestion_metadata AS m
        ON h.run_id = m.run_id
        AND m.source_name = 'SBDB'

""").df().to_string(index=False))


print("\n--- Sample asteroid history ---")

print(conn.execute("""
    SELECT
        run_id,
        ingested_at,
        spkid,
        full_name,
        diameter,
        pha,
        class

    FROM bronze.raw_asteroids_history

    WHERE spkid = (
        SELECT MIN(spkid)
        FROM bronze.raw_asteroids_history
    )

    ORDER BY ingested_at
""").df().to_string(index=False))

conn.close()
