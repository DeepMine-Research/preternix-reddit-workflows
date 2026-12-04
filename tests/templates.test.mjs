import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';

const load = (file) => JSON.parse(readFileSync(new URL('../n8n/' + file, import.meta.url), 'utf8'));
const lead = load('reddit-lead-monitoring-no-cookies.json');
const sentiment = load('reddit-brand-sentiment-pipeline.json');
const thread = load('reddit-comment-thread-export.json');
const rss = load('reddit-rss-feed-replacement.json');
const node = (workflow, name) => workflow.nodes.find((candidate) => candidate.name === name);
const plain = (value) => JSON.parse(JSON.stringify(value));

function runCode(workflow, name, state, data, prior = {}) {
  return plain(runInNewContext('(function () {\n' + node(workflow, name).parameters.jsCode + '\n})()', {
    $input: { first: () => ({ json: data }) },
    $getWorkflowStaticData: () => state,
    $: (ref) => ({ all: () => prior[ref], first: () => prior[ref][0] }),
  }, { timeout: 1000 }));
}

// Row shapes as Reddit Search Scraper and Reddit Comments Scraper write them.
const searchPost = {
  dataType: 'post', id: 't3_1xzei0t', parsedId: '1xzei0t', title: 'Looking for an alternative to Hubspot',
  url: 'https://www.reddit.com/r/smallbusiness/comments/1xzei0t/looking_for_an_alternative/',
  permalink: '/r/smallbusiness/comments/1xzei0t/looking_for_an_alternative/',
  body: 'We need a cheaper CRM.', communityName: 'r/smallbusiness', parsedCommunityName: 'smallbusiness',
  username: 'founder', upVotes: 12, commentsCount: 9, createdAt: '2026-12-04T10:00:00Z', searchQuery: 'alternative to Hubspot',
};
const searchComment = {
  dataType: 'comment', id: 't1_pawwejz', parsedId: 'pawwejz', postTitle: 'CRM thread',
  url: 'https://www.reddit.com/r/sales/comments/1wkziub/crm_thread/pawwejz/',
  permalink: '/r/sales/comments/1wkziub/crm_thread/pawwejz/', parentId: 't3_1wkziub', depth: 0,
  body: 'Any suggestions for a CRM?', communityName: 'r/sales', username: 'rep', upVotes: 3,
  createdAt: '2026-12-04T11:00:00Z',
};
const noSignal = { ...searchPost, id: 't3_aaaa1', parsedId: 'aaaa1', title: 'Our quarterly update', body: 'Shipped.',
  url: 'https://www.reddit.com/r/smallbusiness/comments/aaaa1/update/' };
const hiring = { ...searchPost, id: 't3_bbbb2', parsedId: 'bbbb2', title: '[Hiring] looking for a CRM admin',
  url: 'https://www.reddit.com/r/smallbusiness/comments/bbbb2/hiring/' };
const offsite = { ...searchPost, id: 't3_cccc3', parsedId: 'cccc3',
  url: 'https://example.org/r/smallbusiness/comments/cccc3/x/', permalink: 'https://example.org/x' };
const wrongComment = { ...searchComment, id: 't1_dddd4', parsedId: 'dddd4',
  url: 'https://www.reddit.com/r/sales/comments/1wkziub/crm_thread/', permalink: '' };

