"""Run the shared search input and stream the result rows as JSON Lines."""

import json
import os
from datetime import timedelta
from decimal import Decimal
from pathlib import Path

from apify_client import ApifyClient


def main() -> None:
    token = os.environ.get("APIFY_TOKEN")
    if not token:
        raise SystemExit("Set APIFY_TOKEN before running this example.")
    run_input = json.loads(Path(__file__).with_name("reddit-search.json").read_text("utf-8"))
    client = ApifyClient(token=token)
    run = client.actor("deepmine/reddit-scraper").call(
        run_input=run_input,
        max_total_charge_usd=Decimal("0.10"),
        run_timeout=timedelta(minutes=4),
        logger=None,
    )
    if not run or run.status != "SUCCEEDED" or not run.default_dataset_id:
        raise SystemExit(f"Actor did not complete successfully: {run.status if run else 'no run'}.")
    for row in client.dataset(run.default_dataset_id).iterate_items():
        print(json.dumps(row, ensure_ascii=False))


if __name__ == "__main__":
    main()
