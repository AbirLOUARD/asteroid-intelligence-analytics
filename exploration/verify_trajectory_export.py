
import json
import math

from serving.config import EXPORT_DIR


EARTH_RADIUS_KM = 6371.0


def main():

    file_path = EXPORT_DIR / "asteroid_trajectories.json"

    with file_path.open("r", encoding="utf-8") as file:

        records = json.load(file)

    records.sort(
        key=lambda row: row["position_sequence"]
    )

    if len(records) != 865:
        raise ValueError("Unexpected trajectory row count")

    closest_samples = [
        row
        for row in records
        if row["is_closest_sample"]
    ]

    if len(closest_samples) != 1:
        raise ValueError("Expected exactly one closest sample")

    for index, record in enumerate(records, start=1):

        if record["position_sequence"] != index:
            raise ValueError("Invalid position sequence")

        for field in [
            "julian_date_tdb",
            "x_km",
            "y_km",
            "z_km",
            "vx_km_s",
            "vy_km_s",
            "vz_km_s",
            "distance_km",
            "velocity_km_s",
        ]:

            value = record[field]

            if (
                isinstance(value, bool)
                or not isinstance(value, (int, float))
                or not math.isfinite(value)
            ):
                raise ValueError(
                    f"Invalid numeric field: {field}"
                )

        distance = math.sqrt(
            record["x_km"] ** 2
            + record["y_km"] ** 2
            + record["z_km"] ** 2
        )

        if not math.isclose(
            distance,
            record["distance_km"],
            abs_tol=0.000001,
            rel_tol=0.0,
        ):
            raise ValueError("Invalid geocentric distance")

    closest = closest_samples[0]

    print("\n--- EXPORT SUMMARY ---")
    print("Total positions:", len(records))
    print("Total columns:", len(records[0]))
    print("File size KB:", round(file_path.stat().st_size / 1024, 2))

    print("\n--- CLOSEST SAMPLE ---")
    print(json.dumps(closest, indent=2))

    print("\n--- THREE.JS SCALE ---")
    print("Earth radius: 1 scene unit")

    print(
        "Closest distance:",
        round(closest["distance_km"] / EARTH_RADIUS_KM, 6),
        "scene units",
    )

    print(
        "Maximum distance:",
        round(
            max(row["distance_km"] for row in records)
            / EARTH_RADIUS_KM,
            6,
        ),
        "scene units",
    )

    print("\nTrajectory export validated successfully")


if __name__ == "__main__":
    main()
