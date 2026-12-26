{% macro au_to_km(value) %}

    ({{ value }} * 149597870.7)

{% endmacro %}


{% macro au_to_lunar_distance(value) %}

    ({{ au_to_km(value) }} / 384400.0)

{% endmacro %}


{% macro km_s_to_km_h(value) %}

    ({{ value }} * 3600.0)

{% endmacro %}