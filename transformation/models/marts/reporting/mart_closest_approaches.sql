WITH enriched AS (

    SELECT

        f.close_approach_key,
        f.close_approach_at,

        a.asteroid_id,
        a.asteroid_name,
        a.orbital_class,
        a.is_potentially_hazardous,
        a.best_available_diameter_km,
        a.diameter_method,

        f.distance_km,
        f.distance_ld,
        f.relative_velocity_km_h,

        CASE
            WHEN f.distance_ld < 1
                THEN 'within_lunar_distance'

            WHEN f.distance_ld < 5
                THEN '1_to_5_ld'

            WHEN f.distance_ld < 10
                THEN '5_to_10_ld'

            ELSE '10_plus_ld'

        END AS proximity_category

    FROM {{ ref('fct_close_approaches') }} AS f

    JOIN {{ ref('dim_asteroid') }} AS a
        ON f.asteroid_key = a.asteroid_key

),

ranked AS (

    SELECT

        *,

        ROW_NUMBER() OVER (
            ORDER BY
                distance_km,
                close_approach_key
        ) AS proximity_rank

    FROM enriched

)

SELECT *
FROM ranked