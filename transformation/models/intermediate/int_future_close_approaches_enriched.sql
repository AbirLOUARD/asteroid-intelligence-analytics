
WITH future_approaches AS (

    SELECT *
    FROM {{ ref('stg_future_close_approaches') }}

),

enriched AS (

    SELECT

        *,

        {{ au_to_km('distance_au') }}
            AS distance_km,

        {{ au_to_km('min_distance_au') }}
            AS min_distance_km,

        {{ au_to_km('max_distance_au') }}
            AS max_distance_km,

        {{ au_to_lunar_distance('distance_au') }}
            AS distance_ld,

        {{ km_s_to_km_h('relative_velocity_km_s') }}
            AS relative_velocity_km_h,

        {{ parse_time_uncertainty_minutes('time_uncertainty') }}
            AS time_uncertainty_minutes,

        {{ parse_time_uncertainty_operator('time_uncertainty') }}
            AS time_uncertainty_operator

    FROM future_approaches

)

SELECT *
FROM enriched
