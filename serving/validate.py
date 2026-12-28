import json
import logging

import duckdb

from serving.config import (
    DB_PATH,
    EXPORT_DIR,
    EXPORT_MODELS,
    EXPORT_KEYS,
)


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s",
)

logger = logging.getLogger(__name__)


def reject_invalid_constant(value):

    raise ValueError(f"Invalid JSON constant: {value}")


def validate_model(conn, file_name, table_name):

    file_path = EXPORT_DIR / f"{file_name}.json"

    # 1. File existence
    if not file_path.is_file():
        raise FileNotFoundError(file_path)

    # 2. JSON validity
    with file_path.open("r", encoding="utf-8") as file:
        records = json.load(
            file,
            parse_constant=reject_invalid_constant,
        )

    if not isinstance(records, list):
        raise ValueError(
            f"{file_name}: expected a JSON array"
        )

    # 3. Row count reconciliation
    expected_count = conn.execute(
        f"SELECT COUNT(*) FROM {table_name}"
    ).fetchone()[0]

    if len(records) != expected_count:
        raise ValueError(
            f"{file_name}: expected {expected_count} rows, "
            f"received {len(records)}"
        )

    # 4. Schema validation
    columns = conn.execute(
        f"DESCRIBE {table_name}"
    ).fetchall()

    expected_columns = {column[0] for column in columns}

    for record in records:

        if not isinstance(record, dict):
            raise ValueError(
                f"{file_name}: invalid record"
            )

        if set(record.keys()) != expected_columns:
            raise ValueError(
                f"{file_name}: schema mismatch"
            )

    # 5. Grain validation
    key = EXPORT_KEYS.get(file_name)

    if key is not None:

        values = [record[key] for record in records]

        if None in values:
            raise ValueError(
                f"{file_name}: NULL key detected"
            )

        if len(values) != len(set(values)):
            raise ValueError(
                f"{file_name}: duplicate key detected"
            )

    if file_name == "overview" and len(records) != 1:
        raise ValueError(
            "Overview must contain exactly one row"
        )

    logger.info(
        "PASS | %s | %s rows | %s columns",
        file_name,
        len(records),
        len(expected_columns),
    )


def main():

    logger.info("Export validation started")

    conn = duckdb.connect(
        str(DB_PATH),
        read_only=True,
    )

    try:

        for file_name, table_name in EXPORT_MODELS.items():

            validate_model(
                conn,
                file_name,
                table_name,
            )

    finally:

        conn.close()

    logger.info("All exports validated successfully")


if __name__ == "__main__":
    main()