test('every new template is a well-formed n8n import wired to a DeepMine Actor', () => {
  const actors = [
    [lead, 'deepmine~reddit-search-scraper'],
    [sentiment, 'deepmine~reddit-sentiment-tracker'],
    [thread, 'deepmine~reddit-comments-scraper'],
    [rss, 'deepmine~subreddit-scraper'],
  ];
  for (const [workflow, actor] of actors) {
    const names = new Set(workflow.nodes.map(({ name }) => name));
    assert.equal(names.size, workflow.nodes.length);
    assert.equal(new Set(workflow.nodes.map(({ id }) => id)).size, workflow.nodes.length);
    for (const [name, connections] of Object.entries(workflow.connections)) {
      assert.ok(names.has(name), name);
      for (const target of connections.main.flat()) assert.ok(names.has(target.node), target.node);
    }
    const start = node(workflow, 'Start Actor').parameters;
    assert.match(start.url, new RegExp('^https://api\\.apify\\.com/v2/acts/' + actor + '/runs\\?timeout=\\d+&maxTotalChargeUsd=0\\.\\d+$'));
    assert.equal(typeof JSON.parse(start.jsonBody), 'object');
    assert.equal(workflow.active, false);
    assert.doesNotMatch(JSON.stringify(workflow.nodes), /apify_api_|sessionToken|cookie/i);
    for (const request of workflow.nodes.filter(({ type }) => type === 'n8n-nodes-base.httpRequest')) {
      assert.equal(request.parameters.genericAuthType, 'httpBearerAuth');
    }
    assert.throws(() => runCode(workflow, 'Check Actor Success', {}, { data: { status: 'FAILED' } }), /FAILED/);
  }
});

test('lead monitoring keeps unique buying signals with their own Reddit links', () => {
  const state = {};
  const rows = [searchPost, { ...searchPost }, searchComment, noSignal, hiring, offsite, wrongComment, { dataType: 'community' }];
  const leads = runCode(lead, 'Find New Leads', state, { body: rows });
  assert.deepEqual(leads.map(({ json }) => json.reddit_key), ['t3_1xzei0t', 't1_pawwejz']);
  assert.equal(leads[0].json.reddit_url, 'https://www.reddit.com/r/smallbusiness/comments/1xzei0t/looking_for_an_alternative/');
  assert.equal(leads[0].json.subreddit, 'smallbusiness');
  assert.equal(leads[0].json.buying_signals, 'looking for, alternative to');
  assert.equal(leads[1].json.reddit_url, 'https://www.reddit.com/r/sales/comments/1wkziub/crm_thread/pawwejz/');
  assert.deepEqual(state, {});
  const prior = { 'Find New Leads': leads };
  assert.deepEqual(runCode(lead, 'Remember Delivered Leads', state, {}, prior), [{ json: { delivered: 2 } }]);
  assert.deepEqual(runCode(lead, 'Find New Leads', state, { body: rows }), []);
  assert.equal(node(lead, 'Upsert Leads in Google Sheets').parameters.options.cellFormat, 'RAW');
});

