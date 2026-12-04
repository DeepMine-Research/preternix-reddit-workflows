# Switching from automation-lab/reddit-scraper: No Start Fee, Up to 5x Lower Post Cost

Move Automation Lab Reddit Scraper jobs to DeepMine's Reddit Actors by changing the Actor ID and renaming a few input keys. There is no Reddit login, no cookie, no OAuth app, and no start fee.

- [Change one line, then rename keys](#change-one-line-then-rename-keys)
- [Pick the Actor for your input](#pick-the-actor-for-your-input)
- [Input field map](#input-field-map)
- [Output field map](#output-field-map)
- [Cost per 1,000 results](#cost-per-1000-results)
- [Speed and reliability](#speed-and-reliability)
- [What happens when a run finds nothing](#what-happens-when-a-run-finds-nothing)

## Change one line, then rename keys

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

**cURL**

```diff
- https://api.apify.com/v2/acts/automation-lab~reddit-scraper/run-sync-get-dataset-items
+ https://api.apify.com/v2/acts/deepmine~reddit-search-scraper/run-sync-get-dataset-items
```

Then rename the search keys in your input:

```diff
  {
-   "searchQueries": ["passkey rollout"],
-   "searchSubreddit": "webdev",
-   "sort": "top",
-   "timeFilter": "week",
-   "maxPostsPerSource": 8,
-   "includeNsfw": false
+   "searches": ["passkey rollout"],
+   "withinSubreddit": "webdev",
+   "searchSort": "top",
+   "searchTime": "week",
+   "maxItemsPerSource": 8,
+   "includeNSFW": false
  }
```

A complete Python example:

```python
import os
from decimal import Decimal

from apify_client import ApifyClient

client = ApifyClient(token=os.environ["APIFY_TOKEN"])
run_input = {
    "searches": ["passkey rollout"],
    "withinSubreddit": "webdev",
    "searchSort": "top",
    "searchTime": "week",
    "maxItemsPerSource": 8,
    "includeNSFW": False,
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
  -d '{"searches":["passkey rollout"],"withinSubreddit":"webdev","searchSort":"top","searchTime":"week","maxItemsPerSource":8,"includeNSFW":false}'
```

To convert a saved input file automatically, run `python3 migrations/convert_input.py automation-lab input.json`. See the [Automation Lab converter guide](from-automation-lab.md).

## Pick the Actor for your input

| Your Automation Lab input | Use this Actor ID |
| --- | --- |
| `searchQueries` or `searchQuery` | [`deepmine/reddit-search-scraper`](https://apify.com/deepmine/reddit-search-scraper) |
| `urls` with thread links and `includeComments` | [`deepmine/reddit-comments-scraper`](https://apify.com/deepmine/reddit-comments-scraper) |
| `urls` with subreddit, user, or mixed links | [`deepmine/reddit-scraper`](https://apify.com/deepmine/reddit-scraper) |
| A fixed list of subreddits | [`deepmine/subreddit-scraper`](https://apify.com/deepmine/subreddit-scraper) with `subreddits`, `sort`, and `time` |

## Input field map

| Automation Lab field | DeepMine field |
| --- | --- |
| `searchQueries`, `searchQuery` | `searches` |
| `urls` | Same name. It is read as `startUrls`. |
| `searchSubreddit` | `withinSubreddit` |
| `sort`, `timeFilter` for searches | `searchSort`, `searchTime` |
| `sort`, `timeFilter` for subreddit links | `sort`, `time` |
| `maxPostsPerSource` | `maxItemsPerSource` |
| `includeComments`, `maxCommentsPerPost`, `commentDepth` | Same names |
| `includeNsfw` | `includeNSFW`, with capital letters |
| `outputFormat: "rag-markdown"` | `outputFormat: "rag_markdown"` |

**Rename `includeNsfw` carefully.** DeepMine Actors read only `includeNSFW` and include NSFW posts by default. If you leave the lowercase key in place, NSFW posts can appear in your results.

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
