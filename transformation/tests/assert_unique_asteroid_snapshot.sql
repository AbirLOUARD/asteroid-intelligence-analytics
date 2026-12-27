SELECT
    run_id,
    asteroid_id,
    COUNT(*) AS duplicate_count

FROM {{ ref('stg_asteroid_history') }}

GROUP BY
    run_id,
    asteroid_id

HAVING COUNT(*) > 1