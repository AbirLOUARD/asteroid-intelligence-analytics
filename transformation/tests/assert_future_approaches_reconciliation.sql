WITH bronze AS (

    SELECT COUNT(*) AS total
    FROM {{ source('bronze', 'raw_future_close_approaches') }}

),

silver AS (

    SELECT COUNT(*) AS total
    FROM {{ ref('int_future_close_approaches_enriched') }}

),

gold AS (

    SELECT COUNT(*) AS total
    FROM {{ ref('mart_upcoming_approaches') }}

)

SELECT

    bronze.total AS bronze_count,
    silver.total AS silver_count,
    gold.total AS gold_count

FROM bronze
CROSS JOIN silver
CROSS JOIN gold

WHERE bronze.total IS DISTINCT FROM silver.total

    OR bronze.total IS DISTINCT FROM gold.total