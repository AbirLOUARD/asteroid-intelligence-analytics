
import duckdb

from ingestion.config import DB_PATH


QUERIES = {

    "TRAJECTORY OVERVIEW": """
        SELECT
            asteroid_id,
            asteroid_name,
            orbital_solution,
            COUNT(*) AS total_positions,
            MIN(trajectory_at_tdb) AS start_at_tdb,
            MAX(trajectory_at_tdb) AS end_at_tdb,
            ROUND(MIN(distance_km), 2) AS min_distance_km,
            ROUND(MAX(distance_km), 2) AS max_distance_km,
            ROUND(MIN(velocity_km_s), 4) AS min_velocity_km_s,
            ROUND(MAX(velocity_km_s), 4) AS max_velocity_km_s
        FROM gold.mart_asteroid_trajectories
        GROUP BY ALL
    """,

    "CLOSEST APPROACH": """
        SELECT
            asteroid_name,
            trajectory_at_tdb,
            position_sequence,
            ROUND(distance_km, 2) AS distance_km,
            ROUND(altitude_km, 2) AS altitude_km,
            ROUND(distance_ld, 6) AS distance_ld,
            ROUND(velocity_km_s, 4) AS velocity_km_s,
            ROUND(velocity_km_h, 2) AS velocity_km_h,
            ROUND(radial_velocity_km_s, 4)
                AS radial_velocity_km_s
        FROM gold.mart_asteroid_trajectories
        WHERE is_closest_sample
    """,

    "VELOCITY EVOLUTION": """
        WITH summary AS (

            SELECT
                asteroid_id,

                FIRST(
                    velocity_km_s
                    ORDER BY julian_date_tdb
                ) AS initial_velocity,

                MAX(velocity_km_s) AS max_velocity,

                LAST(
                    velocity_km_s
                    ORDER BY julian_date_tdb
                ) AS final_velocity

            FROM gold.mart_asteroid_trajectories
            GROUP BY asteroid_id

        )

        SELECT
            asteroid_id,
            ROUND(initial_velocity, 4)
                AS initial_velocity_km_s,

            ROUND(max_velocity, 4)
                AS max_velocity_km_s,

            ROUND(final_velocity, 4)
                AS final_velocity_km_s,

            ROUND(
                max_velocity - initial_velocity,
                4
            ) AS velocity_increase_km_s,

            ROUND(
                100.0 * (
                    max_velocity - initial_velocity
                ) / NULLIF(initial_velocity, 0),
                2
            ) AS velocity_increase_pct

        FROM summary
    """,

    "MOVEMENT PHASES": """
        SELECT
            movement_phase,
            COUNT(*) AS total_positions,
            ROUND(AVG(velocity_km_s), 4)
                AS avg_velocity_km_s,
            ROUND(MIN(distance_km), 2)
                AS min_distance_km,
            ROUND(MAX(distance_km), 2)
                AS max_distance_km
        FROM gold.mart_asteroid_trajectories
        GROUP BY movement_phase
        ORDER BY movement_phase
    """,

    "CAD VS HORIZONS": """
        WITH horizons AS (

            SELECT
                asteroid_id,
                trajectory_at_tdb,
                distance_km
            FROM gold.mart_asteroid_trajectories
            WHERE is_closest_sample

        ),

        cad AS (

            SELECT
                asteroid_id,
                close_approach_at,
                distance_km
            FROM gold.mart_upcoming_approaches
            WHERE asteroid_designation = '99942'
              AND CAST(close_approach_at AS DATE)
                  = DATE '2029-04-13'

        )

        SELECT
            h.asteroid_id,

            h.trajectory_at_tdb AS horizons_time_tdb,
            c.close_approach_at AS cad_time_tdb,

            ROUND(h.distance_km, 2)
                AS horizons_distance_km,

            ROUND(c.distance_km, 2)
                AS cad_distance_km,

            ROUND(
                ABS(h.distance_km - c.distance_km),
                4
            ) AS distance_difference_km,

            ROUND(
                100.0 * ABS(
                    h.distance_km - c.distance_km
                ) / NULLIF(c.distance_km, 0),
                6
            ) AS distance_difference_pct,

            ABS(
                DATE_DIFF(
                    'second',
                    c.close_approach_at,
                    h.trajectory_at_tdb
                )
            ) AS time_difference_seconds

        FROM horizons AS h

        LEFT JOIN cad AS c
            ON h.asteroid_id = c.asteroid_id
    """

}


def main():

    conn = duckdb.connect(
        str(DB_PATH),
        read_only=True
    )

    try:

        for title, query in QUERIES.items():

            print(f"\n--- {title} ---")

            result = conn.execute(query).fetchdf()

            print(result.to_string(index=False))

    finally:

        conn.close()


if __name__ == "__main__":
    main()
