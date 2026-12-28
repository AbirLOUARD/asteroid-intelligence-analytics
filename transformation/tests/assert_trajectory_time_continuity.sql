
WITH ordered_positions AS (

    SELECT
        asteroid_id,
        trajectory_at_tdb,

        LAG(trajectory_at_tdb) OVER (
            PARTITION BY asteroid_id
            ORDER BY trajectory_at_tdb
        ) AS previous_position_at

    FROM {{ ref('stg_asteroid_trajectories') }}

)

SELECT *
FROM ordered_positions

WHERE previous_position_at IS NOT NULL

AND DATE_DIFF(
    'second',
    previous_position_at,
    trajectory_at_tdb
) != 300
