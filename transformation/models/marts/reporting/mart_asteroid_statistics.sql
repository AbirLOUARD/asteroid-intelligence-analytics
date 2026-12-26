WITH approaches AS (

    SELECT *
    FROM {{ ref('fct_close_approaches') }}

),

asteroids AS (

    SELECT *
    FROM {{ ref('dim_asteroid') }}

),

statistics AS (

    SELECT

        asteroid_key,

        SUM(approach_count)
            AS total_approaches,

        MIN(close_approach_at)
            AS first_approach_at,

        MAX(close_approach_at)
            AS last_approach_at,

        MIN(distance_km)
            AS closest_approach_km,

        MIN(distance_ld)
            AS closest_approach_ld,

        AVG(distance_km)
            AS avg_distance_km,

        AVG(relative_velocity_km_h)
            AS avg_velocity_km_h,

        MAX(relative_velocity_km_h)
            AS max_velocity_km_h

    FROM approaches

    GROUP BY asteroid_key

),

final AS (

    SELECT

        a.asteroid_key,
        a.asteroid_id,
        a.asteroid_designation,
        a.asteroid_name,
        a.orbital_class,
        a.is_potentially_hazardous,
        a.best_available_diameter_km,
        a.diameter_method,

        s.total_approaches,
        s.first_approach_at,
        s.last_approach_at,
        s.closest_approach_km,
        s.closest_approach_ld,
        s.avg_distance_km,
        s.avg_velocity_km_h,
        s.max_velocity_km_h,

        s.total_approaches > 1
            AS is_recurring_asteroid

    FROM statistics AS s

    JOIN asteroids AS a
        ON s.asteroid_key = a.asteroid_key

)

SELECT *
FROM final