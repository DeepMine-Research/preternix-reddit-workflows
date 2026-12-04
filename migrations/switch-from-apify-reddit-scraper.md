# Switching from apify/reddit-scraper: Up to 20x Lower Cost per Post

Move Apify Reddit Scraper jobs to DeepMine by changing the Actor ID and renaming the input keys for your scrape mode. Each DeepMine Actor covers one mode, so you do not send `scrapeMode`. No Reddit login, cookie, or OAuth app is needed, and there is no start fee or charge for empty results.

## Change one line, then rename keys

**Python** (`apify-client`)

```diff
- run = client.actor("apify/reddit-scraper").call(run_input=run_input)
+ run = client.actor("deepmine/reddit-search-scraper").call(run_input=run_input)
```

**Node.js or TypeScript** (`apify-client`)

```diff
- const run = await client.actor('apify/reddit-scraper').call(input);
+ const run = await client.actor('deepmine/reddit-search-scraper').call(input);
```

**cURL**

```diff
- https://api.apify.com/v2/acts/apify~reddit-scraper/run-sync-get-dataset-items
+ https://api.apify.com/v2/acts/deepmine~reddit-search-scraper/run-sync-get-dataset-items
```

Then rename the keys for a search:

```diff
  {
-   "scrapeMode": "posts",
-   "searchQueries": ["passkey rollout"],
-   "searchSort": "new",
-   "searchTimeFilter": "week",
-   "maxSearchResultsPerQuery": 25,
-   "includeNsfw": false
+   "searches": ["passkey rollout"],
+   "searchSort": "new",
+   "searchTime": "week",
+   "maxItemsPerSource": 25,
+   "includeNSFW": false
  }
```

A complete cURL call:

```bash
curl -sS -X POST \
  "https://api.apify.com/v2/acts/deepmine~reddit-search-scraper/run-sync-get-dataset-items?timeout=240&maxTotalChargeUsd=0.10" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"searches":["passkey rollout"],"searchSort":"new","searchTime":"week","maxItemsPerSource":25,"includeNSFW":false}'
```

## Pick the Actor for your scrape mode

| Your Apify Reddit Scraper input | Use this Actor ID | Rename |
| --- | --- | --- |
| `searchQueries` | [`deepmine/reddit-search-scraper`](https://apify.com/deepmine/reddit-search-scraper) | `searchQueries` to `searches`, `searchTimeFilter` to `searchTime`, `maxSearchResultsPerQuery` to `maxItemsPerSource`. `searchSort` keeps its name. |
| `communityNames` | [`deepmine/subreddit-scraper`](https://apify.com/deepmine/subreddit-scraper) | `communityNames` to `subreddits`, `communitySort` to `sort`, `communityTimeFilter` to `time`, `maxPostsPerCommunity` to `maxItemsPerSource` |
| `scrapeMode: "comments"` with post links in `startUrls` | [`deepmine/reddit-comments-scraper`](https://apify.com/deepmine/reddit-comments-scraper) | `maxCommentDepth` to `commentDepth` (1 to 10). `startUrls`, `commentSort`, and `maxCommentsPerPost` keep their names. |
| `usernames` | [`deepmine/reddit-user-scraper`](https://apify.com/deepmine/reddit-user-scraper) | `usernames` to `users`, and `maxPostsPerUser` to `maxItemsPerSource` |
| `startUrls` with mixed links | [`deepmine/reddit-scraper`](https://apify.com/deepmine/reddit-scraper) | Keep `startUrls` |
| `communityQueries` | [`deepmine/reddit-search-scraper`](https://apify.com/deepmine/reddit-search-scraper) | `communityQueries` to `searches`, plus `"searchType": "communities"` |

In every mode, rename `includeNsfw` to `includeNSFW`. DeepMine Actors read only the capitalized key and include NSFW posts by default, while Apify Reddit Scraper excludes them by default.

`communitySort: "rising"` and `"controversial"` work on Subreddit Scraper. User sort and user time filters have no equivalent yet; filter by `postedAfter` and `postedBefore` instead.

## Cost per 1,000 results

Published Apify Store prices on December 4, 2026, in USD. Apify Reddit Scraper also charges $0.001 per run start and $0.50 per 1,000 for its no-result event. DeepMine charges one rate for every result type and nothing for empty results.

| Apify plan | Apify posts | Apify comments | Apify users | DeepMine, any result type |
| --- | ---: | ---: | ---: | ---: |
| Free | $4.00 | $3.20 | $2.00 | $0.49 |
| Starter (Bronze) | $3.50 | $2.90 | $1.75 | **$0.35** |
| Scale (Silver) | $3.00 | $2.50 | $1.40 | $0.29 |
| Business (Gold) | $2.50 | $2.00 | $1.00 | **$0.12** |

On Starter, posts cost 10x less and comments 8.3x less. On Business, posts cost 20.8x less and comments 16.7x less.

**Public 30-day run success on Apify Store, December 4, 2026:** Apify Reddit Scraper 87.5% of 21,416 runs. DeepMine Reddit Comments Scraper 99.7% of 73,407 runs, Subreddit Scraper 99.1%, Reddit Scraper 98.4%, Reddit Search Scraper 97.6% of 132,758 runs.

## What happens when a run finds nothing

A run with zero rows is never a silent success. The status message says why, for example that Reddit has nothing matching the input, that a subreddit or user is not found or not public, or that Reddit refused the request and nothing is wrong with your input. The `OUTPUT` record lists every source with its status and reason. Empty results are not charged.

[All migration guides](README.md) · [n8n templates](../README.md#import-an-n8n-workflow)
