import logging
import duckdb

from ingestion.config import DB_PATH

logger = logging.getLogger(__name__)


def get_connection():

    DB_PATH.parent.mkdir(
        parents=True,
        exist_ok=True
    )

    return duckdb.connect(str(DB_PATH))


def initialize_database(conn):

    conn.execute("""
        CREATE SCHEMA IF NOT EXISTS bronze
    """)

    logger.info("Bronze schema initialized")


def load_dataframe(conn, df, table_name):

    logger.info(
        "Loading %s rows into %s",
        len(df),
        table_name
    )

    conn.register("source_df", df)

    try:
        conn.execute(f"""
            CREATE OR REPLACE TABLE bronze.{table_name} AS
            SELECT *
            FROM source_df
        """)

        logger.info(
            "Table %s loaded successfully",
            table_name
        )

    finally:
        conn.unregister("source_df")


def initialize_metadata(conn):

    conn.execute("""
        CREATE TABLE IF NOT EXISTS
        bronze.raw_ingestion_metadata (
            run_id VARCHAR NOT NULL,
            source_name VARCHAR NOT NULL,
            source_url VARCHAR NOT NULL,
            request_params JSON,
            ingested_at TIMESTAMPTZ NOT NULL,
            row_count BIGINT NOT NULL,
            status VARCHAR NOT NULL,
            PRIMARY KEY (run_id, source_name)
        )
    """)

    logger.info("Metadata table initialized")

def log_ingestion(
    conn,
    run_id,
    source_name,
    source_url,
    request_params,
    ingested_at,
    row_count
):

    import json

    conn.execute("""
        INSERT INTO bronze.raw_ingestion_metadata
        VALUES (?, ?, ?, ?, ?, ?, ?)
    """, [
        run_id,
        source_name,
        source_url,
        json.dumps(request_params),
        ingested_at,
        row_count,
        "SUCCESS"
    ])

    logger.info(
        "Metadata recorded for %s",
        source_name
    )