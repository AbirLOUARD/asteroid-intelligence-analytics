
{% macro parse_time_uncertainty_minutes(column) %}

CASE
    WHEN REGEXP_FULL_MATCH(
        TRIM({{ column }}),
        '^([<>])?\s*([0-9]+_)?[0-9]{2}:[0-5][0-9]$'
    )
    THEN

        COALESCE(
            TRY_CAST(
                REGEXP_EXTRACT(
                    {{ column }},
                    '([0-9]+)_',
                    1
                ) AS BIGINT
            ),
            0
        ) * 1440

        +

        CAST(
            REGEXP_EXTRACT(
                {{ column }},
                '([0-9]{2}):',
                1
            ) AS BIGINT
        ) * 60

        +

        CAST(
            REGEXP_EXTRACT(
                TRIM({{ column }}),
                ':([0-9]{2})$',
                1
            ) AS BIGINT
        )

    ELSE NULL

END

{% endmacro %}


{% macro parse_time_uncertainty_operator(column) %}

CASE
    WHEN {{ column }} IS NULL THEN NULL

    WHEN NOT REGEXP_FULL_MATCH(
        TRIM({{ column }}),
        '^([<>])?\s*([0-9]+_)?[0-9]{2}:[0-5][0-9]$'
    ) THEN NULL

    WHEN STARTS_WITH(TRIM({{ column }}), '<')
        THEN '<'

    WHEN STARTS_WITH(TRIM({{ column }}), '>')
        THEN '>'

    ELSE '='

END

{% endmacro %}
