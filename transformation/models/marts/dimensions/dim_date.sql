WITH request_window AS (

    {{ latest_cad_request_window('CAD') }}

),

validated_window AS (

    SELECT

        CASE
            WHEN date_min IS NULL
              OR date_max IS NULL
              OR date_min > date_max

            THEN CAST(
                ERROR('Invalid CAD request window')
                AS DATE
            )

            ELSE date_min

        END AS date_min,

        date_max

    FROM request_window

),

date_spine AS (

    SELECT
        CAST(date_value AS DATE) AS full_date

    FROM validated_window

    CROSS JOIN LATERAL GENERATE_SERIES(
        date_min,
        date_max,
        INTERVAL '1 day'
    ) AS dates(date_value)

),

final AS (

    SELECT
        CAST(
            STRFTIME(full_date, '%Y%m%d')
            AS INTEGER
        ) AS date_key,

        full_date,

        EXTRACT(YEAR FROM full_date) AS year,

        EXTRACT(QUARTER FROM full_date) AS quarter,

        EXTRACT(MONTH FROM full_date) AS month,

        STRFTIME(full_date, '%B') AS month_name,

        EXTRACT(DAY FROM full_date) AS day_of_month,

        EXTRACT(ISODOW FROM full_date) AS day_of_week,

        STRFTIME(full_date, '%A') AS day_name,

        EXTRACT(ISODOW FROM full_date) IN (6, 7)
            AS is_weekend

    FROM date_spine

)

SELECT *
FROM final