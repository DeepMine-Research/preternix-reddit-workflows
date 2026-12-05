# Move an existing Reddit workflow to DeepMine

## Switch in one line

Each guide shows the Actor ID change in Python, Node.js, cURL, and n8n, the input and output field maps, and published prices on December 4, 2026. Your saved input keeps its field names: swap the Actor ID in code or n8n, or paste the input into the **JSON** tab of the DeepMine Actor's Input page in Apify Console.

| Switching from | Guide | What changes |
| --- | --- | --- |
| `trudax/reddit-scraper-lite` | [No session cookie, 4x to 8x lower cost](switch-from-trudax-reddit-scraper-lite.md) | Only the Actor ID for most inputs. Lite field names are read as they are. |
| `harshmaur/reddit-scraper` and Pro | [Same input keys, no start fee](switch-from-harshmaur-reddit-scraper.md) | Only the Actor ID for most inputs. Harshmaur field names are read as they are. |
| `automation-lab/reddit-scraper` | [No start fee, up to 5x lower post cost](switch-from-automation-lab-reddit-scraper.md) | Only the Actor ID. Change an `outputFormat` of `"default"` to `"standard"`. |
| `fatihtahta/reddit-scraper-search-fast` | [Explained empty runs, up to 9.9x lower cost](switch-from-fatihtahta-reddit-scraper-search-fast.md) | Only the Actor ID. Search Fast field names are read as they are. |
| `apify/reddit-scraper` | [Up to 20x lower cost per post](switch-from-apify-reddit-scraper.md) | Only the Actor ID, in every scrape mode |
| `maximedupre/reddit-comments-search-scraper` | [Search Reddit comments for $0.35 per 1,000](switch-from-maximedupre-reddit-comments-search-scraper.md) | Only the Actor ID. Comments Search field names are read as they are. |
| Reddit RSS feeds, the n8n RSS Read node, or the n8n Reddit node | [Reddit API and RSS shutdown guide](../reddit-api-and-rss-shutdown.md) | A drop-in n8n template that keeps RSS field names |

**NSFW filter.** Lowercase `includeNsfw` works as it is on Reddit Search Scraper, Reddit Scraper, Reddit Posts Scraper, and Reddit Comments Scraper: `"includeNsfw": false` keeps NSFW posts out. DeepMine includes NSFW posts by default, so if your old Actor left them out by default and your input never set the key, add `"includeNsfw": false`. On Subreddit Scraper and Reddit User Scraper, send `"includeNSFW": false` with capital letters when you use their own `subreddits` or `users` fields.

Every DeepMine Reddit Actor explains a run that returns zero rows in its status message and `OUTPUT` record, so an empty dataset never passes as a silent success.

## Converter guides

The switch guides above need no conversion. To rewrite a saved input with DeepMine's own field names instead, convert it locally with Python 3.9+ or Node.js 18+. Start with a saved input, review the warnings, then paste the output into the target Actor listed in your guide.

| Move from | Main input changes |
| --- | --- |
| [Trudax Reddit Scraper Lite](from-trudax.md) | Keep search terms and URLs; map separate run, post, and comment caps. |
| [Automation Lab Reddit Scraper](from-automation-lab.md) | Map query and URL aliases, attached replies, and row-level Markdown. |
| [Harshmaur Reddit Scraper or Pro](from-harshmaur.md) | Map search types, community scope, per-keyword caps, and dates. |
| [Fatihtahta Reddit Scraper Search Fast](from-fatihtahta.md) | Map queries, subreddit feeds, dates, and strict matching. |
| [Clearpath Reddit Search or Bulk Comments](from-clearpath.md) | Map plain searches and explicit subreddits, or a list of thread URLs. |

## Convert an input

```bash
python3 migrations/convert_input.py trudax input.json
node migrations/convert_input.mjs trudax input.json
```

The commands are interchangeable and accept `-` for standard input. Replace `trudax` with `automation-lab`, `harshmaur`, `fatihtahta`, `clearpath`, or `clearpath-bulk`. The converter reads JSON and writes only the converted input to standard output. Review messages appear on standard error. No credentials or dependencies are needed.

When your source input needs several runs, add `--plan`. The output is an array of objects with `actor` and `input` fields. Run the listed Actors separately with their respective input objects. Review per-run caps and deduplicate the combined dataset by content type and Reddit ID. Keep a copy of your old input and verify your date window, row types, and permalinks before replacing a scheduled job.

## Cost for comparable raw rows

USD for one run and 1,000 raw rows, using listed seller charges on December 4, 2026 UTC. The equivalent DeepMine raw-row rate is **$0.49 Free**, **$0.35 Bronze**, **$0.29 Silver**, and **$0.12 Gold** per 1,000 results.

| Source and workload | Source Free | Source Gold | DeepMine savings Free / Gold |
| --- | ---: | ---: | ---: |
| [Trudax Lite](https://apify.com/trudax/reddit-scraper-lite), raw results plus platform usage | $1.80 | $1.00 | 73% / 88% |
| [Automation Lab](https://apify.com/automation-lab/reddit-scraper), post rows | $1.153 | $0.603 | 58% / 80% |
| Automation Lab, comment rows | $0.753 | $0.393 | 35% / 69% |
| [Harshmaur](https://apify.com/harshmaur/reddit-scraper), raw results | $2.02 | $1.52 | 76% / 92% |
| [Harshmaur Pro](https://apify.com/harshmaur/reddit-scraper-pro), raw results | $1.51 | $0.61 | 68% / 80% |
| [Fatihtahta Search Fast](https://apify.com/fatihtahta/reddit-scraper-search-fast), raw results | $1.49 | $1.19 | 67% / 90% |
| [Clearpath Search](https://apify.com/clearpath/reddit-search-scraper), raw results | $1.00099 | $1.00099 | 51% / 88% |
| [Apify Reddit Scraper](https://apify.com/apify/reddit-scraper), post rows | $4.001 | $2.501 | 88% / 95% |
| Apify Reddit Scraper, comment rows | $3.201 | $2.001 | 85% / 94% |
| [Maxime Dupre Comments Search](https://apify.com/maximedupre/reddit-comments-search-scraper), comment rows | $2.65 | $2.65 | 82% / 95% |
| [Clearpath Bulk Comments](https://apify.com/clearpath/reddit-post-comments-bulk-scraper), 1 parent + 1,000 comments | $1.0035 | $1.0035 | 51% / 88% |

For the Bulk Comments example, DeepMine counts the parent row too: $0.49049 Free or $0.12012 Gold. Percentages are rounded and compare the same plan tier. These examples exclude account credits, taxes, separate usage charges, and optional services. Trudax Lite also bills platform usage to the user, and Apify Reddit Scraper charges a separate no-result event. AI labels, bundled documents, and managed delivery are different workloads. Check the Store listings for current rates.

For direct delivery, see the [Slack and Notion lead alerts](../README.md#slack-and-notion-lead-alerts) and [Google Sheets and HubSpot brand monitor](../README.md#brand-mentions-in-google-sheets-and-hubspot).
