import logging
import requests
import pandas as pd

from ingestion.config import REQUEST_TIMEOUT

logger = logging.getLogger(__name__)


def fetch_data(url, params):

    logger.info("Starting extraction from %s", url)

    response = requests.get(
        url,
        params=params,
        timeout=REQUEST_TIMEOUT
    )

    response.raise_for_status()

    payload = response.json()

    if not payload.get("data"):
        raise ValueError("No data returned by the API")

    fields = payload["fields"]
    rows = payload["data"]

    records = []

    for row in rows:
        record = dict(zip(fields, row, strict=True))
        records.append(record)

    df = pd.DataFrame(records)

    expected_count = int(payload["count"])

    if len(df) != expected_count:
        raise ValueError(
            f"Volume mismatch: expected {expected_count}, "
            f"received {len(df)}"
        )

    logger.info("Extracted %s records", len(df))

    return df