WITH source_data AS (

    SELECT *
    FROM {{ source('bronze', 'raw_close_approaches') }}

),

renamed AS (

    SELECT
        TRIM(des) AS asteroid_designation,
        orbit_id,

        CAST(jd AS DECIMAL(20, 12))
            AS julian_date,

        STRPTIME(cd, '%Y-%b-%d %H:%M')
            AS close_approach_at,

        CAST(dist AS DOUBLE)
            AS distance_au,

        CAST(dist_min AS DOUBLE)
            AS min_distance_au,

        CAST(dist_max AS DOUBLE)
            AS max_distance_au,

        CAST(v_rel AS DOUBLE)
            AS relative_velocity_km_s,

        CAST(v_inf AS DOUBLE)
            AS hyperbolic_velocity_km_s,

        t_sigma_f AS time_uncertainty,

        CAST(h AS DOUBLE)
            AS absolute_magnitude

    FROM source_data

)

SELECT *
FROM renamed