# Migrate from Fatihtahta Reddit Scraper Search Fast

Use [DeepMine Reddit Scraper](https://apify.com/deepmine/reddit-scraper/input-schema) for keyword search, subreddit feeds, and direct posts.

1. Export your Search Fast input JSON.
2. Run `node migrations/convert_input.mjs fatihtahta input.json`. Use `--plan` if you also collect a separate subreddit feed.
3. Set the converted input in Reddit Scraper, then compare saved results at both ends of the date window.

### Fatihtahta input

```json
{
  "queries": [
    "passwordless login"
  ],
  "sort": "new",
  "timeframe": "month",
  "maxPosts": 40,
  "strictSearch": true,
  "maximize_coverage": true,
  "dateFrom": "2026-11-01",
  "dateTo": "2026-11-30",
  "includeNsfw": false
}
```

### DeepMine input

```json
{
  "includeNSFW": false,
  "postedAfter": "2026-11-01",
  "postedBefore": "2026-11-30",
  "maximizeCoverage": true,
  "matchMode": "all",
  "includeComments": false,
  "searches": [
    "passwordless login"
  ],
  "searchType": "posts",
  "searchSort": "new",
  "searchTime": "month",
  "maxItemsPerSource": 40
}
```

### What to review

- `queries` becomes `searches`; `dateFrom` and `dateTo` map to `postedAfter` and `postedBefore`. As in Search Fast, explicit URLs take precedence over general queries.
- `subredditName` alone becomes a feed input. With `subredditKeywords`, it becomes a scoped search. Each search or URL gets its own post cap; comments have a separate cap per post.
- Strict modes map to all-term matching. The target can match different text fields. Comment dates have a lower bound in the target; apply upper dates after export.
- Use [Reddit Sentiment Tracker](https://apify.com/deepmine/reddit-sentiment-tracker) for a separate sentiment pass. Keep your own classifier if you need the original taxonomy and confidence labels.

[Back to the migration guide and price comparison](README.md).
