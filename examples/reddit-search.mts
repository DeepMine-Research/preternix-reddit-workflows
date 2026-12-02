import { readFile } from 'node:fs/promises';

const token = process.env.APIFY_TOKEN;
if (!token) throw new Error('Set APIFY_TOKEN before running this example.');

const inputPath = new URL('./reddit-search.json', import.meta.url);
const runInput = JSON.parse(await readFile(inputPath, 'utf8'));
const response = await fetch(
  'https://api.apify.com/v2/acts/deepmine~reddit-scraper/run-sync-get-dataset-items?timeout=240&maxTotalChargeUsd=0.10',
  {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(runInput),
    redirect: 'error',
    signal: AbortSignal.timeout(310_000),
  },
);
if (!response.ok) throw new Error(`Apify returned HTTP ${response.status}.`);
const rows = await response.json();
if (!Array.isArray(rows)) throw new Error('Apify did not return a dataset array.');
for (const row of rows) {
  console.log(JSON.stringify(row));
}
