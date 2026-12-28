SELECT *

FROM {{ ref('mart_overview') }}

WHERE total_asteroids <= 0

   OR total_pha < 0

   OR total_pha > total_asteroids

   OR total_asteroids IS DISTINCT FROM (
       catalog_diameter_count
       + estimated_diameter_count
       + unknown_diameter_count
   )

   OR unique_historical_asteroids
       > total_historical_approaches

   OR unique_future_asteroids
       > total_future_approaches

   OR future_approaches_within_one_ld
       > total_future_approaches