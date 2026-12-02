#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const readLocal = (file) => JSON.parse(readFileSync(new URL(file, import.meta.url), 'utf8'));
const profiles = readLocal('./profiles.json');
const contracts = readLocal('./actor-input-contracts.json');
const redditUrl = /^(?:https?:\/\/(?:(?:www|old|new|np|m)\.)?reddit\.com\/[^#\s]*|https?:\/\/redd\.it\/[a-z0-9]+\/?)$/i;
const subredditName = /^(?:https?:\/\/(?:(?:www|old|new|np|m)\.)?reddit\.com\/|\/)?(?:r\/)?([a-z0-9_]+)\/?$/i;
const booleanQuery = /\b(?:OR|AND|NOT)\b|["()]|(?:^|\s)[+-]\S|\b\w+:/;
const own = (obj, key) => Object.hasOwn(obj, key);
const object = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const unique = (values) => [...new Set(values)];

function validate(value, schema, path) {
  const types = {
    object: () => object(value),
    array: () => Array.isArray(value),
    string: () => typeof value === 'string',
    boolean: () => typeof value === 'boolean',
    integer: () => Number.isSafeInteger(value),
  };
  if (!types[schema.type]()) throw new Error(path + ' must be ' + schema.type + '.');
  if (schema.enum && !schema.enum.includes(value)) throw new Error(path + ' has an unsupported value.');
  for (const [key, compare] of [['minimum', (a, b) => a < b], ['maximum', (a, b) => a > b]]) {
    if (own(schema, key) && compare(value, schema[key])) {
      throw new Error(path + ' must satisfy ' + key + ' ' + schema[key] + '.');
    }
  }
  if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
    throw new Error(path + ' does not match the expected format.');
  }
  if (schema.minItems && value.length < schema.minItems) {
    throw new Error(path + ' must have at least ' + schema.minItems + ' items.');
  }
  if (schema.items) for (const item of value) validate(item, schema.items, path + '[]');
  if (schema.properties) {
    for (const key of schema.required ?? []) {
      if (!own(value, key)) throw new Error(path + '.' + key + ' is required.');
    }
    for (const [key, item] of Object.entries(value)) {
      if (!own(schema.properties, key)) throw new Error(path + '.' + key + ' is not supported.');
      validate(item, schema.properties[key], path + '.' + key);
    }
  }
}

function present(value) {
  if (typeof value === 'string') return Boolean(value.trim());
  if (Array.isArray(value) || object(value)) return Object.keys(value).length !== 0;
  return value != null && value !== false;
}

export function convert(profile, source) {
  if (!own(profiles, profile)) throw new Error('Unknown source profile.');
  if (!object(source)) throw new Error('Source input must be a JSON object.');
  const rules = profiles[profile];
  const actor = rules.target;
  const data = { ...rules.defaults, ...source };
  const used = new Set();
  const jobs = [];
  const warnings = [];

  function get(key) {
    used.add(key);
    return own(data, key) ? data[key] : undefined;
  }
  function flag(key) {
    const value = get(key);
    if (value == null) return false;
    validate(value, { type: 'boolean' }, key);
    return value;
  }
  function number(key) {
    const value = get(key);
    if (value != null) validate(value, { type: 'integer', minimum: 0 }, key);
    return value;
  }
  function values(keys = [], urls = false) {
    const result = [];
    for (const key of keys) {
      const value = get(key);
      if (value == null || value === '') continue;
      for (let part of Array.isArray(value) ? value : [value]) {
        if (urls && object(part)) {
          if (!own(part, 'url') || Object.keys(part).length !== 1) {
            throw new Error(key + ' URL entries must contain only url.');
          }
          part = part.url;
        }
        if (typeof part !== 'string' || !part.trim()) throw new Error(key + ' entries must be nonempty strings.');
        part = part.trim();
        if (urls && !redditUrl.test(part)) throw new Error(key + ' must contain Reddit URLs.');
        result.push(part);
      }
    }
    return unique(result);
  }
  function subreddit(value) {
    const match = subredditName.exec(value);
    if (!match) throw new Error('Enter one subreddit per scope, by name or URL.');
    return match[1].toLowerCase();
  }
  function add(payload) {
    validate(payload, contracts[actor], actor);
    jobs.push({ actor: 'deepmine/' + actor, input: payload });
  }

  const common = {};
  for (const [old, next] of Object.entries(rules.fields)) {
    const value = get(old);
    if (old === 'maxResults' && number(old) === 0) {
      warnings.push('An unlimited result count still has platform and Actor limits.');
      continue;
    }
    if (value != null && value !== '') common[next] = value;
  }

  const urls = profile === 'trudax' && flag('ignoreStartUrls') ? [] : values(rules.urls, true);
  let queries = values(rules.queries);
  const scopes = unique(values(rules.scopes).map(subreddit));
  let sort = rules.sort ? get(rules.sort) : undefined;
  const period = rules.time ? get(rules.time) : undefined;
  const nonblank = (value) => value === '' ? undefined : value;
  const since = rules.commentSince ? nonblank(get(rules.commentSince)) : undefined;
  const before = rules.commentBefore ? nonblank(get(rules.commentBefore)) : undefined;
  let kinds = rules.kinds ? Object.keys(rules.kinds).filter((kind) => flag(rules.kinds[kind])) : ['posts'];
  let forceNew = false;
  const bounded = (window) => (window != null && window !== '' && window !== 'all')
    || own(common, 'postedAfter') || own(common, 'postedBefore');

  if (profile === 'trudax') {
    if (flag('skipCommunity')) Object.assign(common, { includeCommunityInfo: false, includeCommunityRules: false });
    if (flag('skipUserPosts')) common.userContent = ['profile', 'comments'];
    if (flag('searchMedia')) warnings.push('Media-only search has no equivalent. Post rows can still contain media URLs.');
    if (flag('includeMediaLinks')) warnings.push('Media URLs are part of supported post rows; there is no separate switch.');
  }
  if (profile === 'automation-lab') {
    const format = get('outputFormat');
    if (format === 'rag-markdown') {
      common.outputFormat = 'rag_markdown';
      warnings.push('Markdown is per row; assemble a thread document downstream.');
    } else if (format != null && format !== '' && format !== 'default') {
      throw new Error('Use standard output and build fine-tuning JSONL downstream.');
    }
    if (own(data, 'deduplicatePosts') && !flag('deduplicatePosts')) {
      warnings.push('The target can deduplicate posts found through overlapping sources.');
    }
  }
  if (profile === 'harshmaur' && values(['subredditUrls']).length) {
    throw new Error('Full Subreddit Scrape needs a separate subreddit migration; see the guide.');
  }
  if (profile === 'fatihtahta') {
    const strictSearch = flag('strictSearch');
    const strictTokenFilter = flag('strictTokenFilter');
    if (strictSearch || strictTokenFilter) {
      common.matchMode = 'all';
      warnings.push('All-term matching approximates strict search; URL matching can differ.');
    }
    if (urls.length && queries.length) {
      queries = [];
      warnings.push('Direct URLs take precedence over general queries.');
    }
    forceNew = flag('forceSortNewForTimeFilteredRuns');
    if (forceNew && bounded(period)) sort = 'new';
  }
  if (profile === 'clearpath' && queries.some((term) => booleanQuery.test(term))) {
    throw new Error('Rewrite Boolean, quoted, or fielded queries as plain terms before conversion.');
  }
  if (profile === 'clearpath') {
    const content = get('contentType');
    if (!['posts', 'comments', 'both'].includes(content)) throw new Error('contentType must be posts, comments, or both.');
    kinds = content === 'both' ? ['posts', 'comments'] : [content];
    if (flag('autoDiscoverSubreddits') && !scopes.length) {
      warnings.push('Automatic subreddit discovery is unavailable. Add explicit scopes if needed.');
    }
    if (flag('requireQueryTerms')) {
      common.matchMode = 'all';
      warnings.push('All-term matching replaces query-term enforcement; matching text can differ.');
    }
    if (scopes.length > 1) warnings.push('The result cap applies to each subreddit job, not to the original combined search.');
  }
  if (profile === 'clearpath-bulk') {
    if (present(get('postUrlsFile')) || present(get('queries')) || flag('postsOnly')) {
      throw new Error('Bulk conversion supports explicit thread URLs for comment collection only.');
    }
    if (!urls.length || urls.some((url) => !/\/comments\/[a-z0-9]+(?:\/|$)|^https?:\/\/redd\.it\//i.test(url))) {
      throw new Error('Bulk conversion requires explicit Reddit thread URLs.');
    }
    let limit = number('maxCommentsPerPost');
    if (limit === 0) {
      limit = 100000;
      warnings.push('Unlimited comments become up to 100,000 comments per thread.');
    }
    if (limit != null) common.maxCommentsPerPost = limit;
    common.commentSort = get('sort') === 'best' ? 'confidence' : get('sort');
    common.commentDepth = flag('expandAllComments') ? 10 : 1;
    warnings.push('Comment depth approximates expansion; coverage can differ.');
    add({ ...common, startUrls: urls.map((url) => ({ url })) });
  } else {
    const limits = Object.fromEntries(Object.entries(rules.limits ?? {}).map(([kind, key]) => [kind, number(key)]));
    if (profile === 'automation-lab' && limits.posts === 0) {
      limits.posts = 100000;
      warnings.push('Unlimited posts become up to 100,000 items per source.');
    }
    const enabled = rules.attachSwitch ? flag(rules.attachSwitch) : profile === 'trudax' && !flag('skipComments');
    const cap = rules.attached ? number(rules.attached) : undefined;
    const attached = enabled && cap !== 0;
    if (profile === 'trudax' && attached && own(common, 'maxResults')) {
      warnings.push('The run cap includes parent rows and replies.');
    }
    if (attached) {
      common.includeComments = true;
      if (cap != null) common.maxCommentsPerPost = cap;
      if (profile === 'automation-lab' && get('commentDepth') != null) common.commentDepth = get('commentDepth');
      if (since != null) common.onlyCommentsNewerThan = since;
      if (before != null) warnings.push('An upper date limit for attached comments must be applied downstream.');
    } else if (profile !== 'clearpath') {
      common.includeComments = false;
    }

    function search(terms, scope, kind, chosenSort, window) {
      const limit = limits[kind];
      if (limit === 0) {
        warnings.push('Skipped ' + kind + ' search because its cap is zero.');
        return;
      }
      const payload = { ...common, searches: terms, searchType: kind };
      if (scope) payload.withinSubreddit = scope;
      if (chosenSort) {
        const options = contracts[actor].properties.searchSort.enum;
        if (!options.includes(chosenSort) || (kind === 'comments' && !['relevance', 'new', 'top'].includes(chosenSort))) {
          warnings.push(kind[0].toUpperCase() + kind.slice(1) + ' search uses relevance when the requested sort is unavailable.');
          chosenSort = 'relevance';
        }
        payload.searchSort = chosenSort;
      }
      if (window) payload.searchTime = window;
      if (limit != null) payload.maxItemsPerSource = limit;
      if (kind !== 'posts') {
        for (const key of ['includeComments', 'maxCommentsPerPost', 'commentDepth', 'onlyCommentsNewerThan']) delete payload[key];
      }
      if (kind === 'comments' && ['trudax', 'harshmaur'].includes(profile)) {
        for (const [key, value] of [['postedAfter', since], ['postedBefore', before]]) {
          delete payload[key];
          if (value != null) payload[key] = value;
        }
      }
      add(payload);
    }
    if (queries.length) {
      for (const kind of kinds) for (const scope of scopes.length ? scopes : [null]) search(queries, scope, kind, sort, period);
    }
    if (urls.length) {
      if (limits.posts === 0) throw new Error('The target needs a positive post cap for direct URLs.');
      const payload = { ...common, startUrls: urls.map((url) => ({ url })) };
      if (sort) payload.sort = sort;
      if (period) payload.time = period;
      if (limits.posts != null) payload.maxItemsPerSource = limits.posts;
      add(payload);
    }
    if (profile === 'fatihtahta') {
      const names = values(['subredditName']);
      const terms = values(['subredditKeywords']);
      if (terms.length && !names.length) throw new Error('subredditKeywords needs a subredditName.');
      if (names.length) {
        if (names.length !== 1) throw new Error('Provide one subredditName.');
        const name = subreddit(names[0]);
        let feedSort = get('subredditSort') || 'relevance';
        const feedPeriod = get('subredditTimeframe') || 'all';
        if (forceNew && bounded(feedPeriod)) feedSort = 'new';
        if (terms.length) search(terms, name, 'posts', feedSort, feedPeriod);
        else add({ ...common, subreddits: [name], sort: feedSort, time: feedPeriod, maxItemsPerSource: limits.posts });
      }
    }
  }
  if (!jobs.length) throw new Error('No supported URL or enabled search with a nonzero cap was found.');
  if (jobs.length > 1) warnings.push("Multiple jobs may overlap. Deduplicate the combined results and review each run's cap.");
  for (const key of Object.keys(source).sort()) {
    if (!used.has(key) && present(source[key])) warnings.push('Review ' + key + ': this field was not converted.');
  }
  return { jobs, warnings: unique(warnings) };
}

function main(args) {
  const usage = 'Usage: node migrations/convert_input.mjs PROFILE INPUT [--plan]\n'
    + 'Profiles: ' + Object.keys(profiles).join(', ') + '\n'
    + 'Pass - for stdin. --plan returns a list of Actor/input jobs.\n';
  if (args.includes('--help') || args.includes('-h')) {
    process.stdout.write(usage);
    return;
  }
  const positional = args.filter((arg) => arg !== '--plan');
  if (positional.length !== 2) throw new Error(usage.trimEnd());
  const [profile, input] = positional;
  const { jobs, warnings } = convert(profile, JSON.parse(readFileSync(input === '-' ? 0 : input, 'utf8')));
  for (const warning of warnings) process.stderr.write('Warning: ' + warning + '\n');
  if (!args.includes('--plan') && jobs.length !== 1) throw new Error('Multiple jobs are needed. Rerun with --plan.');
  process.stdout.write(JSON.stringify(args.includes('--plan') ? jobs : jobs[0].input, null, 2) + '\n');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2));
  } catch (error) {
    process.stderr.write('Error: ' + error.message + '\n');
    process.exitCode = 2;
  }
}
