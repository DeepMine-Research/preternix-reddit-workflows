import { readFile } from 'node:fs/promises';
import { ApifyClient } from 'apify-client';

const token = process.env.APIFY_TOKEN;
if (!token) throw new Error('Set APIFY_TOKEN before running this example.');

const inputPath = new URL('./reddit-search.json', import.meta.url);
const runInput = JSON.parse(await readFile(inputPath, 'utf8'));
const client = new ApifyClient({ token });
const run = await client.actor('deepmine/reddit-scraper').call(runInput, {
  maxTotalChargeUsd: 0.10,
  timeout: 240,
  log: null,
});
if (run.status !== 'SUCCEEDED' || !run.defaultDatasetId) {
  throw new Error(`Actor did not complete successfully: ${run.status}.`);
}
for await (const row of client.dataset(run.defaultDatasetId).iterateItems()) {
  console.log(JSON.stringify(row));
}
