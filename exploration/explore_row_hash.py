
import duckdb

conn = duckdb.connect(":memory:")

conn.execute("""
    CREATE TABLE previous_snapshot (
        asteroid_id INTEGER,
        diameter_km DOUBLE,
        orbital_class VARCHAR
    );

    INSERT INTO previous_snapshot VALUES
        (101, 0.5, 'APO'),
        (102, 1.2, 'AMO'),
        (103, 0.8, 'ATE'),
        (104, NULL, 'APO');
""")

conn.execute("""
    CREATE TABLE current_snapshot (
        asteroid_id INTEGER,
        diameter_km DOUBLE,
        orbital_class VARCHAR
    );

    INSERT INTO current_snapshot VALUES
        (101, 0.6, 'APO'),
        (102, 1.2, 'AMO'),
        (104, 0.3, 'APO'),
        (105, 2.1, 'AMO');
""")

print("\n--- Row Hashing ---")

result = conn.execute("""
    SELECT
        asteroid_id,
        diameter_km,
        orbital_class,

        MD5(CAST(asteroid_id AS VARCHAR))
            AS surrogate_key,

        MD5(
            TO_JSON(
                STRUCT_PACK(
                    diameter_km := diameter_km,
                    orbital_class := orbital_class
                )
            )
        ) AS row_hash

    FROM previous_snapshot
    ORDER BY asteroid_id
""").df()

print(result.to_string(index=False))


print("\n--- Hash-based Change Data Capture ---")

changes = conn.execute("""
    WITH previous_hashed AS (

        SELECT
            *,
            MD5(
                TO_JSON(
                    STRUCT_PACK(
                        diameter_km := diameter_km,
                        orbital_class := orbital_class
                    )
                )
            ) AS row_hash

        FROM previous_snapshot

    ),

    current_hashed AS (

        SELECT
            *,
            MD5(
                TO_JSON(
                    STRUCT_PACK(
                        diameter_km := diameter_km,
                        orbital_class := orbital_class
                    )
                )
            ) AS row_hash

        FROM current_snapshot

    )

    SELECT
        COALESCE(
            p.asteroid_id,
            c.asteroid_id
        ) AS asteroid_id,

        p.row_hash AS previous_hash,
        c.row_hash AS current_hash,

        CASE
            WHEN p.asteroid_id IS NULL
                THEN 'INSERT'

            WHEN c.asteroid_id IS NULL
                THEN 'DELETE'

            WHEN p.row_hash IS DISTINCT FROM c.row_hash
                THEN 'UPDATE'

            ELSE 'UNCHANGED'
        END AS change_type

    FROM previous_hashed AS p

    FULL OUTER JOIN current_hashed AS c
        ON p.asteroid_id = c.asteroid_id

    ORDER BY asteroid_id

""").df()

print(changes.to_string(index=False))

print("\n--- Change summary ---")
print(changes["change_type"].value_counts())


conn.close()
