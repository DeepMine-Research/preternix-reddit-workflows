#!/usr/bin/env python3
"""Convert a Reddit scraper input locally. No credentials or network required."""

import argparse
import json
from pathlib import Path
import re
import sys

HERE = Path(__file__).resolve().parent
PROFILES = json.loads((HERE / "profiles.json").read_text(encoding="utf-8"))
CONTRACTS = json.loads((HERE / "actor-input-contracts.json").read_text(encoding="utf-8"))
REDDIT_URL = r"https?://(?:(?:www|old|new|np|m)\.)?reddit\.com/[^#\s]*|https?://redd\.it/[a-z0-9]+/?"
SUBREDDIT = r"(?:https?://(?:(?:www|old|new|np|m)\.)?reddit\.com/|/)?(?:r/)?([a-z0-9_]+)/?"
BOOLEAN_QUERY = r'\b(?:OR|AND|NOT)\b|["()]|(?:^|\s)[+-]\S|\b\w+:'


def validate(value, schema, path):
    checks = {
        "object": lambda: isinstance(value, dict),
        "array": lambda: isinstance(value, list),
        "string": lambda: isinstance(value, str),
        "boolean": lambda: type(value) is bool,
        "integer": lambda: type(value) is int and abs(value) <= 9007199254740991,
    }
    if not checks[schema["type"]]():
        raise ValueError(f"{path} must be {schema['type']}.")
    if "enum" in schema and value not in schema["enum"]:
        raise ValueError(f"{path} has an unsupported value.")
    for key, operator in (("minimum", lambda a, b: a < b), ("maximum", lambda a, b: a > b)):
        if key in schema and operator(value, schema[key]):
            raise ValueError(f"{path} must satisfy {key} {schema[key]}.")
    if "pattern" in schema and not re.search(schema["pattern"], value):
        raise ValueError(f"{path} does not match the expected format.")
    if "minItems" in schema and len(value) < schema["minItems"]:
        raise ValueError(f"{path} must have at least {schema['minItems']} items.")
    if "items" in schema:
        for item in value:
            validate(item, schema["items"], f"{path}[]")
    if "properties" in schema:
        for key in schema.get("required", []):
            if key not in value:
                raise ValueError(f"{path}.{key} is required.")
        for key, item in value.items():
            if key not in schema["properties"]:
                raise ValueError(f"{path}.{key} is not supported.")
            validate(item, schema["properties"][key], f"{path}.{key}")


def present(value):
    if isinstance(value, str):
        return bool(value.strip())
    if type(value) in (dict, list):
        return bool(value)
    return value is not None and value is not False


