
import duckdb

from ingestion.config import DB_PATH


conn = duckdb.connect(
    str(DB_PATH),
    read_only=True
)


queries = {

    "SCHEMA": """
        DESCRIBE bronze.raw_asteroid_trajectories
    """,

    "TRAJECTORY SUMMARY": """
        SELECT
            asteroid_id,
            asteroid_designation,
            orbital_solution,
            reference_frame,
            time_scale,
            COUNT(*) AS total_positions,
            MIN(julian_date_tdb) AS first_position,
            MAX(julian_date_tdb) AS last_position
        FROM bronze.raw_asteroid_trajectories
        GROUP BY ALL
    """,

    "INGESTION METADATA": """
        SELECT
            run_id,
            source_name,
            ingested_at,
            row_count,
            status
        FROM bronze.raw_ingestion_metadata
        WHERE source_name = 'HORIZONS'
        ORDER BY ingested_at DESC
        LIMIT 5
    """,

    "DUPLICATE POSITIONS": """
        SELECT
            asteroid_id,
            julian_date_tdb,
            COUNT(*) AS total
        FROM bronze.raw_asteroid_trajectories
        GROUP BY ALL
        HAVING COUNT(*) > 1
    """,

    "ROW COUNT RECONCILIATION": """
        WITH actual AS (
            SELECT COUNT(*) AS actual_rows
            FROM bronze.raw_asteroid_trajectories
        ),

        metadata AS (
            SELECT row_count AS expected_rows
            FROM bronze.raw_ingestion_metadata
            WHERE source_name = 'HORIZONS'
              AND status = 'SUCCESS'
            ORDER BY ingested_at DESC
            LIMIT 1
        )

        SELECT
            actual_rows,
            expected_rows,
            actual_rows = expected_rows AS is_valid
        FROM actual
        CROSS JOIN metadata
    """

}


try:

    for title, query in queries.items():

        print(f"\n--- {title} ---")

        print(
            conn.execute(query)
            .fetchdf()
            .to_string(index=False)
        )

finally:

    conn.close()
