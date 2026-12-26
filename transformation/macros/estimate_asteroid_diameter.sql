{% macro estimate_asteroid_diameter(
    absolute_magnitude,
    albedo=0.14
) %}

    (
        1329.0 / SQRT({{ albedo }})
        * POWER(
            10.0,
            -({{ absolute_magnitude }}) / 5.0
        )
    )

{% endmacro %}