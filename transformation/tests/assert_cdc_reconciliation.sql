
WITH changes AS (

    SELECT *
    FROM {{ ref('int_asteroid_changes') }}

),

summary AS (

    SELECT

        MAX(previous_run_id) AS previous_run_id,
        MAX(current_run_id) AS current_run_id,

        COUNT(*) FILTER (
            WHERE change_type IN (
                'UPDATE', 'DELETE', 'UNCHANGED'
            )
        ) AS previous_count,

        COUNT(*) FILTER (
            WHERE change_type IN (
                'UPDATE', 'INSERT', 'UNCHANGED'
            )
        ) AS current_count

    FROM changes

),

metadata AS (

    SELECT *
    FROM {{ source('bronze', 'raw_ingestion_metadata') }}

    WHERE source_name = 'SBDB'
        AND status = 'SUCCESS'

)

SELECT

    s.previous_count,
    p.row_count AS expected_previous_count,

    s.current_count,
    c.row_count AS expected_current_count

FROM summary AS s

LEFT JOIN metadata AS p
    ON s.previous_run_id = p.run_id

LEFT JOIN metadata AS c
    ON s.current_run_id = c.run_id

WHERE s.previous_count IS DISTINCT FROM p.row_count

    OR s.current_count IS DISTINCT FROM c.row_count
