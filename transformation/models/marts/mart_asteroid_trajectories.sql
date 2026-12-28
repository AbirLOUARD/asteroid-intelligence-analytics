
WITH trajectories AS (

    SELECT *
    FROM {{ ref('stg_asteroid_trajectories') }}

),

asteroids AS (

    SELECT *
    FROM {{ ref('dim_asteroid') }}

),

enriched AS (

    SELECT
        MD5(
            CAST(t.asteroid_id AS VARCHAR)
            || '|'
            || CAST(t.julian_date_tdb AS VARCHAR)
        ) AS trajectory_key,

        a.asteroid_key,

        t.*,

        a.asteroid_name,
        a.orbital_class,
        a.is_potentially_hazardous,
        a.best_available_diameter_km,

        ROW_NUMBER() OVER (
            PARTITION BY t.asteroid_id
            ORDER BY t.julian_date_tdb
        ) AS position_sequence,

        ROW_NUMBER() OVER (
            PARTITION BY t.asteroid_id
            ORDER BY t.distance_km, t.julian_date_tdb
        ) AS proximity_rank,

        MIN(t.distance_km) OVER (
            PARTITION BY t.asteroid_id
        ) AS closest_sample_distance_km,

        MAX(t.velocity_km_s) OVER (
            PARTITION BY t.asteroid_id
        ) AS max_sample_velocity_km_s

    FROM trajectories AS t

    LEFT JOIN asteroids AS a
        ON t.asteroid_id = a.asteroid_id

)

SELECT
    *,

    proximity_rank = 1 AS is_closest_sample,

    CASE
        WHEN radial_velocity_km_s < 0
            THEN 'approaching'

        WHEN radial_velocity_km_s > 0
            THEN 'receding'

        ELSE 'stationary_radial'
    END AS movement_phase,

    distance_km - closest_sample_distance_km
        AS distance_above_minimum_km

FROM enriched
