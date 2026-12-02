# Migrate from Trudax Reddit Scraper Lite

Use [DeepMine Reddit Scraper](https://apify.com/deepmine/reddit-scraper/input-schema) for existing keyword searches and Reddit URLs.

1. Copy your Trudax input JSON. Remove any saved login details.
2. Run `python3 migrations/convert_input.py trudax input.json` from the repository root.
3. Paste the result into Reddit Scraper. If several result types are enabled, use `--plan` and create one run per listed input.

### Trudax input

```json
{
  "searches": [
    "passkey rollout"
  ],
  "searchCommunityName": "webdev",
  "searchPosts": true,
  "skipComments": true,
  "sort": "new",
  "time": "week",
  "maxItems": 40,
  "maxPostCount": 20,
  "includeNSFW": false
}
```

### DeepMine input

```json
{
  "maxResults": 40,
  "includeNSFW": false,
  "includeComments": false,
  "searches": [
    "passkey rollout"
  ],
  "searchType": "posts",
  "withinSubreddit": "webdev",
  "searchSort": "new",
  "searchTime": "week",
  "maxItemsPerSource": 20
}
```

### What to review

- `maxItems` becomes the run-wide `maxResults`; `maxPostCount` becomes the per-source post cap. Comment, community, and user searches use their own per-source caps. Splitting searches repeats the run cap.
- `skipComments` stops attached replies; the `searchComments` switch still controls keyword discovery of comments. `maxComments` limits both modes separately. `postDateLimit` and `commentDateLimit` become lower date limits for their respective rows.
- Media-only discovery has no exact equivalent. Review media URLs in post rows. Search sort `rising` falls back to relevance; a direct subreddit feed can still use `rising`.

[Back to the migration guide and price comparison](README.md).
