SELECT
    asteroid_designation,
    julian_date,
    COUNT(*) AS occurrence_count

FROM {{ ref('stg_future_close_approaches') }}

GROUP BY
    asteroid_designation,
    julian_date

HAVING COUNT(*) > 1