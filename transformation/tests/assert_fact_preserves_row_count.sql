WITH silver AS (

    SELECT COUNT(*) AS row_count
    FROM {{ ref('int_close_approaches_enriched') }}

),

gold AS (

    SELECT COUNT(*) AS row_count
    FROM {{ ref('fct_close_approaches') }}

)

SELECT
    silver.row_count AS silver_count,
    gold.row_count AS gold_count

FROM silver
CROSS JOIN gold

WHERE silver.row_count != gold.row_count