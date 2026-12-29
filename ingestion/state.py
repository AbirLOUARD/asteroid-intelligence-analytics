import argparse
from pathlib import Path
from uuid import UUID

import duckdb

from ingestion.config import DB_PATH
from ingestion.load import initialize_database, initialize_metadata
from ingestion.history import initialize_history


STATE_DIR = DB_PATH.parent / "pipeline_state"

TABLES = {
    "raw_asteroids_history": "snapshots",
    "raw_ingestion_metadata": "metadata",
}


def sql_string(value):
    return "'" + str(value).replace("'", "''") + "'"


def export_state():

    with duckdb.connect(str(DB_PATH), read_only=True) as conn:

        for table, folder in TABLES.items():

            destination = STATE_DIR / folder
            destination.mkdir(parents=True, exist_ok=True)

            runs = conn.execute(f"""
                SELECT run_id, COUNT(*)
                FROM bronze.{table}
                GROUP BY run_id
            """).fetchall()

            for run_id, expected_count in runs:

                UUID(run_id)

                output = destination / f"{run_id}.parquet"
                temporary = output.with_suffix(".tmp")

                if not output.exists():

                    conn.execute(f"""
                        COPY (
                            SELECT *
                            FROM bronze.{table}
                            WHERE run_id = {sql_string(run_id)}
                        )
                        TO {sql_string(temporary)}
                        (FORMAT PARQUET, COMPRESSION ZSTD)
                    """)

                    temporary.replace(output)

                actual_count = conn.execute(f"""
                    SELECT COUNT(*)
                    FROM read_parquet({sql_string(output)})
                """).fetchone()[0]

                if actual_count != expected_count:
                    raise ValueError(f"Row count mismatch: {output}")

            print(f"PASS | {table} | {len(runs)} runs archived")


def restore_into(conn):

    initialize_database(conn)
    initialize_metadata(conn)
    initialize_history(conn)

    conn.execute("BEGIN TRANSACTION")

    try:

        for table, folder in TABLES.items():

            directory = STATE_DIR / folder

            if not list(directory.glob("*.parquet")):
                raise FileNotFoundError(directory)

            pattern = directory / "*.parquet"

            conn.execute(f"""
                INSERT INTO bronze.{table} BY NAME
                SELECT *
                FROM read_parquet({sql_string(pattern)})
            """)

            count = conn.execute(f"""
                SELECT COUNT(*)
                FROM bronze.{table}
            """).fetchone()[0]

            print(f"Restored {table}: {count} rows")

        conn.execute("COMMIT")

    except Exception:

        conn.execute("ROLLBACK")
        raise


def get_counts(conn):

    return {
        table: conn.execute(f"""
            SELECT COUNT(*), COUNT(DISTINCT run_id)
            FROM bronze.{table}
        """).fetchone()
        for table in TABLES
    }


def validate_state():

    with duckdb.connect(str(DB_PATH), read_only=True) as source:

        expected = get_counts(source)

    with duckdb.connect(":memory:") as restored:

        restore_into(restored)

        actual = get_counts(restored)

        if actual != expected:
            raise ValueError("State reconciliation failed")

        for table, (rows, runs) in actual.items():

            print(f"PASS | {table} | {rows} rows | {runs} runs")

    print("State restoration validated successfully")


def restore_state():

    if DB_PATH.exists():
        raise FileExistsError(
            "Database already exists. Restore cancelled."
        )

    DB_PATH.parent.mkdir(parents=True, exist_ok=True)

    with duckdb.connect(str(DB_PATH)) as conn:

        restore_into(conn)

    print("Persistent state restored successfully")


def main():

    parser = argparse.ArgumentParser()

    parser.add_argument(
        "action",
        choices=["export", "validate", "restore"]
    )

    args = parser.parse_args()

    actions = {
        "export": export_state,
        "validate": validate_state,
        "restore": restore_state,
    }

    actions[args.action]()


if __name__ == "__main__":
    main()