def convert(profile, source):
    """Return (jobs, warnings). Each job contains an Actor and its input."""
    if profile not in PROFILES:
        raise ValueError("Unknown source profile.")
    if not isinstance(source, dict):
        raise ValueError("Source input must be a JSON object.")
    rules = PROFILES[profile]
    actor = rules["target"]
    data = {**rules["defaults"], **source}
    used = set()
    jobs, warnings = [], []

    def get(key):
        used.add(key)
        return data.get(key)

    def flag(key):
        value = get(key)
        if value is None:
            return False
        validate(value, {"type": "boolean"}, key)
        return value

    def number(key):
        value = get(key)
        if value is not None:
            validate(value, {"type": "integer", "minimum": 0}, key)
        return value

    def values(keys, *, urls=False):
        result = []
        for key in keys:
            value = get(key)
            if value is None or value == "":
                continue
            if not isinstance(value, list):
                value = [value]
            for part in value:
                if urls and isinstance(part, dict):
                    if part.keys() != {"url"}:
                        raise ValueError(f"{key} URL entries must contain only url.")
                    part = part["url"]
                if not isinstance(part, str) or not part.strip():
                    raise ValueError(f"{key} entries must be nonempty strings.")
                part = part.strip()
                if urls and not re.fullmatch(REDDIT_URL, part, re.I):
                    raise ValueError(f"{key} must contain Reddit URLs.")
                if part not in result:
                    result.append(part)
        return result

    def subreddit(value):
        match = re.fullmatch(SUBREDDIT, value, re.I)
        if not match:
            raise ValueError("Enter one subreddit per scope, by name or URL.")
        return match[1].lower()

    def add(payload):
        validate(payload, CONTRACTS[actor], actor)
        jobs.append({"actor": f"deepmine/{actor}", "input": payload})

    common = {}
    for old, new in rules["fields"].items():
        value = get(old)
        if old == "maxResults":
            if number(old) == 0:
                warnings.append("An unlimited result count still has platform and Actor limits.")
                continue
        if value is not None and value != "":
            common[new] = value

    urls = [] if profile == "trudax" and flag("ignoreStartUrls") else values(rules.get("urls", []), urls=True)
    queries = values(rules.get("queries", []))
    scopes = list(dict.fromkeys(subreddit(v) for v in values(rules.get("scopes", []))))
    sort = get(rules["sort"]) if "sort" in rules else None
    period = get(rules["time"]) if "time" in rules else None
    since = get(rules["commentSince"]) if "commentSince" in rules else None
    before = get(rules["commentBefore"]) if "commentBefore" in rules else None
    if before == "":
        before = None
    if since == "":
        since = None
    kinds = [kind for kind, key in rules["kinds"].items() if flag(key)] if "kinds" in rules else ["posts"]

    if profile == "trudax":
        if flag("skipCommunity"):
            common.update(includeCommunityInfo=False, includeCommunityRules=False)
        if flag("skipUserPosts"):
            common["userContent"] = ["profile", "comments"]
        if flag("searchMedia"):
            warnings.append("Media-only search has no equivalent. Post rows can still contain media URLs.")
        if flag("includeMediaLinks"):
            warnings.append("Media URLs are part of supported post rows; there is no separate switch.")
    if profile == "automation-lab":
        fmt = get("outputFormat")
        if fmt == "rag-markdown":
            common["outputFormat"] = "rag_markdown"
            warnings.append("Markdown is per row; assemble a thread document downstream.")
        elif fmt not in (None, "", "default"):
            raise ValueError("Use standard output and build fine-tuning JSONL downstream.")
        if "deduplicatePosts" in data and not flag("deduplicatePosts"):
            warnings.append("The target can deduplicate posts found through overlapping sources.")
    if profile == "harshmaur" and values(["subredditUrls"]):
        raise ValueError("Full Subreddit Scrape needs a separate subreddit migration; see the guide.")
    if profile == "fatihtahta":
        strict_search = flag("strictSearch")
        strict_token_filter = flag("strictTokenFilter")
        if strict_search or strict_token_filter:
            common["matchMode"] = "all"
            warnings.append("All-term matching approximates strict search; URL matching can differ.")
        if urls and queries:
            queries = []
            warnings.append("Direct URLs take precedence over general queries.")
        force_new = flag("forceSortNewForTimeFilteredRuns")
        if force_new and (period not in (None, "", "all") or "postedAfter" in common or "postedBefore" in common):
            sort = "new"
    if profile == "clearpath":
        if any(re.search(BOOLEAN_QUERY, term) for term in queries):
            raise ValueError("Rewrite Boolean, quoted, or fielded queries as plain terms before conversion.")
    if profile == "clearpath":
        content = get("contentType")
        if content not in ("posts", "comments", "both"):
            raise ValueError("contentType must be posts, comments, or both.")
        kinds = ["posts", "comments"] if content == "both" else [content]
        if flag("autoDiscoverSubreddits") and not scopes:
            warnings.append("Automatic subreddit discovery is unavailable. Add explicit scopes if needed.")
        if flag("requireQueryTerms"):
            common["matchMode"] = "all"
            warnings.append("All-term matching replaces query-term enforcement; matching text can differ.")
        if len(scopes) > 1:
            warnings.append("The result cap applies to each subreddit job, not to the original combined search.")
    if profile == "clearpath-bulk":
        if present(get("postUrlsFile")) or present(get("queries")) or flag("postsOnly"):
            raise ValueError("Bulk conversion supports explicit thread URLs for comment collection only.")
        if not urls or any(not re.search(r"/comments/[a-z0-9]+(?:/|$)|^https?://redd\.it/", url, re.I) for url in urls):
            raise ValueError("Bulk conversion requires explicit Reddit thread URLs.")
        limit = number("maxCommentsPerPost")
        if limit == 0:
            limit = 100000
            warnings.append("Unlimited comments become up to 100,000 comments per thread.")
        if limit is not None:
            common["maxCommentsPerPost"] = limit
        common["commentSort"] = "confidence" if get("sort") == "best" else get("sort")
        common["commentDepth"] = 10 if flag("expandAllComments") else 1
        warnings.append("Comment depth approximates expansion; coverage can differ.")
        add({**common, "startUrls": [{"url": url} for url in urls]})
    else:
        limits = {kind: number(key) for kind, key in rules.get("limits", {}).items()}
        if profile == "automation-lab" and limits["posts"] == 0:
            limits["posts"] = 100000
            warnings.append("Unlimited posts become up to 100,000 items per source.")
        enabled = flag(rules["attachSwitch"]) if "attachSwitch" in rules else profile == "trudax" and not flag("skipComments")
        cap = number(rules["attached"]) if "attached" in rules else None
        attached = enabled and cap != 0
        if profile == "trudax" and attached and "maxResults" in common:
            warnings.append("The run cap includes parent rows and replies.")
        if attached:
            common["includeComments"] = True
            if cap is not None:
                common["maxCommentsPerPost"] = cap
            if profile == "automation-lab" and get("commentDepth") is not None:
                common["commentDepth"] = get("commentDepth")
            if since is not None:
                common["onlyCommentsNewerThan"] = since
            if before is not None:
                warnings.append("An upper date limit for attached comments must be applied downstream.")
        elif profile != "clearpath":
            common["includeComments"] = False

        def search(terms, scope, kind, chosen_sort, window):
            limit = limits.get(kind)
            if limit == 0:
                warnings.append(f"Skipped {kind} search because its cap is zero.")
                return
            payload = {**common, "searches": terms, "searchType": kind}
            if scope:
                payload["withinSubreddit"] = scope
            if chosen_sort:
                options = CONTRACTS[actor]["properties"]["searchSort"]["enum"]
                if chosen_sort not in options or (kind == "comments" and chosen_sort not in ("relevance", "new", "top")):
                    warnings.append(f"{kind.capitalize()} search uses relevance when the requested sort is unavailable.")
                    chosen_sort = "relevance"
                payload["searchSort"] = chosen_sort
            if window:
                payload["searchTime"] = window
            if limit is not None:
                payload["maxItemsPerSource"] = limit
            if kind != "posts":
                for key in ("includeComments", "maxCommentsPerPost", "commentDepth", "onlyCommentsNewerThan"):
                    payload.pop(key, None)
            if kind == "comments" and profile in ("trudax", "harshmaur"):
                for key, value in (("postedAfter", since), ("postedBefore", before)):
                    payload.pop(key, None)
                    if value is not None:
                        payload[key] = value
            add(payload)

        if queries:
            for kind in kinds:
                for scope in scopes or [None]:
                    search(queries, scope, kind, sort, period)
        if urls:
            if limits.get("posts") == 0:
                raise ValueError("The target needs a positive post cap for direct URLs.")
            payload = {**common, "startUrls": [{"url": url} for url in urls]}
            if sort:
                payload["sort"] = sort
            if period:
                payload["time"] = period
            if "posts" in limits and limits["posts"] is not None:
                payload["maxItemsPerSource"] = limits["posts"]
            add(payload)
        if profile == "fatihtahta":
            names = values(["subredditName"])
            terms = values(["subredditKeywords"])
            if terms and not names:
                raise ValueError("subredditKeywords needs a subredditName.")
            if names:
                if len(names) != 1:
                    raise ValueError("Provide one subredditName.")
                name = subreddit(names[0])
                feed_sort = get("subredditSort") or "relevance"
                feed_period = get("subredditTimeframe") or "all"
                if force_new and (feed_period != "all" or "postedAfter" in common or "postedBefore" in common):
                    feed_sort = "new"
                if terms:
                    search(terms, name, "posts", feed_sort, feed_period)
                else:
                    add({**common, "subreddits": [name], "sort": feed_sort, "time": feed_period,
                         "maxItemsPerSource": limits["posts"]})
    if not jobs:
        raise ValueError("No supported URL or enabled search with a nonzero cap was found.")
    if len(jobs) > 1:
        warnings.append("Multiple jobs may overlap. Deduplicate the combined results and review each run's cap.")
    for key in sorted(source.keys() - used):
        if present(source[key]):
            warnings.append(f"Review {key}: this field was not converted.")
    return jobs, list(dict.fromkeys(warnings))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("profile", choices=PROFILES)
    parser.add_argument("input", help="Input JSON file, or - for stdin")
    parser.add_argument("--plan", action="store_true", help="Output a list of Actor/input jobs")
    args = parser.parse_args()
    try:
        content = sys.stdin.read() if args.input == "-" else Path(args.input).read_text(encoding="utf-8")
        jobs, warnings = convert(args.profile, json.loads(content))
        for warning in warnings:
            print(f"Warning: {warning}", file=sys.stderr)
        if not args.plan and len(jobs) != 1:
            raise ValueError("Multiple jobs are needed. Rerun with --plan.")
        print(json.dumps(jobs if args.plan else jobs[0]["input"], indent=2, ensure_ascii=False))
    except (OSError, ValueError) as error:
        parser.exit(2, f"Error: {error}\n")


if __name__ == "__main__":
    main()
