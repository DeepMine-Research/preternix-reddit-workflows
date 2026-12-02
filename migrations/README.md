# Move an existing Reddit workflow to DeepMine

Convert your Apify input file locally with Python 3.9+ or Node.js 18+. Start with a saved input, review the warnings, then paste the output into the target Actor listed in your guide.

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

USD for one run and 1,000 raw rows, using listed seller charges on December 2, 2026 UTC. The equivalent DeepMine raw-row rate is **$0.49 Free**, **$0.35 Bronze**, **$0.29 Silver**, and **$0.12 Gold** per 1,000 results.

| Source and workload | Source Free | Source Gold | DeepMine savings Free / Gold |
| --- | ---: | ---: | ---: |
| [Trudax Lite](https://apify.com/trudax/reddit-scraper-lite), saved results | $4.02 | $3.42 | 88% / 96% |
| Trudax Lite, announced Dec 3 UTC seller rates | $1.80 | $1.00 | 73% / 88% |
| [Automation Lab](https://apify.com/automation-lab/reddit-scraper), post rows | $1.153 | $0.603 | 58% / 80% |
| Automation Lab, comment rows | $0.753 | $0.393 | 35% / 69% |
| [Harshmaur](https://apify.com/harshmaur/reddit-scraper), raw results | $2.02 | $1.52 | 76% / 92% |
| [Harshmaur Pro](https://apify.com/harshmaur/reddit-scraper-pro), raw results | $1.51 | $0.61 | 68% / 80% |
| [Fatihtahta Search Fast](https://apify.com/fatihtahta/reddit-scraper-search-fast), raw results | $1.49 | $1.19 | 67% / 90% |
| [Clearpath Search](https://apify.com/clearpath/reddit-search-scraper), raw results | $1.00099 | $1.00099 | 51% / 88% |
| [Clearpath Bulk Comments](https://apify.com/clearpath/reddit-post-comments-bulk-scraper), 1 parent + 1,000 comments | $1.0035 | $1.0035 | 51% / 88% |

For the Bulk Comments example, DeepMine counts the parent row too: $0.49049 Free or $0.12012 Gold. Percentages are rounded and compare the same plan tier. These examples exclude account credits, taxes, separate usage charges, and optional services. Trudax's announced rates add platform usage. AI labels, bundled documents, and managed delivery are different workloads. Check the Store listings for current rates.

For direct delivery, see the [Slack and Notion lead alerts](../README.md#slack-and-notion-lead-alerts) and [Google Sheets and HubSpot brand monitor](../README.md#brand-mentions-in-google-sheets-and-hubspot).
