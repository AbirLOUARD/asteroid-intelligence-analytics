SELECT *
FROM {{ ref('mart_data_quality') }}

WHERE affected_rows < 0
    OR affected_rows > total_rows
    OR affected_percentage < 0
    OR affected_percentage > 100
    OR affected_percentage IS NULL