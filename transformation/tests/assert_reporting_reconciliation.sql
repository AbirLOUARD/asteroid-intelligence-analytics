WITH fact AS (

    SELECT SUM(approach_count) AS total
    FROM {{ ref('fct_close_approaches') }}

),

annual AS (

    SELECT SUM(total_approaches) AS total
    FROM {{ ref('mart_annual_approaches') }}

),

asteroids AS (

    SELECT SUM(total_approaches) AS total
    FROM {{ ref('mart_asteroid_statistics') }}

),

closest AS (

    SELECT COUNT(*) AS total
    FROM {{ ref('mart_closest_approaches') }}

)

SELECT

    fact.total AS fact_total,
    annual.total AS annual_total,
    asteroids.total AS asteroid_total,
    closest.total AS closest_total

FROM fact

CROSS JOIN annual
CROSS JOIN asteroids
CROSS JOIN closest

WHERE
    fact.total IS DISTINCT FROM annual.total

    OR fact.total IS DISTINCT FROM asteroids.total

    OR fact.total IS DISTINCT FROM closest.total