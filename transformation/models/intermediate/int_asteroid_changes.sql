
WITH history AS (

    SELECT *
    FROM {{ ref('stg_asteroid_history') }}

),

snapshot_runs AS (

    SELECT DISTINCT
        run_id,
        ingested_at

    FROM history

),

successful_runs AS (

    SELECT
        s.run_id,
        s.ingested_at,
        m.request_params

    FROM snapshot_runs AS s

    INNER JOIN
        {{ source('bronze', 'raw_ingestion_metadata') }} AS m

        ON s.run_id = m.run_id

    WHERE m.source_name = 'SBDB'
        AND m.status = 'SUCCESS'

),

ranked_snapshots AS (

    SELECT
        *,

        ROW_NUMBER() OVER (
            ORDER BY ingested_at DESC, run_id DESC
        ) AS snapshot_rank

    FROM successful_runs

),

comparison AS (

    SELECT
        p.run_id AS previous_run_id,
        c.run_id AS current_run_id,
        p.ingested_at AS previous_ingested_at,
        c.ingested_at AS current_ingested_at

    FROM ranked_snapshots AS p

    CROSS JOIN ranked_snapshots AS c

    WHERE p.snapshot_rank = 2
        AND c.snapshot_rank = 1
        AND p.request_params = c.request_params

),

previous_snapshot AS (

    SELECT h.*

    FROM history AS h

    INNER JOIN comparison AS r
        ON h.run_id = r.previous_run_id

),

current_snapshot AS (

    SELECT h.*

    FROM history AS h

    INNER JOIN comparison AS r
        ON h.run_id = r.current_run_id

),

changes AS (

    SELECT

        COALESCE(
            p.asteroid_id,
            c.asteroid_id
        ) AS asteroid_id,

        COALESCE(
            c.asteroid_name,
            p.asteroid_name
        ) AS asteroid_name,

        p.row_hash AS previous_row_hash,
        c.row_hash AS current_row_hash,

        p.diameter_km AS previous_diameter_km,
        c.diameter_km AS current_diameter_km,

        p.orbital_class AS previous_orbital_class,
        c.orbital_class AS current_orbital_class,

        p.is_potentially_hazardous AS previous_pha,
        c.is_potentially_hazardous AS current_pha,

        CASE
            WHEN p.asteroid_id IS NULL
                THEN 'INSERT'

            WHEN c.asteroid_id IS NULL
                THEN 'DELETE'

            WHEN p.row_hash IS DISTINCT FROM c.row_hash
                THEN 'UPDATE'

            ELSE 'UNCHANGED'

        END AS change_type,

        CASE
            WHEN p.asteroid_id IS NOT NULL
                AND c.asteroid_id IS NOT NULL

            THEN p.diameter_km
                IS DISTINCT FROM c.diameter_km

            ELSE FALSE

        END AS diameter_changed,

        CASE
            WHEN p.asteroid_id IS NOT NULL
                AND c.asteroid_id IS NOT NULL

            THEN p.is_potentially_hazardous
                IS DISTINCT FROM c.is_potentially_hazardous

            ELSE FALSE

        END AS pha_changed,

        CASE
            WHEN p.asteroid_id IS NOT NULL
                AND c.asteroid_id IS NOT NULL

            THEN p.orbital_class
                IS DISTINCT FROM c.orbital_class

            ELSE FALSE

        END AS orbital_class_changed

    FROM previous_snapshot AS p

    FULL OUTER JOIN current_snapshot AS c
        ON p.asteroid_id = c.asteroid_id

)

SELECT
    changes.*,
    comparison.*

FROM changes
CROSS JOIN comparison
