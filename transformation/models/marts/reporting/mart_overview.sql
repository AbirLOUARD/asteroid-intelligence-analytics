WITH asteroids AS (

    SELECT *
    FROM {{ ref('dim_asteroid') }}

),

historical AS (

    SELECT *
    FROM {{ ref('fct_close_approaches') }}

),

future AS (

    SELECT *
    FROM {{ ref('mart_upcoming_approaches') }}

),

asteroid_metrics AS (

    SELECT
        COUNT(*) AS total_asteroids,

        COUNT(*) FILTER (
            WHERE is_potentially_hazardous = TRUE
        ) AS total_pha,

        COUNT(*) FILTER (
            WHERE diameter_method = 'catalog_reported'
        ) AS catalog_diameter_count,

        COUNT(*) FILTER (
            WHERE diameter_method = 'estimated'
        ) AS estimated_diameter_count,

        COUNT(*) FILTER (
            WHERE diameter_method = 'unknown'
        ) AS unknown_diameter_count

    FROM asteroids

),

historical_metrics AS (

    SELECT
        COUNT(*) AS total_historical_approaches,

        COUNT(DISTINCT asteroid_key)
            AS unique_historical_asteroids,

        MIN(distance_km)
            AS closest_historical_approach_km,

        MAX(relative_velocity_km_h)
            AS max_historical_velocity_km_h

    FROM historical

),

future_metrics AS (

    SELECT
        COUNT(*) AS total_future_approaches,

        COUNT(DISTINCT asteroid_id)
            AS unique_future_asteroids,

        COUNT(*) FILTER (
            WHERE distance_ld < 1
        ) AS future_approaches_within_one_ld,

        MIN(distance_km)
            AS closest_future_approach_km

    FROM future

)

SELECT
    a.*,
    h.*,
    f.*

FROM asteroid_metrics AS a
CROSS JOIN historical_metrics AS h
CROSS JOIN future_metrics AS f