
WITH history_counts AS (

    SELECT
        run_id,
        MIN(ingested_at) AS ingested_at,
        COUNT(*) AS archived_rows

    FROM {{ ref('stg_asteroid_history') }}

    GROUP BY run_id

),

snapshot_runs AS (

    SELECT
        h.run_id,
        h.ingested_at,
        h.archived_rows,
        m.row_count AS expected_rows,
        m.request_params,
        m.source_url

    FROM history_counts AS h

    INNER JOIN
        {{ source('bronze', 'raw_ingestion_metadata') }} AS m
        ON h.run_id = m.run_id

    WHERE m.source_name = 'SBDB'
        AND m.status = 'SUCCESS'

),

ordered_snapshots AS (

    SELECT
        *,

        LAG(run_id) OVER snapshot_order
            AS previous_run_id,

        LAG(ingested_at) OVER snapshot_order
            AS previous_ingested_at,

        LAG(archived_rows) OVER snapshot_order
            AS previous_row_count,

        LAG(expected_rows) OVER snapshot_order
            AS previous_expected_rows,

        LAG(request_params) OVER snapshot_order
            AS previous_request_params,

        LAG(source_url) OVER snapshot_order
            AS previous_source_url

    FROM snapshot_runs

    WINDOW snapshot_order AS (
        ORDER BY ingested_at, run_id
    )

),

final AS (

    SELECT

        {{ generate_surrogate_key([
            'previous_run_id',
            'run_id'
        ]) }} AS comparison_id,

        previous_run_id,
        run_id AS current_run_id,

        previous_ingested_at,
        ingested_at AS current_ingested_at,

        previous_row_count,
        archived_rows AS current_row_count,

        CASE
            WHEN request_params
                IS DISTINCT FROM previous_request_params
                OR source_url
                IS DISTINCT FROM previous_source_url
                THEN 'SCOPE_MISMATCH'

            WHEN archived_rows
                IS DISTINCT FROM expected_rows
                OR previous_row_count
                IS DISTINCT FROM previous_expected_rows
                THEN 'ROW_COUNT_MISMATCH'

            ELSE 'READY'

        END AS comparison_status

    FROM ordered_snapshots

    WHERE previous_run_id IS NOT NULL

)

SELECT *
FROM final
