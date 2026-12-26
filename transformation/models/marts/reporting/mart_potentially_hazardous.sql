WITH hazardous_asteroids AS (

    SELECT *
    FROM {{ ref('dim_asteroid') }}
    WHERE is_potentially_hazardous = TRUE

),

statistics AS (

    SELECT *
    FROM {{ ref('mart_asteroid_statistics') }}

),

final AS (

    SELECT

        a.asteroid_key,
        a.asteroid_id,
        a.asteroid_name,
        a.orbital_class,
        a.absolute_magnitude,
        a.diameter_km,
        a.estimated_diameter_km,
        a.best_available_diameter_km,
        a.diameter_method,
        a.is_potentially_hazardous,

        COALESCE(s.total_approaches, 0)
            AS total_approaches,

        s.first_approach_at,
        s.last_approach_at,
        s.closest_approach_km,
        s.closest_approach_ld,
        s.max_velocity_km_h,

        CASE
            WHEN a.best_available_diameter_km IS NULL
                THEN 'unknown'
            WHEN a.best_available_diameter_km < 0.14
                THEN 'under_140m'
            WHEN a.best_available_diameter_km < 1
                THEN '140m_to_1km'
            WHEN a.best_available_diameter_km < 10
                THEN '1km_to_10km'
            ELSE '10km_plus'
        END AS diameter_category

    FROM hazardous_asteroids AS a

    LEFT JOIN statistics AS s
        ON a.asteroid_key = s.asteroid_key

)

SELECT *
FROM final