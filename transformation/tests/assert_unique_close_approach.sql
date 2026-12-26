SELECT
    asteroid_designation,
    julian_date,
    COUNT(*) AS duplicate_count

FROM {{ ref('stg_close_approaches') }}

GROUP BY
    asteroid_designation,
    julian_date

HAVING COUNT(*) > 1