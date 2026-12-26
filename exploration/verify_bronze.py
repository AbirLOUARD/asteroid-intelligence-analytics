import duckdb

conn = duckdb.connect(
    "data/asteroid.duckdb",
    read_only=True
)

print("\n--- Bronze tables ---")

print(conn.execute("""
    SELECT table_name
    FROM information_schema.tables
    WHERE table_schema = 'bronze'
""").df())


print("\n--- CAD count ---")

print(conn.execute("""
    SELECT COUNT(*) AS row_count
    FROM bronze.raw_close_approaches
""").df())


print("\n--- SBDB count ---")

print(conn.execute("""
    SELECT COUNT(*) AS row_count
    FROM bronze.raw_asteroids
""").df())


print("\n--- CAD schema ---")

print(conn.execute("""
    DESCRIBE bronze.raw_close_approaches
""").df())


print("\n--- SBDB schema ---")

print(conn.execute("""
    DESCRIBE bronze.raw_asteroids
""").df())

print("\n--- Ingestion metadata ---")

print(conn.execute("""
    SELECT
        run_id,
        source_name,
        ingested_at,
        row_count,
        status
    FROM bronze.raw_ingestion_metadata
    ORDER BY ingested_at, source_name
""").df())

print("\n--- Metadata count ---")

print(conn.execute("""
    SELECT COUNT(*) AS metadata_count
    FROM bronze.raw_ingestion_metadata
""").df())

conn.close()