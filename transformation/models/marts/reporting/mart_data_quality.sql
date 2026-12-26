WITH asteroids AS (

    SELECT *
    FROM {{ ref('dim_asteroid') }}

),

approaches AS (

    SELECT *
    FROM {{ ref('fct_close_approaches') }}

),

metrics AS (

    SELECT
        'asteroids' AS dataset,
        'missing_catalog_diameter' AS metric_name,
        COUNT(*) FILTER (
            WHERE diameter_km IS NULL
        ) AS affected_rows,
        COUNT(*) AS total_rows
    FROM asteroids

    UNION ALL

    SELECT
        'asteroids',
        'estimated_diameter',
        COUNT(*) FILTER (
            WHERE diameter_method = 'estimated'
        ),
        COUNT(*)
    FROM asteroids

    UNION ALL

    SELECT
        'asteroids',
        'unknown_diameter',
        COUNT(*) FILTER (
            WHERE best_available_diameter_km IS NULL
        ),
        COUNT(*)
    FROM asteroids

    UNION ALL

    SELECT
        'asteroids',
        'unknown_pha_classification',
        COUNT(*) FILTER (
            WHERE is_potentially_hazardous IS NULL
        ),
        COUNT(*)
    FROM asteroids

    UNION ALL

    SELECT
        'close_approaches',
        'missing_hyperbolic_velocity',
        COUNT(*) FILTER (
            WHERE hyperbolic_velocity_km_s IS NULL
        ),
        COUNT(*)
    FROM approaches

    UNION ALL

    SELECT
        'close_approaches',
        'missing_asteroid_key',
        COUNT(*) FILTER (
            WHERE asteroid_key IS NULL
        ),
        COUNT(*)
    FROM approaches

)

SELECT
    *,
    ROUND(
        100.0 * affected_rows
        / NULLIF(total_rows, 0),
        4
    ) AS affected_percentage

FROM metrics