# Switching from fatihtahta/reddit-scraper-search-fast: Change One Line, Explained Empty Runs, Up to 9.9x Lower Cost

Move Reddit Scraper Search Fast jobs to DeepMine by changing the Actor ID. Reddit Search Scraper reads Search Fast's input keys as they are, so your saved input runs unchanged. Every DeepMine run that returns zero rows says why in its status message and `OUTPUT` record, so an empty dataset is never mistaken for "nothing on Reddit". No Reddit login, cookie, or OAuth app is needed.

## Change one line

Keep your input. Change the Actor ID.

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

**cURL, or the URL in an n8n HTTP Request node**

```diff
- https://api.apify.com/v2/acts/fatihtahta~reddit-scraper-search-fast/run-sync-get-dataset-items
+ https://api.apify.com/v2/acts/deepmine~reddit-search-scraper/run-sync-get-dataset-items
```

**Apify Console:** open the Actor's Input tab, switch to **JSON**, and paste your saved Search Fast input.

A complete cURL call with a Search Fast input:

```bash
curl -sS -X POST \
  "https://api.apify.com/v2/acts/deepmine~reddit-search-scraper/run-sync-get-dataset-items?timeout=240&maxTotalChargeUsd=0.10" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"queries":["passwordless login"],"sort":"new","timeframe":"month","maxPosts":40,"dateFrom":"2026-11-01","dateTo":"2026-11-30","includeNsfw":false}'
```

The run log shows a short note for each key it reads, such as `Input: using queries as searches.` `maxTotalChargeUsd` caps what one run can charge. Remove it or raise it for large jobs.

## Input fields that work as they are

| Search Fast field | Read as |
| --- | --- |
| `queries` | `searches` |
| `sort` | `searchSort` |
| `timeframe` | `time` and `searchTime` |
| `maxPosts` | `maxItemsPerSource`, the cap for each search |
| `dateFrom`, `dateTo` | `postedAfter`, `postedBefore` |
| `forceSortNewForTimeFilteredRuns: true` | Newest first when a date window or `timeframe` is set |
| `strictTokenFilter: true` | `matchMode: "all"`: only results that contain every search word |
| `urls` | `startUrls`. When both `urls` and `queries` are given, the URLs are read, as Search Fast does. |
| `subredditName` alone | That subreddit's feed, with `subredditSort` and `subredditTimeframe` |
| `subredditName` with `subredditKeywords` | The keywords searched inside that subreddit |
| `scrapeComments`, `maxComments` | `includeComments`, `maxCommentsPerPost`. `maxComments` counts only when `scrapeComments` is true. |
| `commentDateFrom`, `commentDateTo` | `onlyCommentsNewerThan`, `commentedBefore` |
| `maximize_coverage` | `maximizeCoverage` |
| `includeNsfw` | `includeNSFW` |

**NSFW posts.** `"includeNsfw": false` keeps NSFW posts out, exactly as it did on Search Fast. Inputs saved from the Search Fast form already contain it. If your API calls never sent `includeNsfw`, add `"includeNsfw": false`: Search Fast leaves NSFW posts out by default, and DeepMine includes them by default.

These Search Fast options have no effect on DeepMine:

- `strictSearch`. For strict matching, use `strictTokenFilter: true` or `matchMode: "phrase"` for an exact phrase.
- `sentiment_analysis` and `content_analysis`. For sentiment labels, run [`deepmine/reddit-sentiment-tracker`](https://apify.com/deepmine/reddit-sentiment-tracker) or import the [brand sentiment n8n template](../n8n/reddit-brand-sentiment-pipeline.json).
- `mcpConnectors`.

To convert a saved input file to DeepMine's own field names instead, run `node migrations/convert_input.mjs fatihtahta input.json`. See the [Search Fast converter guide](from-fatihtahta.md).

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
