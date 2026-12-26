WITH close_approaches AS (

    SELECT *
    FROM {{ ref('int_close_approaches_enriched') }}

),

asteroids AS (

    SELECT *
    FROM {{ ref('dim_asteroid') }}

),

dates AS (

    SELECT *
    FROM {{ ref('dim_date') }}

),

final AS (

    SELECT

        {{ generate_surrogate_key([
            'ca.asteroid_id',
            'ca.julian_date'
        ]) }} AS close_approach_key,

        a.asteroid_key,
        d.date_key,

        ca.orbit_id,
        ca.julian_date,
        ca.close_approach_at,

        ca.distance_au,
        ca.distance_km,
        ca.distance_ld,

        ca.min_distance_km,
        ca.max_distance_km,

        ca.relative_velocity_km_s,
        ca.relative_velocity_km_h,
        ca.hyperbolic_velocity_km_s,

        ca.time_uncertainty,

        1 AS approach_count

    FROM close_approaches AS ca

    LEFT JOIN asteroids AS a
        ON ca.asteroid_id = a.asteroid_id

    LEFT JOIN dates AS d
        ON CAST(ca.close_approach_at AS DATE)
            = d.full_date

)

SELECT *
FROM final