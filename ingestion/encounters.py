"""Refresh historical encounters without replacing the Apophis feed."""
from datetime import datetime, timezone
from uuid import uuid4
import pandas as pd
from ingestion.horizons import fetch_trajectory, HORIZONS_URL

TARGETS = [
    (20367943, "367943", "2013-02-14", "2013-02-17", "duende", "367943 Duende (2012 DA14)", "ATE"),
    (54339759, "2023 BU", "2023-01-26", "2023-01-29", "bu", "2023 BU", "APO"),
]


def extract(fetch=fetch_trajectory):
    frames = []
    for ident, des, start, end, slug, name, orbit in TARGETS:
        frame = fetch(ident, des, start, end, "5 m").copy()
        jd = pd.to_numeric(frame.julian_date_tdb)
        if (len(frame) != 865 or frame.isna().any().any()
                or not frame.asteroid_id.eq(ident).all()
                or not frame.asteroid_designation.eq(des).all()
                or abs(jd.iloc[0] - pd.Timestamp(start).to_julian_date()) > 1e-8
                or (jd.diff().dropna().mul(86400).sub(300).abs() > .001).any()):
            raise ValueError(f"Invalid trajectory: {name}")
        frames.append(frame.assign(mission=slug, asteroid_name=name, orbital_class=orbit))
    return pd.concat(frames, ignore_index=True)


def main():
    from ingestion.load import get_connection, log_ingestion, load_dataframe, initialize_metadata
    frame = extract()
    run = str(uuid4())
    now = datetime.now(timezone.utc)
    frame["run_id"], frame["ingested_at"] = run, now
    with get_connection() as conn:
        initialize_metadata(conn)
        conn.execute("BEGIN")
        try:
            load_dataframe(conn=conn, df=frame, table_name="raw_historical_encounters")
            count = conn.execute("select count(*) from bronze.raw_historical_encounters").fetchone()[0]
            if count != len(frame):
                raise ValueError("Row count mismatch")
            log_ingestion(conn=conn, run_id=run, source_name="HORIZONS_HISTORY",
                          source_url=HORIZONS_URL, request_params={"targets": TARGETS, "step": "5 m"},
                          ingested_at=now, row_count=count)
            conn.execute("COMMIT")
        except Exception:
            conn.execute("ROLLBACK")
            raise
    print(f"Loaded {count} positions")


if __name__ == "__main__":
    main()
