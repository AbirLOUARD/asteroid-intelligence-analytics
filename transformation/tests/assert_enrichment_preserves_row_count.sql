WITH staging AS (

    SELECT COUNT(*) AS row_count
    FROM {{ ref('stg_close_approaches') }}

),

enriched AS (

    SELECT COUNT(*) AS row_count
    FROM {{ ref('int_close_approaches_enriched') }}

)

SELECT
    staging.row_count AS staging_count,
    enriched.row_count AS enriched_count

FROM staging
CROSS JOIN enriched

WHERE staging.row_count != enriched.row_count