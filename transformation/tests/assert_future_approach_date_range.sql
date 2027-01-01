WITH request_window AS (

    {{ latest_cad_request_window('CAD_FUTURE') }}

),

future_approaches AS (

    SELECT *
    FROM {{ ref('stg_future_close_approaches') }}

),

invalid_window AS (

    SELECT
        'INVALID_REQUEST_WINDOW' AS failure_reason,
        CAST(NULL AS DATE) AS approach_date

    FROM request_window

    WHERE date_min IS NULL
       OR date_max IS NULL
       OR date_min > date_max

),

invalid_approaches AS (

    SELECT
        'OUTSIDE_REQUEST_WINDOW' AS failure_reason,

        CAST(f.close_approach_at AS DATE)
            AS approach_date

    FROM future_approaches AS f

    CROSS JOIN request_window AS w

    WHERE f.close_approach_at IS NULL

       OR CAST(f.close_approach_at AS DATE)
            < w.date_min

       OR CAST(f.close_approach_at AS DATE)
            > w.date_max

)

SELECT *
FROM invalid_window

UNION ALL

SELECT *
FROM invalid_approaches