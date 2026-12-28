
import duckdb

from ingestion.config import DB_PATH


def main():

    conn = duckdb.connect(
        str(DB_PATH),
        read_only=True
    )

    try:

        query = """
            SELECT
                spkid,
                pdes,
                full_name,
                diameter,
                pha,
                neo,
                class
            FROM bronze.raw_asteroids
            WHERE TRIM(CAST(pdes AS VARCHAR)) = '99942'
               OR LOWER(full_name) LIKE '%apophis%'
               OR spkid = 2099942
        """

        df = conn.execute(query).fetchdf()

        print("\n--- APOPHIS IDENTITY ---")
        print(df.to_string(index=False))

        print("\n--- DATA TYPES ---")
        print(df.dtypes)

        print("\n--- MATCHING ROWS ---")
        print(len(df))

    finally:

        conn.close()


if __name__ == "__main__":
    main()
