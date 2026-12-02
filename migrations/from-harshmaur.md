# Migrate from Harshmaur Reddit Scraper or Pro

Both editions use the same input keys. Use [DeepMine Reddit Scraper](https://apify.com/deepmine/reddit-scraper/input-schema) for the raw collection portion.

1. Export your input and remove any saved destination credentials.
2. Run `node migrations/convert_input.mjs harshmaur input.json`. Use `--plan` when post, comment, and community searches need separate runs.
3. Copy each output input into Reddit Scraper. For direct alerts, import the [Slack and Notion lead workflow](../n8n/reddit-lead-alerts-slack-notion.json) and follow the [setup steps](../README.md#slack-and-notion-lead-alerts).

### Harshmaur input

```json
{
  "searchTerms": [
    "project management software"
  ],
  "withinCommunity": "smallbusiness",
  "searchPosts": false,
  "searchComments": true,
  "searchSort": "new",
  "searchTime": "week",
  "maxCommentsCount": 30,
  "commentedAfter": "2026-11-26",
  "includeNSFW": false
}
```

### DeepMine input

```json
{
  "includeNSFW": false,
  "searches": [
    "project management software"
  ],
  "searchType": "comments",
  "withinSubreddit": "smallbusiness",
  "searchSort": "new",
  "searchTime": "week",
  "maxItemsPerSource": 30,
  "postedAfter": "2026-11-26"
}
```

### What to review

- `searchTerms` becomes `searches`, and `withinCommunity` becomes `withinSubreddit`. Each search type uses its own result cap per keyword. `crawlCommentsPerPost` attaches replies to post results.
- Comment search takes its own lower and upper dates. Attached replies accept a lower date bound; apply an upper bound after export.
- Migrate Full Subreddit Scrape separately. Pass the named communities to [Subreddit Scraper](https://apify.com/deepmine/subreddit-scraper/input-schema), set a per-community cap, and compare coverage.
- Keep your own classification step if you rely on AI flags, custom labels, or flair presence. The alert workflow uses editable buying phrases and exclusions; it does not reproduce AI labels.

[Back to the migration guide and price comparison](README.md).
