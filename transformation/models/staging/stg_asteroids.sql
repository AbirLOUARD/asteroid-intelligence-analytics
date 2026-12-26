WITH source_data AS (

    SELECT *
    FROM {{ source('bronze', 'raw_asteroids') }}

),

renamed AS (

    SELECT
        CAST(spkid AS BIGINT) AS asteroid_id,

        TRIM(pdes) AS asteroid_designation,

        TRIM(full_name) AS asteroid_name,

        CAST(diameter AS DOUBLE) AS diameter_km,

        CASE
            WHEN pha = 'Y' THEN TRUE
            WHEN pha = 'N' THEN FALSE
            ELSE NULL
        END AS is_potentially_hazardous,

        CASE
            WHEN neo = 'Y' THEN TRUE
            WHEN neo = 'N' THEN FALSE
            ELSE NULL
        END AS is_near_earth_object,

        CAST(H AS DOUBLE) AS absolute_magnitude,

        class AS orbital_class

    FROM source_data

)

SELECT *
FROM renamed