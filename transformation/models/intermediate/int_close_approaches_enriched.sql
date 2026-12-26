WITH close_approaches AS (

    SELECT *
    FROM {{ ref('stg_close_approaches') }}

),

asteroids AS (

    SELECT *
    FROM {{ ref('stg_asteroids') }}

),

enriched AS (

    SELECT
        ca.*,

        a.asteroid_id,
        a.asteroid_name,
        a.orbital_class,
        a.is_potentially_hazardous,
        a.is_near_earth_object,

        a.diameter_km,

        a.absolute_magnitude
            AS catalog_absolute_magnitude,

        {{ au_to_km('ca.distance_au') }}
            AS distance_km,

        {{ au_to_km('ca.min_distance_au') }}
            AS min_distance_km,

        {{ au_to_km('ca.max_distance_au') }}
            AS max_distance_km,

        {{ au_to_lunar_distance('ca.distance_au') }}
            AS distance_ld,

        {{ km_s_to_km_h('ca.relative_velocity_km_s') }}
            AS relative_velocity_km_h,

        CASE
            WHEN a.diameter_km IS NULL
                AND a.absolute_magnitude IS NOT NULL
            THEN
                {{ estimate_asteroid_diameter(
                    'a.absolute_magnitude'
                ) }}
        END AS estimated_diameter_km,

        CASE
            WHEN a.diameter_km IS NULL
                AND a.absolute_magnitude IS NOT NULL
            THEN 0.14
        END AS assumed_albedo

    FROM close_approaches AS ca

    LEFT JOIN asteroids AS a
        ON ca.asteroid_designation
            = a.asteroid_designation

),

final AS (

    SELECT
        *,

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