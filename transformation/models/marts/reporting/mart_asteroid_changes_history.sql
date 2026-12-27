
{{ config(
    materialized='incremental',
    incremental_strategy='merge',
    unique_key='comparison_id'
) }}

WITH pending_pairs AS (

    SELECT pairs.*

    FROM {{ ref('int_asteroid_snapshot_pairs') }} AS pairs

    WHERE comparison_status = 'READY'

    {% if is_incremental() %}

        AND NOT EXISTS (
            SELECT 1
            FROM {{ this }} AS target
            WHERE target.comparison_id = pairs.comparison_id
        )

    {% endif %}

),

history AS (

    SELECT *
    FROM {{ ref('stg_asteroid_history') }}

),

previous_snapshots AS (

    SELECT
        p.comparison_id,
        h.*

    FROM pending_pairs AS p

    INNER JOIN history AS h
        ON h.run_id = p.previous_run_id

),

current_snapshots AS (

    SELECT
        p.comparison_id,
        h.*

    FROM pending_pairs AS p

    INNER JOIN history AS h
        ON h.run_id = p.current_run_id

),

changes AS (

    SELECT

        COALESCE(
            p.comparison_id,
            c.comparison_id
        ) AS comparison_id,

        COALESCE(
            p.asteroid_id,
            c.asteroid_id
        ) AS asteroid_id,

        CASE
            WHEN p.asteroid_id IS NULL THEN 'INSERT'
            WHEN c.asteroid_id IS NULL THEN 'DELETE'
            WHEN p.row_hash IS DISTINCT FROM c.row_hash
                THEN 'UPDATE'
            ELSE 'UNCHANGED'
        END AS change_type,

        p.diameter_km AS previous_diameter_km,
        c.diameter_km AS current_diameter_km,

        p.is_potentially_hazardous AS previous_pha,
        c.is_potentially_hazardous AS current_pha,

        p.orbital_class AS previous_orbital_class,
        c.orbital_class AS current_orbital_class

    FROM previous_snapshots AS p

    FULL OUTER JOIN current_snapshots AS c

        ON p.comparison_id = c.comparison_id
        AND p.asteroid_id = c.asteroid_id

),

aggregated AS (

    SELECT

        comparison_id,

        COUNT(*) AS compared_asteroids,

        COUNT(*) FILTER (
            WHERE change_type = 'INSERT'
        ) AS inserted_asteroids,

        COUNT(*) FILTER (
            WHERE change_type = 'DELETE'
        ) AS deleted_asteroids,

        COUNT(*) FILTER (
            WHERE change_type = 'UPDATE'
        ) AS updated_asteroids,

        COUNT(*) FILTER (
            WHERE change_type = 'UNCHANGED'
        ) AS unchanged_asteroids,

        COUNT(*) FILTER (
            WHERE change_type = 'UPDATE'
            AND previous_diameter_km
                IS DISTINCT FROM current_diameter_km
        ) AS diameter_changes,

        COUNT(*) FILTER (
            WHERE change_type = 'UPDATE'
            AND previous_pha
                IS DISTINCT FROM current_pha
        ) AS pha_changes,

        COUNT(*) FILTER (
            WHERE change_type = 'UPDATE'
            AND previous_orbital_class
                IS DISTINCT FROM current_orbital_class
        ) AS orbital_class_changes,

        COUNT(*) FILTER (
            WHERE change_type = 'UPDATE'
            AND previous_diameter_km IS NULL
            AND current_diameter_km IS NOT NULL
        ) AS newly_available_diameters

    FROM changes

    GROUP BY comparison_id

),

final AS (

    SELECT

        p.comparison_id,

        p.previous_run_id,
        p.current_run_id,

        p.previous_ingested_at,
        p.current_ingested_at,

        p.previous_row_count,
        p.current_row_count,

        a.compared_asteroids,
        a.inserted_asteroids,
        a.deleted_asteroids,
        a.updated_asteroids,
        a.unchanged_asteroids,

        a.diameter_changes,
        a.pha_changes,
        a.orbital_class_changes,
        a.newly_available_diameters,

        a.inserted_asteroids
            - a.deleted_asteroids AS net_catalog_growth,

        ROUND(
            100.0 * (
                a.inserted_asteroids
                + a.deleted_asteroids
                + a.updated_asteroids
            )
            / NULLIF(a.compared_asteroids, 0),
            4
        ) AS change_rate_pct

    FROM pending_pairs AS p

    INNER JOIN aggregated AS a
        ON p.comparison_id = a.comparison_id

)

SELECT *
FROM final
