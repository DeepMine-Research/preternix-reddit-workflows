# Switching from apify/reddit-scraper: Change One Line, Up to 20x Lower Cost per Post

Move Apify Reddit Scraper jobs to DeepMine by changing the Actor ID. DeepMine Reddit Scraper reads Apify Reddit Scraper's input keys as they are, including `scrapeMode`, so your saved input runs unchanged in every scrape mode. No Reddit login, cookie, or OAuth app is needed, and there is no start fee or charge for empty results.

## Change one line

Keep your input. Change the Actor ID.

**Python** (`apify-client`)

```diff
- run = client.actor("apify/reddit-scraper").call(run_input=run_input)
+ run = client.actor("deepmine/reddit-scraper").call(run_input=run_input)
```

**Node.js or TypeScript** (`apify-client`)

```diff
- const run = await client.actor('apify/reddit-scraper').call(input);
+ const run = await client.actor('deepmine/reddit-scraper').call(input);
```

**cURL, or the URL in an n8n HTTP Request node**

```diff
- https://api.apify.com/v2/acts/apify~reddit-scraper/run-sync-get-dataset-items
+ https://api.apify.com/v2/acts/deepmine~reddit-scraper/run-sync-get-dataset-items
```

**Apify Console:** open the Actor's Input tab, switch to **JSON**, and paste your saved Apify Reddit Scraper input.

A complete cURL call with an Apify Reddit Scraper search input:

```bash
curl -sS -X POST \
  "https://api.apify.com/v2/acts/deepmine~reddit-scraper/run-sync-get-dataset-items?timeout=240&maxTotalChargeUsd=0.10" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"scrapeMode":"posts","searchQueries":["passkey rollout"],"searchSort":"new","searchTimeFilter":"week","maxSearchResultsPerQuery":25,"includeNsfw":false}'
```

The run log shows a short note for each key it reads, such as `Input: using searchQueries as searches.` `maxTotalChargeUsd` caps what one run can charge. Remove it or raise it for large jobs.

## Every scrape mode, one Actor ID

[`deepmine/reddit-scraper`](https://apify.com/deepmine/reddit-scraper) reads all of these. The specialist Actors in the last column read the same keys at the same price, if you prefer one Actor per job. Subreddit Scraper and Reddit User Scraper read them only when the input has no `startUrls`, `subreddits`, or `users` of its own, so delete a leftover `startUrls` before you switch to one of those two.

| Your Apify Reddit Scraper input | What DeepMine reads | Specialist Actor |
| --- | --- | --- |
| `searchQueries`, `searchSort`, `searchTimeFilter`, `maxSearchResultsPerQuery` | A Reddit search with that order and period, capped per search term | [`deepmine/reddit-search-scraper`](https://apify.com/deepmine/reddit-search-scraper) |
| `communityNames`, `communitySort`, `communityTimeFilter`, `maxPostsPerCommunity` | Each subreddit's feed with that order and period. `rising` and `controversial` work. | [`deepmine/subreddit-scraper`](https://apify.com/deepmine/subreddit-scraper) |
| `communityQueries` with `communityNames` | The search terms run inside each of those subreddits | [`deepmine/reddit-search-scraper`](https://apify.com/deepmine/reddit-search-scraper) |
| `usernames`, `maxPostsPerUser` | Each user's public profile, posts, and comments, capped per user | [`deepmine/reddit-user-scraper`](https://apify.com/deepmine/reddit-user-scraper) |
| `scrapeMode: "comments"` with post links in `startUrls` | Only the comments: post rows are not delivered or charged. `commentSort` and `maxCommentsPerPost` keep their names. | [`deepmine/reddit-comments-scraper`](https://apify.com/deepmine/reddit-comments-scraper) |
| `scrapeMode: "communities"` or `"users"` with `searchQueries` | A search for communities or users | [`deepmine/reddit-search-scraper`](https://apify.com/deepmine/reddit-search-scraper) |
| `startUrls` with mixed links | Every Reddit link it can read | None needed |
| `maxCommentDepth` | `commentDepth`. Apify counts top-level comments as depth 0 and DeepMine counts them as 1, so the number is converted for you. | |
| `includeNsfw` | `includeNSFW` | |

**NSFW posts.** `"includeNsfw": false` keeps NSFW posts out, exactly as it did on Apify Reddit Scraper. Inputs saved from the Apify form already contain it. If your API calls never sent `includeNsfw`, add `"includeNsfw": false`: Apify Reddit Scraper leaves NSFW posts out by default, and DeepMine includes them by default.

`userSort`, `userTimeFilter`, and `includeCommentReplies` have no effect on DeepMine. To limit user rows by date, add `postedAfter` and `postedBefore`.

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
