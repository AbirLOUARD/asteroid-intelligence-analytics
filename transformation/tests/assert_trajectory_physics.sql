
SELECT *
FROM {{ ref('stg_asteroid_trajectories') }}

WHERE
    NOT ISFINITE(distance_km)

    OR NOT ISFINITE(velocity_km_s)

    OR NOT ISFINITE(radial_velocity_km_s)

    OR distance_km <= 0

    OR velocity_km_s < 0

    OR ABS(radial_velocity_km_s) > velocity_km_s + 0.000001

    OR ABS(
        altitude_km - (distance_km - 6371.0)
    ) > 0.000001

    OR ABS(
        distance_ld - distance_km / 384400.0
    ) > 0.000001
