# Reddit API and RSS Shutdown: Replace the n8n RSS Read and Reddit Nodes

Reddit's RSS feeds stopped on November 13, 2026, and apps that have not registered with Reddit start losing API access on January 12, 2027. This guide replaces Reddit RSS links, the n8n **RSS Read** node, and the n8n **Reddit** node with DeepMine Reddit Actors on Apify. You need an Apify API token. You do not need a Reddit account, a cookie, an OAuth app, or Reddit API approval.

- [Shutdown timeline](#shutdown-timeline)
- [What stops working](#what-stops-working)
- [Replace each feed or node](#replace-each-feed-or-node)
- [Drop-in n8n template for RSS Read](#drop-in-n8n-template-for-rss-read)
- [Field map for Reddit API JSON](#field-map-for-reddit-api-json)
- [Cost of an hourly feed](#cost-of-an-hourly-feed)

## Shutdown timeline

Reddit announced these changes on September 30, 2026. Dates as reported by [heise online](https://www.heise.de/en/news/Reddit-to-shut-down-RSS-feeds-and-public-API-11473400.html) and other press coverage:

| Date | What changes |
| --- | --- |
| October 31, 2026 | Reddit stops accepting new public API access requests. |
| November 13, 2026 | RSS feeds end for every subreddit. |
| January 12, 2027 | Apps and users that have not registered start losing API access. |
| March 2027 | Remaining public API access ends. |

## What stops working

- n8n **RSS Read** nodes and RSS Feed Trigger nodes that point at `reddit.com/....rss` links
- the n8n **Reddit** node, and other no-code Reddit connectors that use your own Reddit app
- feed readers and Slack or Discord feed bots that follow subreddit RSS links
- scripts that call the Reddit API with PRAW or your own OAuth client

## Replace each feed or node

| You used | Use this Actor ID | Input |
| --- | --- | --- |
| Subreddit RSS, such as `/r/SaaS/new/.rss` | [`deepmine/subreddit-scraper`](https://apify.com/deepmine/subreddit-scraper) | `{"subreddits": ["SaaS"], "sort": "new", "postedAfter": "1 hour"}` on an hourly schedule |
| Search RSS, such as `/search.rss?q=...` | [`deepmine/reddit-search-scraper`](https://apify.com/deepmine/reddit-search-scraper) | `{"searches": ["your keyword"], "searchSort": "new", "postedAfter": "1 day"}` |
| Thread comments RSS, such as `/comments/abc123/.rss` | [`deepmine/reddit-comments-scraper`](https://apify.com/deepmine/reddit-comments-scraper) | `{"startUrls": [{"url": "https://www.reddit.com/r/SaaS/comments/abc123/"}], "commentSort": "new"}` |
| User RSS, such as `/user/name/.rss` | [`deepmine/reddit-user-scraper`](https://apify.com/deepmine/reddit-user-scraper) | `{"users": ["name"], "postedAfter": "1 day"}` |
| n8n Reddit node: Post, Get Many | [`deepmine/subreddit-scraper`](https://apify.com/deepmine/subreddit-scraper) | `subreddits`, `sort` (`hot`, `new`, `top`, `rising`), and `maxItemsPerSource` |
| n8n Reddit node: Post, Search | [`deepmine/reddit-search-scraper`](https://apify.com/deepmine/reddit-search-scraper) | `searches`, `withinSubreddit`, `searchSort`, and `searchTime` |
| n8n Reddit node: Post Comment, Get Many | [`deepmine/reddit-comments-scraper`](https://apify.com/deepmine/reddit-comments-scraper) | The post link in `startUrls`, plus `maxCommentsPerPost` |
| A mix of the above in one run | [`deepmine/reddit-scraper`](https://apify.com/deepmine/reddit-scraper) | Any Reddit link in `startUrls`, plus `searches` |

Call any of them from n8n with the HTTP Request node or the Apify node, from Make with the Apify app, or from code:

```bash
curl -sS -X POST \
  "https://api.apify.com/v2/acts/deepmine~subreddit-scraper/run-sync-get-dataset-items?timeout=240&maxTotalChargeUsd=0.05" \
  -H "Authorization: Bearer $APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"subreddits":["SaaS"],"sort":"new","postedAfter":"1 hour","includeNSFW":false}'
```

## Drop-in n8n template for RSS Read

[reddit-rss-feed-replacement.json](n8n/reddit-rss-feed-replacement.json) runs Subreddit Scraper every hour and returns new posts with the same field names the RSS Read node gave for a Reddit feed: `title`, `link`, `author`, `content`, `contentSnippet`, `pubDate`, `isoDate`, and `id`. It also adds `subreddit`, `score`, and `comments`.

1. In n8n, create a workflow and choose **Import from File**.
2. Create a **Bearer Auth** credential with your Apify token. Select it on **Start Actor**, **Get Run Status**, and **Read Dataset**.
3. In **Start Actor**, replace the sample `subreddits`.
4. Replace **Your Next Step** with the nodes that followed your old RSS Read node. Keep **Remember Delivered Posts** as the last node so a post is sent only once.
5. Click **Execute workflow** to test. This starts a billable Actor run. Publish the workflow to turn on the hourly schedule.

Two differences from RSS: `content` is plain text instead of HTML, and `author` uses Reddit's `/u/name` form. The template remembers delivered posts for 30 days during scheduled runs; manual test runs do not save that history.

## Field map for Reddit API JSON

If your next steps read fields from the Reddit node or the Reddit API, map them like this.

| Reddit API field | DeepMine field |
| --- | --- |
| `name` (for example `t3_abc123`) | `id` |
| `id` (for example `abc123`) | `parsedId` |
| `title` | `title` |
| `selftext` | `body` |
| `author` | `username` |
| `subreddit` | `parsedCommunityName` |
| `score`, `ups` | `upVotes` |
| `num_comments` | `commentsCount` |
| `upvote_ratio` | `upvoteRatio` |
| `created_utc` | `createdUtc`, or `createdAt` as an ISO date |
| `permalink` | `permalink`, or `url` for the full link |
| `over_18` | `over18` |

## Cost of an hourly feed

DeepMine Reddit Actors charge per result with no start fee: $0.49 on Free, $0.35 on Starter (Bronze), $0.29 on Scale (Silver), and $0.12 on Business (Gold) per 1,000 results, as published on December 4, 2026. Subreddit Scraper is $0.45 on Free. An hourly feed that finds 20 new posts an hour delivers 480 posts a day, which costs about $0.17 a day on Starter. An hour with no new posts costs nothing.

## What happens when a run finds nothing

A run with zero rows is never a silent success. The status message says why, for example that Reddit has nothing matching the input, that a subreddit is not found or not public, or that Reddit refused the request and nothing is wrong with your input. The `OUTPUT` record lists every source with its status and reason, so a quiet feed and a broken feed look different.

[Back to Reddit Workflows](README.md) · [Migration guides for other Reddit Actors](migrations/README.md)
