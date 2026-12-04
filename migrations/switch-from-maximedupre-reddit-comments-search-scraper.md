# Switching from maximedupre/reddit-comments-search-scraper: Search Reddit Comments for $0.35 per 1,000

Find Reddit comments that mention a keyword with DeepMine Reddit Search Scraper and `"searchType": "comments"`. Change the Actor ID, then rename a few input keys. No Reddit login, cookie, or OAuth app is needed, and there is no start fee.

## Change one line, then rename keys

**Python** (`apify-client`)

```diff
- run = client.actor("maximedupre/reddit-comments-search-scraper").call(run_input=run_input)
+ run = client.actor("deepmine/reddit-search-scraper").call(run_input=run_input)
```

**Node.js or TypeScript** (`apify-client`)

```diff
- const run = await client.actor('maximedupre/reddit-comments-search-scraper').call(input);
+ const run = await client.actor('deepmine/reddit-search-scraper').call(input);
```

**cURL**

```diff
- https://api.apify.com/v2/acts/maximedupre~reddit-comments-search-scraper/run-sync-get-dataset-items
+ https://api.apify.com/v2/acts/deepmine~reddit-search-scraper/run-sync-get-dataset-items
```

Then rename the input keys:

```diff
  {
-   "queries": ["openai"],
-   "subreddits": ["ChatGPT"],
-   "sort": "new",
-   "maxDaysOld": 1,
-   "maxComments": 10,
-   "safeSearch": true
+   "searches": ["openai"],
+   "searchType": "comments",
+   "withinSubreddit": "ChatGPT",
+   "searchSort": "new",
+   "postedAfter": "1 day",
+   "maxItemsPerSource": 10,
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
    "searches": ["openai"],
    "searchType": "comments",
    "withinSubreddit": "ChatGPT",
    "searchSort": "new",
    "postedAfter": "1 day",
    "maxItemsPerSource": 10,
    "includeNSFW": False,
}
run = client.actor("deepmine/reddit-search-scraper").call(
    run_input=run_input,
    max_total_charge_usd=Decimal("0.10"),
)
for row in client.dataset(run.default_dataset_id).iterate_items():
    print(row["url"], row.get("body"))
```

## Input field map

| Comments Search field | DeepMine field |
| --- | --- |
| `queries` | `searches`, plus `"searchType": "comments"` |
| `subreddits` | `withinSubreddit` takes one community. For several, start one run per community, or leave it empty to search all of Reddit. |
| `sort` | `searchSort` |
| `timeRange` | `searchTime` |
| `maxDaysOld` | `postedAfter` as an age, for example `"1 day"` or `"7 days"` |
| `after`, `before` | `postedAfter`, `postedBefore` |
| `maxComments` | `maxItemsPerSource` for each keyword, or `maxResults` for the whole run |
| `safeSearch: true` | `includeNSFW: false` |
| `postUrl` | Use [`deepmine/reddit-comments-scraper`](https://apify.com/deepmine/reddit-comments-scraper) with the link in `startUrls` |
| `author` | No equivalent yet. Filter `username` after export. |

Comments Search defaults to `subreddits: ["ChatGPT"]` and `maxDaysOld: 1`. If you never changed those fields, set `withinSubreddit` and `postedAfter` as shown above to get the same scope.

Each comment row has `body`, `username`, `upVotes`, `createdAt`, `url` (the comment link), `postTitle`, `postUrl`, `parentId`, and `depth`. Use `matchMode: "phrase"` when you need the exact phrase in the comment text.

## Cost per 1,000 comments

Published Apify Store prices on December 4, 2026, in USD. Neither Actor charges a start fee.

| Apify plan | Comments Search | DeepMine Reddit Search Scraper | DeepMine is lower by |
| --- | ---: | ---: | ---: |
| Free | $2.65 | $0.49 | 5.4x |
| Starter (Bronze) | $2.65 | **$0.35** | 7.6x |
| Scale (Silver) | $2.65 | $0.29 | 9.1x |
| Business (Gold) | $2.65 | **$0.12** | 22x |

**Public 30-day run success on Apify Store, December 4, 2026:** Comments Search 41.5% of 585 runs. DeepMine Reddit Search Scraper 97.6% of 132,758 runs.

## What happens when a run finds nothing

A run with zero rows is never a silent success. The status message says why, for example `0 rows from 1 source. Reddit has nothing matching this input: try other words, a longer period or fewer filters.`, or that Reddit refused the request and nothing is wrong with your input. The `OUTPUT` record lists every source with its status and reason. Rows you do not receive are not charged.

[All migration guides](README.md) · [n8n templates](../README.md#import-an-n8n-workflow)
