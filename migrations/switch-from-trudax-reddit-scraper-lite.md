# Migrating from trudax/reddit-scraper-lite: No Session Cookie, 4x to 8x Lower Cost

Reddit Scraper Lite needs a Reddit `sessionToken` cookie for keyword search. DeepMine's Reddit Actors search, read threads, and read subreddits with no Reddit login, no cookie, and no OAuth app. They also accept Reddit Scraper Lite's input field names, so most saved inputs run after you change one line: the Actor ID.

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
- run = client.actor("trudax/reddit-scraper-lite").call(run_input=run_input)
+ run = client.actor("deepmine/reddit-search-scraper").call(run_input=run_input)
```

**Node.js or TypeScript** (`apify-client`)

```diff
- const run = await client.actor('trudax/reddit-scraper-lite').call(input);
+ const run = await client.actor('deepmine/reddit-search-scraper').call(input);
```

**cURL, or the URL in an n8n HTTP Request node**

```diff
- https://api.apify.com/v2/acts/trudax~reddit-scraper-lite/run-sync-get-dataset-items
+ https://api.apify.com/v2/acts/deepmine~reddit-search-scraper/run-sync-get-dataset-items
```

**Apify Console:** open the Actor's Input tab, switch to **JSON**, and paste your saved Reddit Scraper Lite input.

A complete Python example with a saved Reddit Scraper Lite input:

```python
import os
from decimal import Decimal

from apify_client import ApifyClient

client = ApifyClient(token=os.environ["APIFY_TOKEN"])
run_input = {
    "searches": ["passkey rollout"],
    "searchCommunityName": "webdev",
    "sort": "new",
    "time": "week",
    "maxItems": 40,
    "maxPostCount": 20,
}
run = client.actor("deepmine/reddit-search-scraper").call(
    run_input=run_input,
    max_total_charge_usd=Decimal("0.10"),
)
for row in client.dataset(run.default_dataset_id).iterate_items():
    print(row["url"], row.get("title"))
```

The same run in Node.js:

```ts
import { ApifyClient } from 'apify-client';

const client = new ApifyClient({ token: process.env.APIFY_TOKEN });
const input = {
  searches: ['passkey rollout'],
  searchCommunityName: 'webdev',
  sort: 'new',
  time: 'week',
  maxItems: 40,
  maxPostCount: 20,
};
const run = await client.actor('deepmine/reddit-search-scraper').call(input, { maxTotalChargeUsd: 0.10 });
const { items } = await client.dataset(run.defaultDatasetId).listItems();
for (const row of items) console.log(row.url, row.title);
```

And with cURL:

```bash
curl -sS -X POST \
  "https://api.apify.com/v2/acts/deepmine~reddit-search-scraper/run-sync-get-dataset-items?timeout=240&maxTotalChargeUsd=0.10" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"searches":["passkey rollout"],"searchCommunityName":"webdev","sort":"new","time":"week","maxItems":40,"maxPostCount":20}'
