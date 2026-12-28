
import logging

from ingestion.config import HORIZONS_TARGETS
from ingestion.horizons import fetch_trajectory


logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(message)s"
)


def main():

    target = HORIZONS_TARGETS[0]

    df = fetch_trajectory(**target)

    print("\n--- SAMPLE ---")
    print(df.head().to_string(index=False))

    print("\n--- SHAPE ---")
    print(df.shape)

    print("\n--- DATA TYPES ---")
    print(df.dtypes)

    print("\n--- MISSING VALUES ---")
    print(df.isna().sum())

    print("\n--- EMPTY VALUES ---")
    print(df.eq("").sum())

    print("\n--- DUPLICATES ---")

    duplicates = df.duplicated(
        subset=["asteroid_id", "julian_date_tdb"]
    ).sum()

    print(duplicates)

    # Validation

    if len(df) != 865:
        raise ValueError("Unexpected trajectory row count")

    if df.isna().any().any():
        raise ValueError("Missing trajectory values")

    if df.eq("").any().any():
        raise ValueError("Empty trajectory values")

    if duplicates > 0:
        raise ValueError("Duplicate trajectory positions")

    if not df["asteroid_id"].eq(target["asteroid_id"]).all():
        raise ValueError("Invalid asteroid identifier")

    print("\nTrajectory extraction validated")


if __name__ == "__main__":
    main()
