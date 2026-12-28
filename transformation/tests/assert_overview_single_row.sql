SELECT COUNT(*) AS row_count

FROM {{ ref('mart_overview') }}

HAVING COUNT(*) != 1