{% macro latest_cad_request_window(source_name) %}

    WITH latest_request AS (

        SELECT
            request_params

        FROM {{ source('bronze', 'raw_ingestion_metadata') }}

        WHERE source_name = '{{ source_name }}'
          AND status = 'SUCCESS'

        ORDER BY ingested_at DESC, run_id DESC

        LIMIT 1

    )

    SELECT

        MAX(
            TRY_CAST(
                JSON_EXTRACT_STRING(
                    request_params,
                    '$."date-min"'
                ) AS DATE
            )
        ) AS date_min,

        MAX(
            TRY_CAST(
                JSON_EXTRACT_STRING(
                    request_params,
                    '$."date-max"'
                ) AS DATE
            )
        ) AS date_max

    FROM latest_request

{% endmacro %}