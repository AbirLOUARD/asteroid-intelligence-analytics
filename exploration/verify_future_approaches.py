
import duckdb

from ingestion.config import DB_PATH

conn = duckdb.connect(
    str(DB_PATH),
    read_only=True
)

try:

    print("\n--- FUTURE APPROACHES ---")

    print(
        conn.execute("""
            SELECT
                COUNT(*) AS total_approaches,
                COUNT(DISTINCT des) AS unique_asteroids
            FROM bronze.raw_future_close_approaches
        """).df().to_string(index=False)
    )

    print("\n--- DATA TYPES ---")

    print(
        conn.execute("""
            DESCRIBE bronze.raw_future_close_approaches
        """).df().to_string(index=False)
    )

    print("\n--- METADATA ---")

    print(
        conn.execute("""
            SELECT
                run_id,
                source_name,
                ingested_at,
                row_count,
                status
            FROM bronze.raw_ingestion_metadata
            ORDER BY ingested_at DESC, source_name
            LIMIT 3
        """).df().to_string(index=False)
    )

    print("\n--- JOIN COVERAGE ---")

    print(
        conn.execute("""
            SELECT
                COUNT(*) AS total_approaches,

                COUNT(*) FILTER (
                    WHERE a.spkid IS NOT NULL
                ) AS matched_approaches,

                COUNT(*) FILTER (
                    WHERE a.spkid IS NULL
                ) AS unmatched_approaches

            FROM bronze.raw_future_close_approaches AS f

            LEFT JOIN bronze.raw_asteroids AS a
                ON f.des = a.pdes
        """).df().to_string(index=False)
    )

finally:

    conn.close()
