
import logging

from uuid import uuid4
from datetime import datetime, timezone

import pandas as pd

from ingestion.config import HORIZONS_TARGETS

from ingestion.horizons import (
    HORIZONS_URL,
    fetch_trajectory
)

from ingestion.load import (
    get_connection,
    initialize_database,
    initialize_metadata,
    load_dataframe,
    log_ingestion
)


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s"
)

logger = logging.getLogger(__name__)


def main():

    run_id = str(uuid4())

    logger.info("Trajectory pipeline started")
    logger.info("Run ID: %s", run_id)

    # ==============================================
    # 1. EXTRACT
    # ==============================================

    trajectories = []

    for target in HORIZONS_TARGETS:

        df = fetch_trajectory(**target)

        trajectories.append(df)

    if not trajectories:
        raise ValueError("No trajectory targets configured")

    combined = pd.concat(
        trajectories,
        ignore_index=True
    )

    # ==============================================
    # 2. VALIDATE
    # ==============================================

    keys = [
        "asteroid_id",
        "julian_date_tdb"
    ]

    if combined.empty:
        raise ValueError("Empty trajectory dataset")

    if combined.duplicated(subset=keys).any():
        raise ValueError("Duplicate trajectory positions")

    if combined.isna().any().any():
        raise ValueError("Missing trajectory values")

    if combined.eq("").any().any():
        raise ValueError("Empty trajectory values")

    logger.info("Extraction validation passed")

    # ==============================================
    # 3. CONNECT TO DUCKDB
    # ==============================================

    conn = get_connection()

    try:

        initialize_database(conn)
        initialize_metadata(conn)

        # Validate asteroid identifiers

        for target in HORIZONS_TARGETS:

            match = conn.execute(
                """
                SELECT COUNT(*)
                FROM bronze.raw_asteroids
                WHERE spkid = ?
                  AND TRIM(pdes) = ?
                """,
                [
                    target["asteroid_id"],
                    target["designation"]
                ]
            ).fetchone()[0]

            if match != 1:

                raise ValueError(
                    f"Invalid asteroid identity: {target}"
                )

        logger.info("Asteroid identity validation passed")

        # ==========================================
        # 4. TRANSACTION
        # ==========================================

        conn.execute("BEGIN TRANSACTION")

        try:

            ingested_at = datetime.now(timezone.utc)

            combined["run_id"] = run_id
            combined["ingested_at"] = ingested_at

            # ======================================
            # 5. LOAD BRONZE
            # ======================================

            load_dataframe(
                conn=conn,
                df=combined,
                table_name="raw_asteroid_trajectories"
            )

            # ======================================
            # 6. ROW COUNT RECONCILIATION
            # ======================================

            loaded_rows = conn.execute(
                """
                SELECT COUNT(*)
                FROM bronze.raw_asteroid_trajectories
                """
            ).fetchone()[0]

            if loaded_rows != len(combined):

                raise ValueError(
                    f"Trajectory row count mismatch: "
                    f"expected {len(combined)}, "
                    f"loaded {loaded_rows}"
                )

            logger.info(
                "Row count reconciliation passed: %s rows",
                loaded_rows
            )

            # ======================================
            # 7. LOG INGESTION
            # ======================================

            log_ingestion(
                conn=conn,
                run_id=run_id,
                source_name="HORIZONS",
                source_url=HORIZONS_URL,
                request_params={
                    "targets": HORIZONS_TARGETS,
                    "reference_frame": "ICRF",
                    "center": "500@399",
                    "time_scale": "TDB",
                    "units": "KM-S"
                },
                ingested_at=ingested_at,
                row_count=len(combined)
            )

            # ======================================
            # 8. COMMIT
            # ======================================

            conn.execute("COMMIT")

            logger.info("Transaction committed")

        except Exception:

            conn.execute("ROLLBACK")

            logger.exception(
                "Trajectory transaction rolled back"
            )

            raise

    finally:

        conn.close()

    logger.info(
        "Trajectory pipeline completed | %s rows",
        len(combined)
    )


if __name__ == "__main__":
    main()

