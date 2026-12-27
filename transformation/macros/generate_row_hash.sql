
{% macro generate_row_hash(columns) %}

    MD5(
        TO_JSON(
            STRUCT_PACK(

                {% for column in columns %}

                    {{ column }} := {{ column }}

                    {% if not loop.last %},{% endif %}

                {% endfor %}

            )
        )
    )

{% endmacro %}
