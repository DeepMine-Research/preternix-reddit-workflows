import json
from pathlib import Path
import re
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "migrations"
sys.path.insert(0, str(MIGRATIONS))
from convert_input import CONTRACTS, validate  # noqa: E402

CLIS = ([sys.executable, "convert_input.py"], ["node", "convert_input.mjs"])
GUIDE_ACTORS = {
    "trudax": "reddit-scraper",
    "automation-lab": "reddit-scraper",
    "harshmaur": "reddit-scraper",
    "fatihtahta": "reddit-scraper",
    "clearpath": "reddit-search-scraper",
    "clearpath-bulk": "reddit-comments-scraper",
}


def run(cli, profile, payload, *flags):
    exe, script = cli
    return subprocess.run(
        [exe, str(MIGRATIONS / script), profile, "-", *flags],
        input=json.dumps(payload), text=True, capture_output=True, check=False,
    )


class InputMigrationTests(unittest.TestCase):
    def assert_sample(self, profile, before, after):
        for cli in CLIS:
            with self.subTest(profile=profile, cli=cli[1]):
                result = run(cli, profile, before)
                self.assertEqual(result.returncode, 0, result.stderr)
                self.assertEqual(json.loads(result.stdout), after)
                actor = GUIDE_ACTORS[profile]
                validate(json.loads(result.stdout), CONTRACTS[actor], actor)
                plan = run(cli, profile, before, "--plan")
                self.assertEqual(plan.returncode, 0, plan.stderr)
                self.assertEqual(json.loads(plan.stdout), [{"actor": f"deepmine/{actor}", "input": after}])

    def test_documented_inputs_convert_to_the_documented_outputs(self):
        for profile in GUIDE_ACTORS:
            guide = "clearpath" if profile == "clearpath-bulk" else profile
            content = (MIGRATIONS / f"from-{guide}.md").read_text(encoding="utf-8")
            blocks = re.findall(r"\x60{3}json\n(.*?)\n\x60{3}", content, re.S)
            start = 2 if profile == "clearpath-bulk" else 0
            before, after = (json.loads(block) for block in blocks[start:start + 2])
            self.assert_sample(profile, before, after)

    def test_mixed_searches_get_a_job_per_type_and_scope(self):
        source = {
            "queries": ["garden tools"], "contentType": "both",
            "subreddits": ["r/gardening", "https://www.reddit.com/r/HomeImprovement/"],
            "maxResults": 12, "sort": "hot",
        }
        plans = []
        for cli in CLIS:
            with self.subTest(cli=cli[1]):
                plan = run(cli, "clearpath", source, "--plan")
                self.assertEqual(plan.returncode, 0, plan.stderr)
                self.assertIn("each subreddit job", plan.stderr)
                self.assertIn("uses relevance", plan.stderr)
                jobs = json.loads(plan.stdout)
                plans.append(jobs)
                self.assertEqual(len(jobs), 4)
                self.assertEqual({(job["input"]["searchType"], job["input"]["withinSubreddit"])
                                  for job in jobs}, {("posts", "gardening"), ("posts", "homeimprovement"),
                                                     ("comments", "gardening"), ("comments", "homeimprovement")})
                for job in jobs:
                    self.assertEqual(job["input"]["maxResults"], 12)
                    validate(job["input"], CONTRACTS["reddit-search-scraper"], "reddit-search-scraper")
                no_plan = run(cli, "clearpath", source)
                self.assertEqual(no_plan.returncode, 2)
                self.assertEqual(no_plan.stdout, "")
                self.assertIn("--plan", no_plan.stderr)
        self.assertEqual(plans[0], plans[1])

    def test_direct_url_aliases_and_comments_are_separate_from_search(self):
        url = "https://www.reddit.com/r/gardening/comments/example/title/answer/"
        source = {"url": url, "comment_url": url, "searchQuery": "garden tools",
                  "commentContextMode": True, "includeComments": True, "maxPostsPerSource": 0}
        for cli in CLIS:
            with self.subTest(cli=cli[1]):
                result = run(cli, "automation-lab", source, "--plan")
                self.assertEqual(result.returncode, 0, result.stderr)
                search, direct = [job["input"] for job in json.loads(result.stdout)]
                self.assertEqual(search["searches"], ["garden tools"])
                self.assertEqual(direct["startUrls"], [{"url": url}])
                self.assertTrue(direct["commentContextMode"])
                self.assertEqual(direct["maxItemsPerSource"], 100000)
                self.assertNotIn("startUrls", search)

    def test_comment_and_post_dates_are_kept_separate(self):
        source = {"searchTerms": ["garden tools"], "searchComments": True,
                  "postedAfter": "2026-11-01", "commentedAfter": "2026-11-25",
                  "commentedBefore": "2026-11-29", "crawlCommentsPerPost": True}
        for cli in CLIS:
            with self.subTest(cli=cli[1]):
                result = run(cli, "harshmaur", source, "--plan")
                self.assertEqual(result.returncode, 0, result.stderr)
                posts, comments = [job["input"] for job in json.loads(result.stdout)]
                self.assertEqual(posts["postedAfter"], "2026-11-01")
                self.assertEqual(posts["onlyCommentsNewerThan"], "2026-11-25")
                self.assertNotIn("postedBefore", posts)
                self.assertEqual(comments["postedAfter"], "2026-11-25")
                self.assertEqual(comments["postedBefore"], "2026-11-29")
                self.assertIn("upper date limit", result.stderr)

    def test_unsupported_or_invalid_sources_emit_no_input(self):
        cases = (
            ("clearpath", {"query": "bike OR bus"}, "Boolean"),
            ("clearpath-bulk", {"postUrlsFile": "threads.csv"}, "explicit thread URLs"),
            ("clearpath-bulk", {"postUrl": "https://reddit.com/r/gardening/"}, "thread URLs"),
            ("trudax", {"startUrls": [{"url": "https://example.org/"}]}, "Reddit URLs"),
            ("trudax", {"searches": ["bike"], "maxItems": True}, "integer"),
            ("automation-lab", {"searchQuery": "bike", "includeComments": True, "commentDepth": 11}, "maximum"),
            ("fatihtahta", {"queries": ["bike"], "strictTokenFilter": "true"}, "boolean"),
            ("harshmaur", {"subredditUrls": ["r/gardening"]}, "separate subreddit migration"),
        )
        for cli in CLIS:
            for profile, source, message in cases:
                with self.subTest(cli=cli[1], profile=profile, source=source):
                    result = run(cli, profile, source, "--plan")
                    self.assertEqual(result.returncode, 2)
                    self.assertEqual(result.stdout, "")
                    self.assertIn(message, result.stderr)

    def test_json_files_and_new_workflow_inputs(self):
        for directory in ("examples", "mcp", "migrations", "n8n"):
            for path in (ROOT / directory).glob("*.json"):
                with self.subTest(path=path.name):
                    json.loads(path.read_text(encoding="utf-8"))
        workflows = {
            "reddit-lead-alerts-slack-notion.json": "reddit-lead-gen-scraper",
            "reddit-brand-monitor-google-sheets-crm.json": "reddit-brand-monitor",
        }
        for filename, actor in workflows.items():
            workflow = json.loads((ROOT / "n8n" / filename).read_text(encoding="utf-8"))
            self.assertFalse(workflow["active"])
            start = next(node["parameters"] for node in workflow["nodes"] if node["name"] == "Start Actor")
            self.assertIn("~" + actor + "/runs?", start["url"])
            validate(json.loads(start["jsonBody"]), CONTRACTS[actor], actor)
