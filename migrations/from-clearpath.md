# Migrate from Clearpath Reddit Search or Bulk Comments

Use [DeepMine Reddit Search Scraper](https://apify.com/deepmine/reddit-search-scraper/input-schema) for plain keyword searches. For direct thread lists, use [DeepMine Reddit Comments Scraper](https://apify.com/deepmine/reddit-comments-scraper/input-schema).

1. Export the current Search input. Run `python3 migrations/convert_input.py clearpath input.json`.
2. Use `--plan` when `contentType` is `both` or several explicit subreddits are selected. The cap applies to each job; enforce a combined cap downstream if needed.
3. Copy only the converted input into Reddit Search Scraper. For known thread URLs, follow the separate Bulk Comments example below.

### Clearpath Search input

```json
{
  "query": "project management software",
  "subreddit": "smallbusiness",
  "contentType": "posts",
  "sort": "new",
  "timeFilter": "week",
  "maxResults": 60,
  "autoDiscoverSubreddits": false,
  "requireQueryTerms": true
}
```

### DeepMine input

```json
{
  "maxResults": 60,
  "matchMode": "all",
  "searches": [
    "project management software"
  ],
  "searchType": "posts",
  "withinSubreddit": "smallbusiness",
  "searchSort": "new",
  "searchTime": "week"
}
```

### Clearpath Bulk Comments input

Run `python3 migrations/convert_input.py clearpath-bulk threads.json` with the JSON below. Copy the result into Reddit Comments Scraper. The dataset can include parent rows in addition to comments.

```json
{
  "postUrls": [
    "https://www.reddit.com/r/AskReddit/comments/1k2vnz0/"
  ],
  "sort": "best",
  "maxCommentsPerPost": 80,
  "expandAllComments": true
}
```

### DeepMine Comments input

```json
{
  "maxCommentsPerPost": 80,
  "commentSort": "confidence",
  "commentDepth": 10,
  "startUrls": [
    {
      "url": "https://www.reddit.com/r/AskReddit/comments/1k2vnz0/"
    }
  ]
}
```

### What to review

- Rewrite Boolean, quoted, excluded, or fielded terms before converting. Run OR alternatives separately, apply exclusions downstream, or set `matchMode: "phrase"` manually for a literal phrase.
- `requireQueryTerms` becomes `matchMode: "all"`. The text fields checked can differ. Supply explicit subreddits if you used automatic community discovery.
- In Bulk Comments, convert a CSV/TXT file to a JSON list of thread URLs first. If the source discovered threads by keyword, use a separate search step and feed the resulting thread URLs into Comments. For a posts-only export, use [Reddit Posts Scraper](https://apify.com/deepmine/reddit-posts-scraper/input-schema).
- `best` becomes `confidence`. Comment expansion maps to a depth of 10, or 1 without expansion. Apply Q&A filters and hour-based windows downstream when you need those exact rules.

[Back to the migration guide and price comparison](README.md).
