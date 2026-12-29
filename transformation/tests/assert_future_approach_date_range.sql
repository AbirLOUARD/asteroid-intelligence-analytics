SELECT *

FROM {{ ref('stg_future_close_approaches') }}

WHERE close_approach_at < MAKE_DATE(YEAR(CURRENT_DATE) + 1, 1, 1)

   OR close_approach_at >= MAKE_DATE(YEAR(CURRENT_DATE) + 10, 1, 1)