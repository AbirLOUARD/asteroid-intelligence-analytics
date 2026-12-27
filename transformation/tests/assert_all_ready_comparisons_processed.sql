
SELECT
    p.comparison_id

FROM {{ ref('int_asteroid_snapshot_pairs') }} AS p

LEFT JOIN {{ ref('mart_asteroid_changes_history') }} AS h
    ON p.comparison_id = h.comparison_id

WHERE p.comparison_status = 'READY'
    AND h.comparison_id IS NULL
