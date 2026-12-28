
WITH source AS (

    SELECT *
    FROM {{ source('bronze', 'raw_asteroid_trajectories') }}

),

typed AS (

    SELECT
        CAST(asteroid_id AS BIGINT) AS asteroid_id,
        TRIM(asteroid_designation) AS asteroid_designation,

        CAST(
            julian_date_tdb AS DECIMAL(20, 12)
        ) AS julian_date_tdb,

        STRPTIME(
            REPLACE(calendar_date_tdb, 'A.D. ', ''),
            '%Y-%b-%d %H:%M:%S.%f'
        ) AS trajectory_at_tdb,

        CAST(x_km AS DOUBLE) AS x_km,
        CAST(y_km AS DOUBLE) AS y_km,
        CAST(z_km AS DOUBLE) AS z_km,

        CAST(vx_km_s AS DOUBLE) AS vx_km_s,
        CAST(vy_km_s AS DOUBLE) AS vy_km_s,
        CAST(vz_km_s AS DOUBLE) AS vz_km_s,

        reference_frame,
        center_body,
        time_scale,
        api_version,
        orbital_solution,
        run_id,
        ingested_at

    FROM source

),

physical_metrics AS (

    SELECT
        *,

        SQRT(
            POWER(x_km, 2)
            + POWER(y_km, 2)
            + POWER(z_km, 2)
        ) AS distance_km,

        SQRT(
            POWER(vx_km_s, 2)
            + POWER(vy_km_s, 2)
            + POWER(vz_km_s, 2)
        ) AS velocity_km_s

    FROM typed

)

SELECT
    *,

    distance_km - 6371.0 AS altitude_km,

    {{ au_to_lunar_distance('distance_km / 149597870.7') }}
        AS distance_ld,

    {{ km_s_to_km_h('velocity_km_s') }}
        AS velocity_km_h,

    (
        x_km * vx_km_s
        + y_km * vy_km_s
        + z_km * vz_km_s
    ) / NULLIF(distance_km, 0)
        AS radial_velocity_km_s

FROM physical_metrics
