"""Load eligible, cited Markdown rows from the Reddit Scraper dataset."""

import argparse
import os
from collections.abc import Iterator
from datetime import timedelta
from decimal import Decimal
from urllib.parse import urlsplit

from apify_client import ApifyClient


def search_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Load Reddit search results as cited Markdown.")
    parser.add_argument("query", nargs="?", default="passkeys")
    parser.add_argument("--subreddit", default="webdev")
    parser.add_argument("--limit", type=int, default=10, help="Maximum rows, from 1 to 100.")
    args = parser.parse_args()
    if not args.query.strip() or not 1 <= args.limit <= 100:
        parser.error("Provide a nonempty query and a limit from 1 to 100.")
    return args


def cited_chunks(query: str, subreddit: str, limit: int) -> Iterator[tuple[str, str, str]]:
    """Yield (chunk ID, Markdown, canonical Reddit URL)."""
    token = os.environ.get("APIFY_TOKEN")
    if not token:
        raise SystemExit("Set APIFY_TOKEN before running this example.")

    run_input = {
        "searches": [query],
        "searchType": "posts",
        "searchSort": "relevance",
        "searchTime": "year",
        "maxResults": limit,
        "maxItemsPerSource": limit,
        "includeComments": False,
        "outputFormat": "rag_markdown",
    }
    if subreddit:
        run_input["withinSubreddit"] = subreddit

    client = ApifyClient(token=token)
    run = client.actor("deepmine/reddit-scraper").call(
        run_input=run_input,
        max_total_charge_usd=Decimal("0.10"),
        run_timeout=timedelta(minutes=4),
        logger=None,
    )
    if not run or run.status != "SUCCEEDED" or not run.default_dataset_id:
        raise RuntimeError(f"Actor did not complete successfully: {run.status if run else 'no run'}.")

    for row in client.dataset(run.default_dataset_id).iterate_items():
        markdown = row.get("ragMarkdown")
        chunk_id = row.get("ragChunkId")
        metadata = row.get("ragMetadata")
        url = metadata.get("url") if isinstance(metadata, dict) else None
        if not all(isinstance(value, str) and value.strip() for value in (chunk_id, markdown, url)):
            continue
        citation = urlsplit(url)
        if citation.scheme == "https" and citation.netloc in {"www.reddit.com", "reddit.com"}:
            yield chunk_id, markdown, url
