SELECT *

FROM {{ ref('stg_future_close_approaches') }}

WHERE close_approach_at < DATE '2027-01-01'

    OR close_approach_at >= DATE '2036-01-01'