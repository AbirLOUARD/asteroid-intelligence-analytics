
import logging

logger = logging.getLogger(__name__)


def initialize_history(conn):

    conn.execute("""
        CREATE TABLE IF NOT EXISTS
        bronze.raw_asteroids_history (

            run_id VARCHAR NOT NULL,
            ingested_at TIMESTAMPTZ NOT NULL,

            spkid BIGINT NOT NULL,
            pdes VARCHAR,
            full_name VARCHAR,
            diameter VARCHAR,
            pha VARCHAR,
            neo VARCHAR,
            H VARCHAR,
            class VARCHAR,

            PRIMARY KEY (run_id, spkid)

        )
    """)

    logger.info("Asteroid history table initialized")


def append_asteroid_snapshot(conn, run_id, ingested_at):

    conn.execute("""
        INSERT INTO bronze.raw_asteroids_history (

            run_id,
            ingested_at,
            spkid,
            pdes,
            full_name,
            diameter,
            pha,
            neo,
            H,
            class

        )

        SELECT

            ?,
            ?,
            spkid,
            pdes,
            full_name,
            diameter,
            pha,
            neo,
            H,
            class

        FROM bronze.raw_asteroids

    """, [run_id, ingested_at])

    logger.info(
        "Asteroid snapshot archived for run %s",
        run_id
    )
