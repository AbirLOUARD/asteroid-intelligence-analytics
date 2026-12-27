SELECT *

FROM {{ ref('mart_upcoming_approaches') }}

WHERE distance_km IS NULL
    OR min_distance_km IS NULL
    OR max_distance_km IS NULL
    OR distance_km <= 0
    OR min_distance_km < 0
    OR distance_km < min_distance_km
    OR distance_km > max_distance_km