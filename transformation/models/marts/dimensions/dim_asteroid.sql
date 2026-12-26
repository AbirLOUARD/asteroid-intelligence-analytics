WITH asteroids AS (

    SELECT *
    FROM {{ ref('stg_asteroids') }}

),

enriched AS (

    SELECT
        *,

        CASE
            WHEN diameter_km IS NULL
                AND absolute_magnitude IS NOT NULL
            THEN
                {{ estimate_asteroid_diameter(
                    'absolute_magnitude'
                ) }}
        END AS estimated_diameter_km,

        CASE
            WHEN diameter_km IS NULL
                AND absolute_magnitude IS NOT NULL
            THEN 0.14
        END AS assumed_albedo

    FROM asteroids

),

final AS (

    SELECT

        {{ generate_surrogate_key(['asteroid_id']) }}
            AS asteroid_key,

        asteroid_id,
        asteroid_designation,
        asteroid_name,
        orbital_class,
        is_potentially_hazardous,
        is_near_earth_object,
        absolute_magnitude,
        diameter_km,
        estimated_diameter_km,
        assumed_albedo,

        COALESCE(
            diameter_km,
            estimated_diameter_km
        ) AS best_available_diameter_km,

        CASE
            WHEN diameter_km IS NOT NULL
                THEN 'catalog_reported'
            WHEN estimated_diameter_km IS NOT NULL
                THEN 'estimated'
            ELSE 'unknown'
        END AS diameter_method

    FROM enriched

)

SELECT *
FROM final