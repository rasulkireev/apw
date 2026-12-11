import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { buildShareLinks } from '../src/components/share-links.mjs';

const url = 'https://www.rasulkireev.com/commit';
const title = 'Create Smarter & Better Git Commits with AI';
const text = 'Ever wonder why? #1 tip: 50% + more';

test('every share link carries the full title, description and canonical URL', () => {
  const links = buildShareLinks({ title, url, text });
  const read = (key, param) => new URL(links[key]).searchParams.get(param);
  assert.equal(read('hackerNews', 'u'), url);
  assert.equal(read('hackerNews', 't'), title);
  assert.equal(read('twitter', 'text'), `${title} @rasulkireev`);
  assert.equal(read('twitter', 'url'), url);
  assert.equal(read('email', 'subject'), title);
  assert.equal(read('email', 'body'), `${text} ${url}`);
  assert.equal(read('reddit', 'url'), url);
  assert.equal(read('reddit', 'title'), `${title} by Rasul Kireev`);
  assert.equal(read('linkedIn', 'url'), url);
  assert.equal(read('linkedIn', 'summary'), text);
  assert.equal(read('telegram', 'url'), url);
  assert.equal(read('facebook', 'u'), url);
  for (const href of Object.values(links)) assert.doesNotMatch(href, / /, href);
});

// The "Create Smarter & Better Git Commits with AI" tutorial lives at /commit.
const built = 'dist/client/commit/index.html';

test('built posts share the canonical URL, not the trailing-slash alias', { skip: !existsSync(built) && 'run pnpm run build first' }, () => {
  const path = built;
  const html = readFileSync(path, 'utf8');
  const href = html.match(/aria-label="Share via Hacker News" href="([^"]+)"/)[1].replaceAll('&amp;', '&');
  const share = new URL(href).searchParams;
  assert.equal(share.get('u'), url);
  assert.equal(share.get('t'), title);
});
