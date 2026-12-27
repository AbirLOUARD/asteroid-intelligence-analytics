SELECT *

FROM {{ ref('mart_upcoming_approaches') }}

WHERE time_uncertainty_minutes < 0

    OR (
        time_uncertainty IS NOT NULL
        AND (
            time_uncertainty_minutes IS NULL
            OR time_uncertainty_operator IS NULL
        )
    )