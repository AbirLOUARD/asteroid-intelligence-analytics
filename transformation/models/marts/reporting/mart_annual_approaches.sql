WITH approaches AS (

    SELECT *
    FROM {{ ref('fct_close_approaches') }}

),

dates AS (

    SELECT *
    FROM {{ ref('dim_date') }}

),

asteroids AS (

    SELECT *
    FROM {{ ref('dim_asteroid') }}

),

annual_statistics AS (

    SELECT

        d.year,

        COALESCE(SUM(f.approach_count), 0)
            AS total_approaches,

        COUNT(DISTINCT f.asteroid_key)
            AS unique_asteroids,

        MIN(f.distance_km)
            AS closest_approach_km,

        AVG(f.distance_km)
            AS avg_distance_km,

        AVG(f.relative_velocity_km_h)
            AS avg_velocity_km_h,

        MAX(f.relative_velocity_km_h)
            AS max_velocity_km_h,

        COUNT(*) FILTER (
            WHERE a.is_potentially_hazardous = TRUE
        ) AS pha_approaches,

        COUNT(*) FILTER (
            WHERE f.close_approach_key IS NOT NULL
                AND a.is_potentially_hazardous IS NULL
        ) AS unknown_pha_approaches,

        COUNT(*) FILTER (
            WHERE f.distance_ld < 1
        ) AS approaches_within_one_ld

    FROM dates AS d

    LEFT JOIN approaches AS f
        ON d.date_key = f.date_key

    LEFT JOIN asteroids AS a
        ON f.asteroid_key = a.asteroid_key

    GROUP BY d.year

),

previous_year AS (

    SELECT

        *,

        LAG(total_approaches) OVER (
            ORDER BY year
        ) AS previous_year_approaches

    FROM annual_statistics

),

final AS (

    SELECT

        *,

        ROUND(
            100.0
            * (total_approaches - previous_year_approaches)
            / NULLIF(previous_year_approaches, 0),
            2
        ) AS yoy_growth_pct,

        ROUND(
            100.0 * pha_approaches
            / NULLIF(total_approaches, 0),
            2
        ) AS pha_approaches_pct

    FROM previous_year

)

SELECT *
FROM final