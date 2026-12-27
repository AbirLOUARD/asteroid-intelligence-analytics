
SELECT *

FROM {{ ref('mart_asteroid_changes_history') }}

WHERE previous_row_count IS DISTINCT FROM (
        updated_asteroids
        + deleted_asteroids
        + unchanged_asteroids
    )

    OR current_row_count IS DISTINCT FROM (
        updated_asteroids
        + inserted_asteroids
        + unchanged_asteroids
    )

    OR compared_asteroids IS DISTINCT FROM (
        inserted_asteroids
        + deleted_asteroids
        + updated_asteroids
        + unchanged_asteroids
    )

    OR net_catalog_growth IS DISTINCT FROM (
        current_row_count - previous_row_count
    )

    OR change_rate_pct < 0
    OR change_rate_pct > 100

    OR diameter_changes > updated_asteroids
    OR pha_changes > updated_asteroids
    OR orbital_class_changes > updated_asteroids
    OR newly_available_diameters > diameter_changes
