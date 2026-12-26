SELECT *

FROM {{ ref('fct_close_approaches') }}

WHERE
    distance_km <= 0

    OR min_distance_km < 0

    OR distance_km < min_distance_km

    OR distance_km > max_distance_km