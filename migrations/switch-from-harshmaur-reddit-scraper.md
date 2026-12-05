# Switching from harshmaur/reddit-scraper: Same Input Keys, No Start Fee, 4x to 12x Lower Cost

DeepMine Reddit Scraper reads Harshmaur Reddit Scraper's input keys, including `searchTerms`, `withinCommunity`, `maxPostsCount`, `subredditUrls`, and `postUrls`. Most saved inputs run after you change one line: the Actor ID. No Reddit login, cookie, or OAuth app is needed.

- [Change one line](#change-one-line)
- [Pick the Actor for your input](#pick-the-actor-for-your-input)
- [Input fields that work as they are](#input-fields-that-work-as-they-are)
- [Output field map](#output-field-map)
- [Cost per 1,000 results](#cost-per-1000-results)
- [What happens when a run finds nothing](#what-happens-when-a-run-finds-nothing)

## Change one line

**Python** (`apify-client`)

```diff
- run = client.actor("harshmaur/reddit-scraper").call(run_input=run_input)
+ run = client.actor("deepmine/reddit-scraper").call(run_input=run_input)
```

**Node.js or TypeScript** (`apify-client`)

```diff
- const run = await client.actor('harshmaur/reddit-scraper').call(input);
+ const run = await client.actor('deepmine/reddit-scraper').call(input);
```

**cURL, or the URL in an n8n HTTP Request node**

```diff
- https://api.apify.com/v2/acts/harshmaur~reddit-scraper/run-sync-get-dataset-items
+ https://api.apify.com/v2/acts/deepmine~reddit-scraper/run-sync-get-dataset-items
```

**Apify Console:** open the Actor's Input tab, switch to **JSON**, and paste your saved Harshmaur input.

A complete Python example with a saved Harshmaur input:

```python
import os
from decimal import Decimal

from apify_client import ApifyClient

client = ApifyClient(token=os.environ["APIFY_TOKEN"])
run_input = {
    "searchTerms": ["project management software"],
    "withinCommunity": "smallbusiness",
    "searchSort": "new",
    "searchTime": "week",
    "maxPostsCount": 30,
    "includeNSFW": False,
}
run = client.actor("deepmine/reddit-scraper").call(
    run_input=run_input,
    max_total_charge_usd=Decimal("0.10"),
)
for row in client.dataset(run.default_dataset_id).iterate_items():
    print(row["url"], row.get("title"))
```

The same run with cURL:

```bash
curl -sS -X POST \
  "https://api.apify.com/v2/acts/deepmine~reddit-scraper/run-sync-get-dataset-items?timeout=240&maxTotalChargeUsd=0.10" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"searchTerms":["project management software"],"withinCommunity":"smallbusiness","searchSort":"new","searchTime":"week","maxPostsCount":30,"includeNSFW":false}'
```

## Pick the Actor for your input

| You used | Use this Actor ID |
| --- | --- |
| `harshmaur/reddit-scraper` or `harshmaur/reddit-scraper-pro` | [`deepmine/reddit-scraper`](https://apify.com/deepmine/reddit-scraper) |
| `harshmaur/reddit-comments-scraper` with `postUrls` | [`deepmine/reddit-comments-scraper`](https://apify.com/deepmine/reddit-comments-scraper) |
| Full subreddit feeds | [`deepmine/subreddit-scraper`](https://apify.com/deepmine/subreddit-scraper) with community names in `subreddits` |
| Keyword search only | [`deepmine/reddit-search-scraper`](https://apify.com/deepmine/reddit-search-scraper) |
| AI sentiment labels | [`deepmine/reddit-sentiment-tracker`](https://apify.com/deepmine/reddit-sentiment-tracker) labels each mention positive, negative, or neutral with a score. It does not use an LLM. |

## Input fields that work as they are

Reddit Scraper reads these Harshmaur fields and logs a short note for each one it renames.

| Harshmaur field | Read as |
| --- | --- |
| `startUrls`, `searchSort`, `searchTime`, `maxCommentsPerPost`, `postedAfter`, `postedBefore`, `includeNSFW` | Same name |
| `searchTerms` | `searches` |
| `withinCommunity` | `withinSubreddit` |
| `searchPosts`, `searchComments`, `searchCommunities` | The result type to search |
| `maxPostsCount` | `maxItemsPerSource` |
| `maxCommentsCount` | Its own cap for comment search results |
| `subredditUrls` | `subreddits` |
| `postUrls` | Added to `startUrls` |
| `commentedAfter`, `commentedBefore` | Date window for comments |
| `onlyWithFlair` | Same filter |

Check two things before you replace a scheduled job:

1. **Turn attached replies on yourself.** If you used `crawlCommentsPerPost: true`, also send `"includeComments": true`. Reddit Scraper's own switch is off by default.
2. **Send `"includeNSFW": false` to match Harshmaur's default.** DeepMine Actors include NSFW posts unless you turn them off.

AI analysis, custom labels, and push-to-Slack or Notion settings have no equivalent in Reddit Scraper. Use the [n8n templates](../README.md#import-an-n8n-workflow) for alerts, and the [Harshmaur converter guide](from-harshmaur.md) for the full field list.

## Output field map

Harshmaur's field names come from its public README on December 4, 2026. `title`, `body`, `upVotes`, `communityName`, `createdAt`, `dataType`, `commentsCount`, `upvoteRatio`, `authorId`, `authorFlairText`, `bodyHtml`, and `videoUrl` keep the same names.

| Harshmaur field | DeepMine field |
| --- | --- |
| `postUrl` | `url` |
| `authorName` | `username` |
| `images` | `imageUrls` (`images` is also present) |
| `crawledAt` | `scrapedAt` |
| Comment `commentUpVotes` | `upVotes` |
| Comment `commentCreatedAt` | `createdAt` |
| Comment `subredditName` | `parsedCommunityName` |

## Cost per 1,000 results

Published Apify Store prices on December 4, 2026, in USD. DeepMine charges no start fee.

| Apify plan | Harshmaur Reddit Scraper | Harshmaur Pro | Harshmaur Comments | DeepMine Reddit Actors |
| --- | ---: | ---: | ---: | ---: |
| Free | $2.00 | $1.50 | $1.50 | $0.49 |
| Starter (Bronze) | $1.80 | $1.40 | $1.50 | **$0.35** |
| Scale (Silver) | $1.60 | $1.30 | $1.50 | $0.29 |
| Business (Gold) | $1.50 | $0.60 | $1.50 | **$0.12** |
| Start fee per run | $0.02 per GB of memory | $0.01 per GB of memory | $0.02 per GB of memory | none |

On Starter, DeepMine is 4x to 5.1x lower. On Business, it is 5x to 12.5x lower. Harshmaur charges extra for AI analysis and custom labels.

**Public 30-day run success on Apify Store, December 4, 2026:** Reddit Comments Scraper 99.7% of 73,407 runs, Subreddit Scraper 99.1%, Reddit Scraper 98.4%, Reddit Search Scraper 97.6% of 132,758 runs. Harshmaur Reddit Scraper: 98.6%. Harshmaur Pro: 99.0%.

## What happens when a run finds nothing

A run with zero rows is never a silent success. The status message says why, for example that Reddit has nothing matching the input, that a source is not found or not public, or that Reddit refused the request and nothing is wrong with your input. The `OUTPUT` record lists every source with its status and reason. Rows you do not receive are not charged.

[All migration guides](README.md) · [n8n templates](../README.md#import-an-n8n-workflow)
