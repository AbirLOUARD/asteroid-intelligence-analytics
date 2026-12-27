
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

print("\n--- Previous snapshot ---")
print(conn.execute("""
    SELECT * FROM previous_snapshot
""").df())

print("\n--- Current snapshot ---")
print(conn.execute("""
    SELECT * FROM current_snapshot
""").df())

print("\n--- Change Data Capture ---")

changes = conn.execute("""
    SELECT
        COALESCE(
            p.asteroid_id,
            c.asteroid_id
        ) AS asteroid_id,

        p.diameter_km AS previous_diameter,
        c.diameter_km AS current_diameter,

        CASE
            WHEN p.asteroid_id IS NULL
                THEN 'INSERT'

            WHEN c.asteroid_id IS NULL
                THEN 'DELETE'

            WHEN p.diameter_km
                IS DISTINCT FROM c.diameter_km
                OR p.orbital_class
                IS DISTINCT FROM c.orbital_class
                THEN 'UPDATE'

            ELSE 'UNCHANGED'
        END AS change_type

    FROM previous_snapshot AS p

    FULL OUTER JOIN current_snapshot AS c
        ON p.asteroid_id = c.asteroid_id

    ORDER BY asteroid_id
""").df()

print(changes)

print("\n--- Change summary ---")
print(changes["change_type"].value_counts())

conn.close()