```

`maxTotalChargeUsd` caps what one run can charge. Remove it or raise it for large jobs.

## Pick the Actor for your input

| Your Reddit Scraper Lite input | Use this Actor ID | Notes |
| --- | --- | --- |
| `searches` (keyword search) | [`deepmine/reddit-search-scraper`](https://apify.com/deepmine/reddit-search-scraper) | Reads `sort` and `time` as the search order and period, like Lite. |
| `startUrls` with thread links, for comments | [`deepmine/reddit-comments-scraper`](https://apify.com/deepmine/reddit-comments-scraper) | Reads `maxComments` as the comment cap per thread. |
| `startUrls` with a mix of subreddit, post, user, and search links | [`deepmine/reddit-scraper`](https://apify.com/deepmine/reddit-scraper) | Its rows also carry Lite's column names, such as `numberOfComments` and `upVoteRatio`. |
| A fixed list of subreddits | [`deepmine/subreddit-scraper`](https://apify.com/deepmine/subreddit-scraper) | Change one field: put community names in `subreddits`, for example `["webdev"]`. |

## Input fields that work as they are

Reddit Search Scraper, Reddit Comments Scraper, and Reddit Scraper read these Lite fields and log a short note for each one, such as `Input: using maxItems as maxResults.`

| Lite field | Read as |
| --- | --- |
| `searches`, `startUrls` | Same name |
| `searchCommunityName` | `withinSubreddit` |
| `maxItems` | `maxResults`, the cap for the whole run |
| `maxPostCount` | `maxItemsPerSource`, the cap for each search or link |
| `sort`, `time` | Search order and period (Reddit Search Scraper) |
| `searchPosts`, `searchComments`, `searchCommunities`, `searchUsers` | The result type to search |
| `postDateLimit` | `postedAfter` |
| `commentDateLimit` | `onlyCommentsNewerThan` |
| `maxComments`, `skipComments` | Comment cap and the comment switch |
| `proxy` | `proxyConfiguration` |

Check three things before you replace a scheduled job:

1. **Delete `sessionToken`.** It is not needed, and you should not send a Reddit cookie to any tool that does not need it.
2. **Attached replies are off by default on Reddit Search Scraper and Reddit Scraper.** To get comments under each matching post, add `"includeComments": true` and a `"maxCommentsPerPost"` value.
3. **Set `includeNSFW` yourself.** DeepMine Actors include NSFW posts unless you send `"includeNSFW": false`.

For a full conversion of a saved input file, use the [Reddit Scraper Lite converter guide](from-trudax.md).

## Output field map

Most post fields keep their Lite names: `dataType`, `id`, `parsedId`, `url`, `username`, `title`, `body`, `communityName`, `parsedCommunityName`, `upVotes`, `createdAt`, `scrapedAt`, and `imageUrls`.

| Lite field | Reddit Search Scraper and Reddit Comments Scraper | Reddit Scraper |
| --- | --- | --- |
| `numberOfComments` | `commentsCount` | `numberOfComments` and `commentsCount` |
| `upVoteRatio` | `upvoteRatio` | `upVoteRatio` and `upvoteRatio` |
| `contentType` | `postType` | `contentType` and `postType` |

## Cost per 1,000 results

Published Apify Store prices on December 4, 2026, in USD per 1,000 results.

| Apify plan | Reddit Scraper Lite | DeepMine Reddit Actors | DeepMine is lower by |
| --- | ---: | ---: | ---: |
| Free | $1.80 plus platform usage | $0.49 | 3.7x |
| Starter (Bronze) | $1.53 plus platform usage | **$0.35** | 4.4x |
| Scale (Silver) | $1.27 plus platform usage | $0.29 | 4.4x |
| Business (Gold) | $1.00 plus platform usage | **$0.12** | 8.3x |

DeepMine Actors charge **no start fee** and no platform usage on top of the result price. Subreddit Scraper is $0.45 on Free. In the benchmark below, Reddit Scraper Lite's passing case cost $1.74 per 1,000 results on Starter once platform usage was added.

## Speed and reliability

**Benchmark, December 3, 2026.** Two public cases of 10 results each on Apify at Starter prices, no Reddit login sent to any Actor. DeepMine ran on Reddit Posts Scraper, which uses the same Reddit engine and price as Reddit Search Scraper.

| Case | DeepMine | Reddit Scraper Lite |
| --- | --- | --- |
| Keyword search, past month | 10 rows in 7.8s | Failed: search needs a Reddit session |
| r/Entrepreneur top posts, past week | 10 rows in 4.2s | 10 rows in 42.4s |

**Public 30-day run success on Apify Store, December 4, 2026:**

| Actor | Runs in 30 days | Succeeded |
| --- | ---: | ---: |
| trudax/reddit-scraper-lite | 1,071,739 | 6.0% |
| deepmine/reddit-comments-scraper | 73,407 | 99.7% |
| deepmine/subreddit-scraper | 110 | 99.1% |
| deepmine/reddit-scraper | 61 | 98.4% |
| deepmine/reddit-search-scraper | 132,758 | 97.6% |

## What happens when a run finds nothing

A run with zero rows is never a silent success. The status message says why, for example `0 rows from 1 source. Reddit has nothing matching this input: try other words, a longer period or fewer filters.`, or that Reddit refused the request and nothing is wrong with your input. The `OUTPUT` record lists every source with its status and reason. Rows you do not receive are not charged.

[All migration guides](README.md) · [n8n templates](../README.md#import-an-n8n-workflow)
