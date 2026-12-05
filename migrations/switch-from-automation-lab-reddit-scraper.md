# Switching from automation-lab/reddit-scraper: Change One Line, No Start Fee, Up to 5x Lower Post Cost

Move Automation Lab Reddit Scraper jobs to DeepMine's Reddit Actors by changing the Actor ID. Reddit Search Scraper reads Automation Lab's input keys as they are, so your saved input runs unchanged. There is no Reddit login, no cookie, no OAuth app, and no start fee.

- [Change one line](#change-one-line)
- [Pick the Actor for your input](#pick-the-actor-for-your-input)
- [Input fields that work as they are](#input-fields-that-work-as-they-are)
- [Output field map](#output-field-map)
- [Cost per 1,000 results](#cost-per-1000-results)
- [Speed and reliability](#speed-and-reliability)
- [What happens when a run finds nothing](#what-happens-when-a-run-finds-nothing)

## Change one line

Keep your input. Change the Actor ID.

**Python** (`apify-client`)

```diff
- run = client.actor("automation-lab/reddit-scraper").call(run_input=run_input)
+ run = client.actor("deepmine/reddit-search-scraper").call(run_input=run_input)
```

**Node.js or TypeScript** (`apify-client`)

```diff
- const run = await client.actor('automation-lab/reddit-scraper').call(input);
+ const run = await client.actor('deepmine/reddit-search-scraper').call(input);
```

**cURL, or the URL in an n8n HTTP Request node**

```diff
- https://api.apify.com/v2/acts/automation-lab~reddit-scraper/run-sync-get-dataset-items
+ https://api.apify.com/v2/acts/deepmine~reddit-search-scraper/run-sync-get-dataset-items
```

**Apify Console:** open the Actor's Input tab, switch to **JSON**, and paste your saved Automation Lab input.

A complete Python example with an Automation Lab input:

```python
import os
from decimal import Decimal

from apify_client import ApifyClient

client = ApifyClient(token=os.environ["APIFY_TOKEN"])
run_input = {
    "searchQueries": ["passkey rollout"],
    "searchSubreddit": "webdev",
    "sort": "top",
    "timeFilter": "week",
    "maxPostsPerSource": 8,
    "includeNsfw": False,
}
run = client.actor("deepmine/reddit-search-scraper").call(
    run_input=run_input,
    max_total_charge_usd=Decimal("0.10"),
)
for row in client.dataset(run.default_dataset_id).iterate_items():
    print(row["url"], row.get("title"))
```

The same run with cURL:

```bash
curl -sS -X POST \
  "https://api.apify.com/v2/acts/deepmine~reddit-search-scraper/run-sync-get-dataset-items?timeout=240&maxTotalChargeUsd=0.10" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"searchQueries":["passkey rollout"],"searchSubreddit":"webdev","sort":"top","timeFilter":"week","maxPostsPerSource":8,"includeNsfw":false}'
```

The run log shows a short note for each key it reads, such as `Input: using searchQueries as searches.` `maxTotalChargeUsd` caps what one run can charge. Remove it or raise it for large jobs.

**One value to check: `outputFormat`.** DeepMine Actors accept `"standard"` or `"rag_markdown"`. Apify refuses to start a run with Automation Lab's `"default"` or `"rag-markdown"`, so change those to `"standard"` or `"rag_markdown"`, or delete the key. An input without `outputFormat` needs no change.

## Pick the Actor for your input

| Your Automation Lab input | Use this Actor ID |
| --- | --- |
| `searchQueries` or `searchQuery`, with or without `urls` | [`deepmine/reddit-search-scraper`](https://apify.com/deepmine/reddit-search-scraper) |
| `urls` with thread links and `includeComments` | [`deepmine/reddit-comments-scraper`](https://apify.com/deepmine/reddit-comments-scraper) or Reddit Search Scraper |
| `filterKeywords` or `filterKeywordMode` | [`deepmine/reddit-scraper`](https://apify.com/deepmine/reddit-scraper). Reddit Search Scraper ignores these two keys. |

## Input fields that work as they are

| Automation Lab field | Read as |
| --- | --- |
| `searchQueries`, `searchQuery` | `searches` |
| `searchSubreddit` | `withinSubreddit` |
| `urls` | `startUrls` |
| `sort` | `searchSort`, the search order on Reddit Search Scraper |
| `timeFilter` | `time` and `searchTime` |
| `maxPostsPerSource` | `maxItemsPerSource` |
| `includeComments`, `maxCommentsPerPost`, `commentDepth` | Same names |
| `includeNsfw` | `includeNSFW` |

**NSFW posts.** `"includeNsfw": false` keeps NSFW posts out, exactly as it did on Automation Lab. Both Actors include them by default.

Options that tune Automation Lab's own extras, such as `deduplicatePosts`, `commentContextDepth`, and `mcpExportMaxItems`, are ignored and do not fail the run.

To convert a saved input file to DeepMine's own field names instead, run `python3 migrations/convert_input.py automation-lab input.json`. See the [Automation Lab converter guide](from-automation-lab.md).

## Output field map

| Automation Lab field | DeepMine field |
| --- | --- |
| `type` | `dataType` |
| `id` (for example `1y9y1gp`) | `parsedId`. DeepMine's `id` has Reddit's type prefix, for example `t3_1y9y1gp`. |
| `author` | `username` |
| `subreddit` | `parsedCommunityName`. `communityName` adds the `r/` prefix. |
| `selfText` | `body` |
| `score` | `upVotes` |
| `numComments` | `commentsCount` |
| `isNSFW` | `over18` |
| `totalAwards` | `totalAwardsReceived` |
| `createdAt`, `upvoteRatio`, `domain`, `isSelf`, `isVideo`, `thumbnail`, `imageUrls`, `subredditSubscribers` | Same names |

## Cost per 1,000 results

Published Apify Store prices on December 4, 2026, in USD. Automation Lab also charges $0.003 for every run start. DeepMine charges no start fee.

| Apify plan | Automation Lab posts | Automation Lab comments | DeepMine posts or comments |
| --- | ---: | ---: | ---: |
| Free | $1.15 | $0.75 | $0.49 |
| Starter (Bronze) | $1.00 | $0.65 | **$0.35** |
| Scale (Silver) | $0.78 | $0.51 | $0.29 |
| Business (Gold) | $0.60 | $0.39 | **$0.12** |

On Business, post rows cost 5x less and comment rows 3.25x less. A scheduled job that runs every hour pays Automation Lab's start fee 720 times a month, which is $2.16 before any results.

## Speed and reliability

**Benchmark, December 3, 2026.** Two public cases of 10 results each on Apify at Starter prices. DeepMine ran on Reddit Posts Scraper, which uses the same Reddit engine and price as Reddit Search Scraper.

| Measure | DeepMine | Automation Lab |
| --- | --- | --- |
| Cases succeeded | 2 of 2 | 2 of 2 |
| Average time per case | **6.0s** | 7.6s |
| Charged per 1,000 results | **$0.35** | $1.30 |
| `selftext` or `body` filled | 100% | 95% |

**Public 30-day run success on Apify Store, December 4, 2026:** Reddit Comments Scraper 99.7% of 73,407 runs, Subreddit Scraper 99.1%, Reddit Scraper 98.4%, Reddit Search Scraper 97.6% of 132,758 runs. Automation Lab Reddit Scraper: 98.6%.

## What happens when a run finds nothing

A run with zero rows is never a silent success. The status message says why, for example that Reddit has nothing matching the input, that a subreddit is not found or not public, or that Reddit refused the request and nothing is wrong with your input. The `OUTPUT` record lists every source with its status and reason. Rows you do not receive are not charged.

[All migration guides](README.md) · [n8n templates](../README.md#import-an-n8n-workflow)
