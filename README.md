# Preternix Reddit Workflows

Collect public Reddit posts and comments, send brand alerts to Slack, capture buying signals in Google Sheets, or index Reddit discussions in a retrieval pipeline. This MIT-licensed starter kit includes n8n workflow imports, MCP configs for AI agents, and Python and Node.js examples for [Preternix Reddit Actors on Apify](https://apify.com/deepmine/reddit-scraper).

- [Run a search in Python or Node.js](#run-a-reddit-search)
- [Import an n8n workflow](#import-an-n8n-workflow)
- [Connect an AI agent with MCP](#connect-an-ai-agent-with-mcp)
- [Load Reddit Markdown into LangChain or LlamaIndex](#load-cited-markdown-for-rag)

## Which Reddit Actor should I use?

Start with **Reddit Scraper** for mixed inputs, such as a search term and a thread URL in one run. Pick a specialist when you know the source or want ranked mentions, buying signals, or community discovery.

| Actor | Use it for | Free | Starter | Business |
| --- | --- | ---: | ---: | ---: |
| [Reddit Scraper](https://apify.com/deepmine/reddit-scraper) | Search and collect posts, comments, users, and communities | $0.49 | $0.39 | $0.29 |
| [Reddit Posts Scraper](https://apify.com/deepmine/reddit-posts-scraper) | Read posts by keyword, subreddit, user, or URL | $0.49 | $0.39 | $0.29 |
| [Reddit Comments Scraper](https://apify.com/deepmine/reddit-comments-scraper) | Read comments and nested replies from thread URLs | $0.49 | $0.39 | $0.29 |
| [Subreddit Scraper](https://apify.com/deepmine/subreddit-scraper) | Collect posts from communities you already know | $0.45 | $0.39 | $0.29 |
| [Reddit Search Scraper](https://apify.com/deepmine/reddit-search-scraper) | Search by keyword across posts, comments, communities, or users | $0.59 | $0.49 | $0.39 |
| [Reddit User Scraper](https://apify.com/deepmine/reddit-user-scraper) | Collect public profiles, posts, or comments from usernames | $0.49 | $0.39 | $0.29 |
| [Reddit API](https://apify.com/deepmine/reddit-api) | Get structured Reddit rows from URLs and search terms | $0.49 | $0.39 | $0.29 |
| [Reddit Subreddit Finder](https://apify.com/deepmine/reddit-subreddit-finder) | Discover communities by topic, with optional rules and activity | $0.99 | $0.79 | $0.59 |
| [Reddit Trends Finder](https://apify.com/deepmine/subreddit-trend-finder) | Rank rising, hot, or new threads by momentum | $1.49 | $1.19 | $0.79 |
| [Reddit Mentions Scraper](https://apify.com/deepmine/reddit-mentions-scraper) | Find posts and comments mentioning a brand or phrase | $0.59 | $0.49 | $0.39 |
| [Reddit Lead Generation Scraper](https://apify.com/deepmine/reddit-lead-gen-scraper) | Find public buying and recommendation requests | $0.59 | $0.49 | $0.39 |
| [Reddit Brand Monitor](https://apify.com/deepmine/reddit-brand-monitor) | Track brand mentions and engagement | $0.59 | $0.49 | $0.39 |
| [Reddit Sentiment Tracker](https://apify.com/deepmine/reddit-sentiment-tracker) | Find mentions with sentiment labels and scores | $0.59 | $0.49 | $0.39 |

The table shows USD per 1,000 delivered results, checked December 2, 2026 (UTC). Each Actor charges per result with no start fee. See its Store listing for all plans and current rates.

## Run a Reddit search

Create an [Apify API token](https://console.apify.com/settings/integrations) and set `APIFY_TOKEN` in your shell or secret manager. In Bash, you can paste it without showing it or saving it in your shell history:

```bash
read -rs APIFY_TOKEN
export APIFY_TOKEN
```

From the repository root, use either quickstart:

**Python 3.11+**

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install 'apify-client>=3,<4'
python examples/reddit_search.py
```

**Node.js 22.18+**

```bash
npm --prefix examples run search
```

Both examples read [the same input](examples/reddit-search.json) and print one JSON object per line. The input searches r/webdev for passkey posts, limits the run to 10 rows, and requests standard output. Each request caps Actor event charges at $0.10. Edit `searches` and `withinSubreddit` to try your topic. See the [Actor input schema](https://apify.com/deepmine/reddit-scraper/input-schema) for other inputs.

## Import an n8n workflow

1. In a recent n8n release, create a workflow and choose **Import from File**. Import one of the JSON files below.
2. Create an n8n **Bearer Auth** credential with your Apify token. Select it on **Start Actor**, **Get Run Status**, and **Read Dataset**. Edit the example input in **Start Actor**.
3. Connect the destination as described below. Click **Execute workflow** to test with your credentials. This starts a billable Actor run and can send messages or write rows.
4. Publish or activate the workflow when ready. Schedules use UTC. The starter caps each Actor run at $0.10 in Actor event charges and reads at most 100 dataset rows.

| Workflow | Schedule | Destination setup |
| --- | --- | --- |
| [Brand alerts](n8n/reddit-brand-alerts-slack.json) | Every 6 hours | Select a Slack OAuth2 credential and channel ID in **Send Brand Alerts to Slack**. Replace the sample keyword. Sends up to 10 linked mentions per run. |
| [Lead finder](n8n/reddit-lead-finder-sheets.json) | 09:00 daily | Select a Google Sheets credential and your spreadsheet ID in **Upsert Leads in Google Sheets**. Create a `Leads` tab with the headers below. |
| [Rising threads digest](n8n/subreddit-trends-digest.json) | 08:00 daily | Select a Slack OAuth2 credential and channel ID in **Send Trends Digest to Slack**. Set the subreddits you want to watch. |

Give the Slack app permission to post to your channel and invite it if required. Brand alerts search the past day, so consecutive alerts can overlap. The trends workflow sends a short message even when there are no rising threads.

For the lead workflow, paste these tab-separated headers into cell A1:

```text
reddit_url	type	subreddit	matched_keywords	title	excerpt	score	posted_at
```

Sheets updates rows by `reddit_url` and writes text as raw values. To use a CRM instead, connect its upsert node after **Map Lead Rows** and use `reddit_url` as your external key.

## Connect an AI agent with MCP

- **Claude Desktop:** Open **Settings > Developer > Edit Config**. Merge the server entry from [claude_desktop_config.json](mcp/claude_desktop_config.json) into your local config, replace `YOUR_APIFY_TOKEN` there, and restart Claude Desktop. This uses Node.js and `npx` on your PATH.
- **Cursor:** Merge the server entry from [cursor_mcp.json](mcp/cursor_mcp.json) into your global MCP config or your workspace's `.cursor/mcp.json`. Connect the server and sign in to Apify when prompted.
- **ChatGPT:** Where [custom MCP servers](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt) are available, use the server URL in the Cursor config and select OAuth.

Both configs select all 13 Reddit Actors plus the server tools for viewing Actor details, running with a budget, and reading datasets. Start with [10 Reddit research prompts](mcp/agent-prompts.md). Each prompt uses an Actor that currently supports `outputFormat: "rag_markdown"` and asks for Reddit permalinks.

## Load cited Markdown for RAG

Install the Apify Python dependency above, then choose either document loader:

```bash
python -m pip install 'langchain-core>=1,<2'
python rag/langchain_reddit_rag.py "passkeys" --subreddit webdev --limit 10
```

```bash
python -m pip install 'llama-index-core>=0.14,<0.15'
python rag/llamaindex_reddit_rag.py "passkeys" --subreddit webdev --limit 10
```

Both loaders read the dataset from `run.default_dataset_id`. They use the Actor's `ragMarkdown` as document text, `ragChunkId` as the document ID, and `ragMetadata.url` as `metadata["source"]`. Rows that lack cited Markdown are skipped. Call `load_documents()` to use the documents in your own index. Keep the source field through retrieval so answers can link to the original post or comment.

This kit is [MIT licensed](LICENSE). Apify usage and Reddit content are subject to their respective terms.
