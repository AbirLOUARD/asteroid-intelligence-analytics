
import logging

from uuid import uuid4
from datetime import datetime, timezone

from ingestion.config import (
    CAD_URL,
    CAD_PARAMS,
    SBDB_URL,
    SBDB_PARAMS,
    FUTURE_CAD_PARAMS,
)

from ingestion.extract import fetch_data

from ingestion.load import (
    get_connection,
    initialize_database,
    initialize_metadata,
    load_dataframe,
    log_ingestion,
)

from ingestion.history import (
    initialize_history,
    append_asteroid_snapshot,
)


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
)

logger = logging.getLogger(__name__)


def main():

    run_id = str(uuid4())

    logger.info("Pipeline started")
    logger.info("Run ID: %s", run_id)

    # ==========================================
    # 1. EXTRACT
    # ==========================================

    cad_df = fetch_data(
        CAD_URL,
        CAD_PARAMS,
    )

    sbdb_df = fetch_data(
        SBDB_URL,
        SBDB_PARAMS,
    )

    future_cad_df = fetch_data(
        CAD_URL,
        FUTURE_CAD_PARAMS,
    )

    # ==========================================
    # 2. INITIALIZE DATABASE
    # ==========================================

    conn = get_connection()

    try:

        initialize_database(conn)
        initialize_metadata(conn)
        initialize_history(conn)

        # ======================================
        # 3. START TRANSACTION
        # ======================================

        conn.execute("BEGIN TRANSACTION")

        try:

            ingested_at = datetime.now(timezone.utc)

            # ==================================
            # 4. HISTORICAL CLOSE APPROACHES
            # ==================================

            load_dataframe(
                conn,
                cad_df,
                "raw_close_approaches",
            )

            log_ingestion(
                conn,
                run_id,
                "CAD",
                CAD_URL,
                CAD_PARAMS,
                ingested_at,
                len(cad_df),
            )

            # ==================================
            # 5. ASTEROID CATALOG
            # ==================================

            load_dataframe(
                conn,
                sbdb_df,
                "raw_asteroids",
            )

            append_asteroid_snapshot(
                conn,
                run_id,
                ingested_at,
            )

            log_ingestion(
                conn,
                run_id,
                "SBDB",
                SBDB_URL,
                SBDB_PARAMS,
                ingested_at,
                len(sbdb_df),
            )

            # ==================================
            # 6. FUTURE CLOSE APPROACHES
            # ==================================

            load_dataframe(
                conn,
                future_cad_df,
                "raw_future_close_approaches",
            )

            log_ingestion(
                conn,
                run_id,
                "CAD_FUTURE",
                CAD_URL,
                FUTURE_CAD_PARAMS,
                ingested_at,
                len(future_cad_df),
            )

            # ==================================
            # 7. COMMIT TRANSACTION
            # ==================================

            conn.execute("COMMIT")

        except Exception:

            conn.execute("ROLLBACK")

            logger.exception(
                "Transaction failed. Changes rolled back."
            )

            raise

    finally:

        conn.close()

    logger.info("Pipeline completed successfully")


if __name__ == "__main__":
    main()
