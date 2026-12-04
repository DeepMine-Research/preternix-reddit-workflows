# Switching from fatihtahta/reddit-scraper-search-fast: Explained Empty Runs, Up to 9.9x Lower Cost

Move Reddit Scraper Search Fast jobs to DeepMine by changing the Actor ID and renaming a few input keys. Every DeepMine run that returns zero rows says why in its status message and `OUTPUT` record, so an empty dataset is never mistaken for "nothing on Reddit". No Reddit login, cookie, or OAuth app is needed.

## Change one line, then rename keys

**Python** (`apify-client`)

```diff
- run = client.actor("fatihtahta/reddit-scraper-search-fast").call(run_input=run_input)
+ run = client.actor("deepmine/reddit-search-scraper").call(run_input=run_input)
```

**Node.js or TypeScript** (`apify-client`)

```diff
- const run = await client.actor('fatihtahta/reddit-scraper-search-fast').call(input);
+ const run = await client.actor('deepmine/reddit-search-scraper').call(input);
```

**cURL**

```diff
- https://api.apify.com/v2/acts/fatihtahta~reddit-scraper-search-fast/run-sync-get-dataset-items
+ https://api.apify.com/v2/acts/deepmine~reddit-search-scraper/run-sync-get-dataset-items
```

Then rename the input keys:

```diff
  {
-   "queries": ["passwordless login"],
-   "sort": "new",
-   "timeframe": "month",
-   "maxPosts": 40,
-   "strictSearch": true,
-   "dateFrom": "2026-11-01",
-   "dateTo": "2026-11-30",
-   "includeNsfw": false
+   "searches": ["passwordless login"],
+   "searchSort": "new",
+   "searchTime": "month",
+   "maxItemsPerSource": 40,
+   "matchMode": "all",
+   "postedAfter": "2026-11-01",
+   "postedBefore": "2026-11-30",
+   "includeNSFW": false
  }
```

A complete cURL call:

```bash
curl -sS -X POST \
  "https://api.apify.com/v2/acts/deepmine~reddit-search-scraper/run-sync-get-dataset-items?timeout=240&maxTotalChargeUsd=0.10" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"searches":["passwordless login"],"searchSort":"new","searchTime":"month","maxItemsPerSource":40,"matchMode":"all","postedAfter":"2026-11-01","postedBefore":"2026-11-30","includeNSFW":false}'
```

To convert a saved input file automatically, run `node migrations/convert_input.mjs fatihtahta input.json`. The converter targets Reddit Scraper, which reads the same keys. See the [Search Fast converter guide](from-fatihtahta.md).

## Input field map

| Search Fast field | DeepMine field |
| --- | --- |
| `queries` | `searches` |
| `sort`, `timeframe` | `searchSort`, `searchTime` |
| `maxPosts` | `maxItemsPerSource` |
| `strictSearch`, `strictTokenFilter` | `matchMode: "all"`. Use `"phrase"` for an exact phrase. |
| `dateFrom`, `dateTo` | `postedAfter`, `postedBefore`. Ages such as `"7 days"` also work. |
| `urls` | Same name. It is read as `startUrls`. |
| `subredditName` with `subredditKeywords` | `withinSubreddit` and `searches` |
| `subredditName` alone | [`deepmine/subreddit-scraper`](https://apify.com/deepmine/subreddit-scraper) with `subreddits`, `sort`, and `time` |
| `scrapeComments`, `maxComments` | `includeComments`, `maxCommentsPerPost` |
| `commentDateFrom` | `onlyCommentsNewerThan` on [`deepmine/reddit-scraper`](https://apify.com/deepmine/reddit-scraper) |
| `maximize_coverage` | `maximizeCoverage` |
| `includeNsfw` | `includeNSFW`, with capital letters |

**Rename `includeNsfw` carefully.** DeepMine Actors read only `includeNSFW` and include NSFW posts by default.

`sentiment_analysis` and `content_analysis` have no equivalent in Reddit Search Scraper. For sentiment labels, run [`deepmine/reddit-sentiment-tracker`](https://apify.com/deepmine/reddit-sentiment-tracker) or import the [brand sentiment n8n template](../n8n/reddit-brand-sentiment-pipeline.json).

## Cost per 1,000 results

Published Apify Store prices on December 4, 2026, in USD. Neither Actor charges a start fee.

| Apify plan | Search Fast | DeepMine Reddit Actors | DeepMine is lower by |
| --- | ---: | ---: | ---: |
| Free | $1.49 | $0.49 | 3x |
| Starter (Bronze) | $1.39 | **$0.35** | 4x |
| Scale (Silver) | $1.29 | $0.29 | 4.4x |
| Business (Gold) | $1.19 | **$0.12** | 9.9x |

**Public 30-day run success on Apify Store, December 4, 2026:** Reddit Comments Scraper 99.7% of 73,407 runs, Subreddit Scraper 99.1%, Reddit Scraper 98.4%, Reddit Search Scraper 97.6% of 132,758 runs. Search Fast: 99.2%.

## What happens when a run finds nothing

A run with zero rows is never a silent success. The status message says why, for example `0 rows from 1 source. Reddit has nothing matching this input: try other words, a longer period or fewer filters.`, or that Reddit refused the request and nothing is wrong with your input. When strict matching removed every result, it says so and suggests a looser Match setting. The `OUTPUT` record lists every source with its status and reason. Rows you do not receive are not charged.

[All migration guides](README.md) · [n8n templates](../README.md#import-an-n8n-workflow)
