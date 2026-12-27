
WITH examples AS (

    SELECT *
    FROM (
        VALUES
            ('00:03', 3, '='),
            ('1_00:03', 1443, '='),
            ('5_15:51', 8151, '='),
            ('< 00:01', 1, '<'),
            ('> 02:00', 120, '>'),
            ('00:00', 0, '='),
            ('invalid', NULL, NULL),
            (NULL, NULL, NULL)
    ) AS t(
        raw_value,
        expected_minutes,
        expected_operator
    )

),

actual AS (

    SELECT
        *,
        {{ parse_time_uncertainty_minutes('raw_value') }}
            AS actual_minutes,

        {{ parse_time_uncertainty_operator('raw_value') }}
            AS actual_operator

    FROM examples

)

SELECT *
FROM actual

WHERE actual_minutes IS DISTINCT FROM expected_minutes

    OR actual_operator IS DISTINCT FROM expected_operator