test('sentiment pipeline maps labels, skips repeats, and escapes the Slack digest', () => {
  // Row shape as deepmine/reddit-sentiment-tracker writes it: type "mention", contentType "post" or "comment",
  // prefixed ids, absolute links (a comment link uses "_" for the post slug), and summary rows mixed in.
  const post = {
    rank: 1, type: 'mention', contentType: 'post', id: 't3_ab12', title: 'Example Studio broke my export <@channel>',
    sentiment: 'negative', sentimentScore: -0.4, buzzScore: 3.2,
    postUrl: 'https://www.reddit.com/r/design/comments/ab12/export/', commentUrl: null,
    subreddit: 'design', matchedKeywords: ['Example Studio'], score: 5, createdAt: '2026-12-04T09:00:00.000Z',
  };
  const comment = {
    rank: 2, type: 'mention', contentType: 'comment', id: 't1_c123', title: 'Example Studio broke my export',
    body: 'Example Studio is great', bodySnippet: 'Example Studio is great', sentiment: 'positive', sentimentScore: 0.5,
    buzzScore: 1.1, postUrl: 'https://www.reddit.com/r/design/comments/ab12/',
    commentUrl: 'https://www.reddit.com/r/design/comments/ab12/_/c123/', subreddit: 'design',
    matchedKeywords: ['Example Studio'], score: 2, createdAt: '2026-12-04T09:30:00.000Z',
  };
  const state = { delivered: { t3_old1: Date.now() } };
  const rows = [post, comment, { ...comment }, { type: 'summary', keyword: 'Example Studio', totalMentions: 2 },
    { ...post, id: 't3_old1', postUrl: 'https://www.reddit.com/r/design/comments/old1/x/' }];
  const mapped = runCode(sentiment, 'Map New Sentiment Rows', state, { body: rows });
  assert.deepEqual(mapped.map(({ json }) => [json.reddit_key, json.type, json.sentiment]),
    [['t3_ab12', 'post', 'negative'], ['t1_c123', 'comment', 'positive']]);
  assert.equal(mapped[1].json.reddit_url, 'https://www.reddit.com/r/design/comments/ab12/_/c123/');
  const prior = { 'Map New Sentiment Rows': mapped };
  const [digest] = runCode(sentiment, 'Build Sentiment Digest', state, {}, prior);
  assert.match(digest.json.text, /2 new mentions\): 1 positive, 1 negative, 0 neutral/);
  assert.match(digest.json.text, /&lt;@channel&gt;/);
  assert.match(digest.json.text, /<https:\/\/www\.reddit\.com\/r\/design\/comments\/ab12\/export\/>/);
  assert.deepEqual(runCode(sentiment, 'Remember Delivered Mentions', state, {}, prior), [{ json: { delivered: 2 } }]);
  assert.deepEqual(runCode(sentiment, 'Map New Sentiment Rows', state, { body: rows }), []);
  const order = ['Upsert Sentiment in Google Sheets', 'Build Sentiment Digest', 'Send Digest to Slack', 'Remember Delivered Mentions'];
  for (let i = 0; i < order.length - 1; i++) assert.equal(sentiment.connections[order[i]].main[0][0].node, order[i + 1]);
});

test('thread export keeps the post and every comment with tree fields', () => {
  const threadPost = { ...searchPost, title: 'Tool thread' };
  const reply = { ...searchComment, id: 't1_zz9', parsedId: 'zz9', parentId: 't1_pawwejz', depth: 1,
    url: 'https://www.reddit.com/r/sales/comments/1wkziub/crm_thread/zz9/' };
  const out = runCode(thread, 'Map Thread Rows', {}, { body: [threadPost, searchComment, reply, reply, wrongComment] });
  assert.deepEqual(out.map(({ json }) => [json.reddit_key, json.type, json.depth, json.parent_id]), [
    ['t3_1xzei0t', 'post', '', ''],
    ['t1_pawwejz', 'comment', 0, 't3_1wkziub'],
    ['t1_zz9', 'comment', 1, 't1_pawwejz'],
  ]);
  assert.equal(out[1].json.thread_title, 'CRM thread');
  assert.ok(!('Schedule' in thread.connections));
});

test('RSS replacement emits RSS Read item fields for new subreddit posts only', () => {
  const state = {};
  const rows = [searchPost, { ...searchPost }, searchComment, offsite, { dataType: 'community', id: 't5_x' }];
  const items = runCode(rss, 'Map to RSS Items', state, { body: rows });
  assert.equal(items.length, 1);
  const item = items[0].json;
  for (const key of ['id', 'title', 'link', 'author', 'content', 'contentSnippet', 'pubDate', 'isoDate']) assert.ok(key in item, key);
  assert.equal(item.id, 't3_1xzei0t');
  assert.equal(item.author, '/u/founder');
  assert.equal(item.link, 'https://www.reddit.com/r/smallbusiness/comments/1xzei0t/looking_for_an_alternative/');
  const prior = { 'Map to RSS Items': items };
  assert.deepEqual(runCode(rss, 'Remember Delivered Posts', state, {}, prior), [{ json: { delivered: 1 } }]);
  assert.deepEqual(runCode(rss, 'Map to RSS Items', state, { body: rows }), []);
  assert.equal(rss.connections['Map to RSS Items'].main[0][0].node, 'Your Next Step');
  assert.equal(rss.connections['Your Next Step'].main[0][0].node, 'Remember Delivered Posts');
});
