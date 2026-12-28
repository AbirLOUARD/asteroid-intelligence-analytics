import logging

import duckdb

from serving.config import DB_PATH, EXPORT_DIR, EXPORT_MODELS


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
)

logger = logging.getLogger(__name__)


def export_model(conn, file_name, table_name):

    output_path = EXPORT_DIR / f"{file_name}.json"

    df = conn.execute(
        f"SELECT * FROM {table_name}"
    ).fetchdf()

    df.to_json(
        output_path,
        orient="records",
        date_format="iso",
        force_ascii=False,
        double_precision=15,
    )

    logger.info(
        "Exported %s | %s rows | %.2f KB",
        file_name,
        len(df),
        output_path.stat().st_size / 1024,
    )


def main():

    logger.info("Data export started")

    EXPORT_DIR.mkdir(parents=True, exist_ok=True)

    conn = duckdb.connect(
        str(DB_PATH),
        read_only=True,
    )

    try:

        for file_name, table_name in EXPORT_MODELS.items():

            export_model(
                conn,
                file_name,
                table_name,
            )

    finally:

        conn.close()

    logger.info("Data export completed successfully")


if __name__ == "__main__":
    main()