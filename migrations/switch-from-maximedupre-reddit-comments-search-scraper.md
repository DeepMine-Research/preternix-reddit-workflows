# Switching from maximedupre/reddit-comments-search-scraper: Change One Line, Search Reddit Comments for $0.35 per 1,000

Find Reddit comments that mention a keyword with DeepMine Reddit Search Scraper. It reads Comments Search's input keys as they are, so your saved input runs unchanged after you change the Actor ID. No Reddit login, cookie, or OAuth app is needed, and there is no start fee.

## Change one line

Keep your input. Change the Actor ID.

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

**cURL, or the URL in an n8n HTTP Request node**

```diff
- https://api.apify.com/v2/acts/maximedupre~reddit-comments-search-scraper/run-sync-get-dataset-items
+ https://api.apify.com/v2/acts/deepmine~reddit-search-scraper/run-sync-get-dataset-items
```

**Apify Console:** open the Actor's Input tab, switch to **JSON**, and paste your saved Comments Search input.

A complete Python example with a Comments Search input:

```python
import os
from decimal import Decimal

from apify_client import ApifyClient

client = ApifyClient(token=os.environ["APIFY_TOKEN"])
run_input = {
    "queries": ["openai"],
    "subreddits": ["ChatGPT"],
    "sort": "new",
    "maxDaysOld": 1,
    "maxComments": 10,
    "safeSearch": True,
}
run = client.actor("deepmine/reddit-search-scraper").call(
    run_input=run_input,
    max_total_charge_usd=Decimal("0.10"),
)
for row in client.dataset(run.default_dataset_id).iterate_items():
    print(row["url"], row.get("body"))
```

The run log shows a short note for each key it reads, such as `Input: using maxComments as maxResults.` `maxTotalChargeUsd` caps what one run can charge. Remove it or raise it for large jobs.

## Input fields that work as they are

| Comments Search field | Read as |
| --- | --- |
| `queries` | `searches`, as a comment search |
| `subreddits` | The search runs inside each listed subreddit. Leave it out to search all of Reddit. |
| `sort` | `searchSort` |
| `timeRange` | `searchTime` |
| `maxDaysOld` | `postedAfter` as an age, for example 1 means the past day |
| `after`, `before` | `postedAfter`, `postedBefore` |
| `maxComments` | `maxResults`, the cap for the whole run |
| `safeSearch: true` | `includeNSFW: false` |

**Comment search, not post search.** The run searches comments when `queries` comes with `maxComments`, `safeSearch`, `maxDaysOld`, or `timeRange`, as every input saved from the Comments Search form does. An input with only `queries` searches posts, so add `"searchType": "comments"` to it.

**Same scope as before.** Comments Search fills in `subreddits: ["ChatGPT"]` and `maxDaysOld: 1` when an API call leaves them out. If your calls never sent those two fields, add them to keep the same scope. Otherwise DeepMine searches all of Reddit with no age limit.

Two Comments Search options are not supported:

- `author` is ignored. Filter on `username` after export.
- `postUrl` is read as one more thread to collect, not as a limit on the search. To get every comment in a thread, put the link in `startUrls` on [`deepmine/reddit-comments-scraper`](https://apify.com/deepmine/reddit-comments-scraper).

Each comment row has `body`, `username`, `upVotes`, `createdAt`, `url` (the comment link), `postTitle`, `postUrl`, `parentId`, and `depth`. Add `"matchMode": "phrase"` when you need the exact phrase in the comment text.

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
