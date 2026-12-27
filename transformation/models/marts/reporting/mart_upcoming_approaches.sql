
WITH future_approaches AS (

    SELECT *
    FROM {{ ref('int_future_close_approaches_enriched') }}

),

asteroids AS (

    SELECT *
    FROM {{ ref('dim_asteroid') }}

),

forecast_metadata AS (

    SELECT
        run_id,
        ingested_at

    FROM {{ source('bronze', 'raw_ingestion_metadata') }}

    WHERE source_name = 'CAD_FUTURE'
        AND status = 'SUCCESS'

    ORDER BY ingested_at DESC, run_id DESC

    LIMIT 1

),

enriched AS (

    SELECT

        {{ generate_surrogate_key([
            'a.asteroid_id',
            'f.julian_date'
        ]) }} AS future_approach_key,

        a.asteroid_key,
        a.asteroid_id,
        a.asteroid_name,
        f.asteroid_designation,

        a.orbital_class,
        a.is_potentially_hazardous,

        a.diameter_km,
        a.estimated_diameter_km,
        a.best_available_diameter_km,
        a.diameter_method,

        f.orbit_id,
        f.julian_date,
        f.close_approach_at,

        YEAR(f.close_approach_at) AS approach_year,
        MONTH(f.close_approach_at) AS approach_month,

        f.distance_au,
        f.distance_km,
        f.distance_ld,
        f.min_distance_km,
        f.max_distance_km,

        f.relative_velocity_km_s,
        f.relative_velocity_km_h,
        f.hyperbolic_velocity_km_s,

        f.time_uncertainty,
        f.time_uncertainty_minutes,
        f.time_uncertainty_operator,

        CASE
            WHEN f.distance_ld < 1
                THEN 'within_lunar_distance'
            WHEN f.distance_ld < 5
                THEN '1_to_5_ld'
            WHEN f.distance_ld < 10
                THEN '5_to_10_ld'
            ELSE '10_plus_ld'
        END AS proximity_category,

        m.run_id AS forecast_run_id,
        m.ingested_at AS forecast_ingested_at,

        1 AS approach_count

    FROM future_approaches AS f

    LEFT JOIN asteroids AS a
        ON f.asteroid_designation = a.asteroid_designation

    CROSS JOIN forecast_metadata AS m

)

SELECT

    *,

    ROW_NUMBER() OVER (
        ORDER BY close_approach_at, future_approach_key
    ) AS chronological_rank,

    ROW_NUMBER() OVER (
        ORDER BY distance_km, future_approach_key
    ) AS proximity_rank

FROM enriched
