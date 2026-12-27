
WITH source_data AS (

    SELECT *
    FROM {{ source('bronze', 'raw_asteroids_history') }}

),

renamed AS (

    SELECT
        run_id,
        ingested_at,

        CAST(spkid AS BIGINT) AS asteroid_id,
        TRIM(pdes) AS asteroid_designation,
        TRIM(full_name) AS asteroid_name,

        CAST(diameter AS DOUBLE) AS diameter_km,
        CAST(H AS DOUBLE) AS absolute_magnitude,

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

        class AS orbital_class

    FROM source_data

),

hashed AS (

    SELECT
        *,

        {{ generate_row_hash([
            'asteroid_designation',
            'asteroid_name',
            'diameter_km',
            'absolute_magnitude',
            'is_potentially_hazardous',
            'is_near_earth_object',
            'orbital_class'
        ]) }} AS row_hash

    FROM renamed

)

SELECT *
FROM hashed
