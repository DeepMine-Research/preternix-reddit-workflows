import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const load = (file) => JSON.parse(readFileSync(new URL('../n8n/' + file, import.meta.url), 'utf8'));
const lead = load('reddit-lead-alerts-slack-notion.json');
const brand = load('reddit-brand-monitor-google-sheets-crm.json');
const node = (workflow, name) => workflow.nodes.find((candidate) => candidate.name === name);
const plain = (value) => JSON.parse(JSON.stringify(value));

function runCode(workflow, name, state, data, prior = {}) {
  return plain(runInNewContext('(function () {\n' + node(workflow, name).parameters.jsCode + '\n})()', {
    $input: { first: () => ({ json: data }) },
    $getWorkflowStaticData: () => state,
    $: (name) => ({ all: () => prior[name], first: () => prior[name][0] }),
  }, { timeout: 1000 }));
}

const post = {
  id: 't3_ab12', type: 'post', title: 'Looking for a tool <@channel>',
  postUrl: 'https://old.reddit.com/r/tools/comments/ab12/topic/?ref=test',
  body: '=EXAMPLE()', subreddit: 'tools', score: 7, matchedKeywords: ['tool'],
  createdAt: '2026-12-02T00:00:00Z',
};
const comment = {
  id: 'c123', type: 'comment', body: 'Any recommendations?',
  commentUrl: '/r/tools/comments/ab12/_/c123/', postTitle: 'Tool suggestions', subreddit: 'tools',
};
const irrelevant = {
  id: 'zz99', type: 'post', title: 'Tool update',
  postUrl: '/r/tools/comments/zz99/update/', body: 'We shipped an update.',
};
const invalidComment = {
  id: 'x999', type: 'comment', body: 'Looking for ideas',
  commentUrl: '/r/tools/comments/x999/update/',
};
const hostileUrl = { ...post, id: 'xx88', postUrl: 'https://example.org/r/tools/comments/xx88/topic/' };

test('lead alerts pick unique buying signals and escape Slack mentions', () => {
  const state = {};
  const rows = [post, { ...post, id: 'ab12' }, comment, irrelevant, invalidComment, hostileUrl];
  const selection = runCode(lead, 'Find New High-Intent Leads', state, { body: rows });
  assert.deepEqual(selection[0].json.leads.map((row) => row.reddit_key), ['t3_ab12', 't1_c123']);
  assert.match(selection[0].json.text, /&lt;@channel&gt;/);
  assert.match(selection[0].json.text, /https:\/\/www\.reddit\.com\/r\/tools\/comments\/ab12\/topic\//);
  assert.deepEqual(state, {});
  const prior = { 'Find New High-Intent Leads': selection };
  const notionRows = runCode(lead, 'Prepare Notion Rows', state, {}, prior);
  assert.deepEqual(notionRows.map(({ json }) => json.reddit_key), ['t3_ab12', 't1_c123']);
  assert.deepEqual(runCode(lead, 'Remember Delivered Leads', state, {}, prior), [{ json: { delivered: 2 } }]);
  assert.deepEqual(runCode(lead, 'Find New High-Intent Leads', state, { body: rows }), []);
});

test('brand monitor skips recent IDs, accepts expired ones, and maps a stable CRM key', () => {
  const state = { delivered: { t3_ab12: Date.now(), t1_c123: Date.now() - 31 * 86400000 } };
  const rows = [post, comment, comment, irrelevant, { type: 'summary' }, hostileUrl, invalidComment];
  const mentions = runCode(brand, 'Map New Mentions', state, { body: rows });
  assert.deepEqual(mentions.map(({ json }) => json.reddit_key), ['t1_c123', 't3_zz99']);
  const prior = { 'Map New Mentions': mentions };
  assert.deepEqual(runCode(brand, 'Prepare CRM Rows', state, {}, prior), mentions);
  assert.equal(node(brand, 'Send to CRM Webhook').disabled, true);
  assert.equal(node(brand, 'Upsert Mentions in Google Sheets').parameters.options.cellFormat, 'RAW');
  assert.deepEqual(runCode(brand, 'Remember Delivered Mentions', state, {}, prior), [{ json: { delivered: 2 } }]);
  assert.deepEqual(runCode(brand, 'Map New Mentions', state, { body: rows }), []);
});

test('workflows read only successful datasets and mark delivery after all destinations', () => {
  const variants = [
    [lead, ['Send Slack Digest', 'Prepare Notion Rows', 'Create Notion Pages', 'Remember Delivered Leads']],
    [brand, ['Upsert Mentions in Google Sheets', 'Prepare CRM Rows', 'Send to CRM Webhook', 'Remember Delivered Mentions']],
  ];
  for (const [workflow, delivery] of variants) {
    const names = new Set(workflow.nodes.map(({ name }) => name));
    assert.equal(names.size, workflow.nodes.length);
    for (const [name, connections] of Object.entries(workflow.connections)) {
      assert.ok(names.has(name));
      for (const edge of connections.main.flat()) assert.ok(names.has(edge.node));
    }
    assert.throws(() => runCode(workflow, 'Check Actor Success', {}, { data: { status: 'FAILED' } }), /FAILED/);
    assert.deepEqual(runCode(workflow, 'Check Actor Success', {}, {
      data: { status: 'SUCCEEDED', defaultDatasetId: 'example' },
    }), [{ json: { datasetId: 'example' } }]);
    for (let i = 0; i < delivery.length - 1; i++) {
      assert.equal(workflow.connections[delivery[i]].main[0][0].node, delivery[i + 1]);
    }
  }
});
