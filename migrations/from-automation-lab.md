# Migrate from Automation Lab Reddit Scraper

Use [DeepMine Reddit Scraper](https://apify.com/deepmine/reddit-scraper/input-schema) for search, Reddit URLs, and attached comments.

1. Export your current input JSON.
2. Run `python3 migrations/convert_input.py automation-lab input.json`. For combined searches and URLs, use `--plan`.
3. Paste each output input into Reddit Scraper and compare its row types and links with your saved dataset.

### Automation Lab input

```json
{
  "searchQueries": [
    "passkey rollout"
  ],
  "searchSubreddit": "webdev",
  "sort": "top",
  "timeFilter": "week",
  "maxPostsPerSource": 8,
  "includeComments": true,
  "maxCommentsPerPost": 10,
  "commentDepth": 2,
  "includeNsfw": false,
  "outputFormat": "rag-markdown"
}
```

### DeepMine input

```json
{
  "includeNSFW": false,
  "outputFormat": "rag_markdown",
  "includeComments": true,
  "maxCommentsPerPost": 10,
  "commentDepth": 2,
  "searches": [
    "passkey rollout"
  ],
  "searchType": "posts",
  "withinSubreddit": "webdev",
  "searchSort": "top",
  "searchTime": "week",
  "maxItemsPerSource": 8
}
```

### What to review

- `searchQueries` and `searchQuery` become `searches`. The four URL aliases become `startUrls`. A bare URL or a list of URLs is accepted.
- `maxPostsPerSource` maps to `maxItemsPerSource`, which excludes attached replies. The unlimited source setting becomes a 100,000-item cap per source. Comments retain their own cap and depth.
- `rag-markdown` becomes `rag_markdown`, with one Markdown row per item. To recreate a thread document, group on the parent post ID and keep comment permalinks. Build supervised fine-tuning JSONL and coverage reports downstream; those are separate output contracts.
- Retest comment context targeting on a saved comment URL. The separate context depth and destination settings have no direct mapping.

[Back to the migration guide and price comparison](README.md).
